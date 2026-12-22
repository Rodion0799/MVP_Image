// SkillTeam service: static files + authenticated JSON API backed by PostgreSQL.
// Required env: DATABASE_URL. Optional: PORT, HOST, ALLOWED_ORIGIN.
package main

import (
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"path"
	"path/filepath"
	"strings"
	"sync"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"
	"golang.org/x/crypto/bcrypt"
)

var (
	db          *sql.DB
	storeNames  = map[string]bool{
		"users": true, "projects": true, "applications": true,
		"notifications": true, "messages": true,
	}
	sessionDays = 30
	maxAccounts = 7 // for the duration of the presentation!
	attempts    = struct {
		sync.Mutex
		m map[string]*loginAttempt
	}{m: map[string]*loginAttempt{}}
	subscribers = struct {
		sync.Mutex
		clients map[chan string]bool
	}{clients: map[chan string]bool{}}
)

type loginAttempt struct {
	count int
	reset time.Time
}

func main() {
	staticDir := "."
	if _, err := os.Stat(filepath.Join("..", "index.html")); err == nil {
		staticDir = ".."
	}

	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		log.Fatal("DATABASE_URL is required")
	}
	var err error
	db, err = sql.Open("pgx", dsn)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()
	db.SetMaxOpenConns(20)
	db.SetMaxIdleConns(5)
	db.SetConnMaxLifetime(30 * time.Minute)
	if err = db.Ping(); err != nil {
		log.Fatal(err)
	}

	for _, stmt := range []string{
		`CREATE TABLE IF NOT EXISTS records (
			store TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL,
			updated_at TEXT NOT NULL, PRIMARY KEY (store, id))`,
		`CREATE TABLE IF NOT EXISTS credentials (
			user_id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE,
			password_hash TEXT NOT NULL, created_at TEXT NOT NULL)`,
		`CREATE TABLE IF NOT EXISTS sessions (
			token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL,
			expires_at TEXT NOT NULL)`,
		`CREATE INDEX IF NOT EXISTS idx_records_store ON records(store)`,
		`CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)`,
	} {
		if _, err = db.Exec(stmt); err != nil {
			log.Fatal(err)
		}
	}

	go func() {
		ticker := time.NewTicker(time.Hour)
		defer ticker.Stop()
		for range ticker.C {
			_, _ = db.Exec(`DELETE FROM sessions WHERE expires_at < $1`, nowISO())
		}
	}()

	mux := http.NewServeMux()
	mux.HandleFunc("/api/health", withMiddlewares(func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"ok": "true", "db": "postgres"})
	}))
	mux.HandleFunc("/api/auth/register", withMiddlewares(rateLimited(register)))
	mux.HandleFunc("/api/auth/login", withMiddlewares(rateLimited(login)))
	mux.HandleFunc("/api/auth/logout", withMiddlewares(logout))
	mux.HandleFunc("/api/events", withMiddlewares(withAuth(sseHandler)))
	mux.Handle("/api/", withMiddlewares(withAuth(apiRouter)))
	files := staticFiles(staticDir)
	mux.Handle("/", withMiddlewares(files.ServeHTTP))

	host := env("HOST", "0.0.0.0")
	port := env("PORT", "8080")
	log.Printf("SkillTeam service on %s:%s (static: %s, db: postgres)", host, port, staticDir)
	log.Fatal(http.ListenAndServe(net.JoinHostPort(host, port), mux))
}

func env(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

/* ---------- middleware ---------- */

func withMiddlewares(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")
		origin := r.Header.Get("Origin")
		allowed := env("ALLOWED_ORIGIN", "")
		if allowed != "" && origin != "" && origin == allowed {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Access-Control-Allow-Credentials", "true")
			w.Header().Set("Vary", "Origin")
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next(w, r)
	}
}

func rateLimited(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		ip, _, err := net.SplitHostPort(r.RemoteAddr)
		if err != nil {
			ip = r.RemoteAddr
		}
		now := time.Now()
		attempts.Lock()
		a := attempts.m[ip]
		if a == nil || now.After(a.reset) {
			a = &loginAttempt{reset: now.Add(10 * time.Minute)}
			attempts.m[ip] = a
		}
		a.count++
		blocked := a.count > 20
		attempts.Unlock()
		if blocked {
			fail(w, http.StatusTooManyRequests, "слишком много попыток, попробуйте позже")
			return
		}
		next(w, r)
	}
}

func staticFiles(dir string) http.Handler {
	fs := http.FileServer(http.Dir(dir))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if (r.Method == http.MethodGet || r.Method == http.MethodHead) && !staticExists(dir, r.URL.Path) {
			serveNotFound(w, r, dir)
			return
		}
		if strings.HasPrefix(r.URL.Path, "/scripts/") || strings.HasPrefix(r.URL.Path, "/styles/") {
			w.Header().Set("Cache-Control", "public, max-age=3600")
		} else {
			w.Header().Set("Cache-Control", "no-cache")
		}
		fs.ServeHTTP(w, r)
	})
}

// staticExists reports whether urlPath maps to a file (or a directory with index.html) inside dir.
func staticExists(dir, urlPath string) bool {
	full := filepath.Join(dir, filepath.FromSlash(path.Clean("/"+urlPath)))
	info, err := os.Stat(full)
	if err != nil {
		return false
	}
	if info.IsDir() {
		_, err = os.Stat(filepath.Join(full, "index.html"))
		return err == nil
	}
	return true
}

// serveNotFound answers with the branded 404.html (status 404), or plain text if the file is absent.
func serveNotFound(w http.ResponseWriter, r *http.Request, dir string) {
	page, err := os.ReadFile(filepath.Join(dir, "404.html"))
	if err != nil {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-cache")
	w.WriteHeader(http.StatusNotFound)
	if r.Method != http.MethodHead {
		_, _ = w.Write(page)
	}
}

/* ---------- live updates (SSE) ---------- */

func broadcast(store string) {
	payload, _ := json.Marshal(map[string]string{
		"type": "changed", "store": store, "at": nowISO(),
	})
	subscribers.Lock()
	for ch := range subscribers.clients {
		select {
		case ch <- string(payload):
		default:
		}
	}
	subscribers.Unlock()
}

func sseHandler(w http.ResponseWriter, r *http.Request) {
	flusher, ok := w.(http.Flusher)
	if !ok {
		fail(w, http.StatusInternalServerError, "streaming unsupported")
		return
	}
	w.Header().Set("Content-Type", "text/event-stream; charset=utf-8")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("X-Accel-Buffering", "no")
	w.WriteHeader(http.StatusOK)
	_, _ = fmt.Fprint(w, ": connected\n\n")
	flusher.Flush()

	ch := make(chan string, 16)
	subscribers.Lock()
	subscribers.clients[ch] = true
	subscribers.Unlock()
	defer func() {
		subscribers.Lock()
		delete(subscribers.clients, ch)
		subscribers.Unlock()
	}()

	ticker := time.NewTicker(25 * time.Second)
	defer ticker.Stop()
	for {
		select {
		case msg := <-ch:
			_, _ = fmt.Fprintf(w, "data: %s\n\n", msg)
			flusher.Flush()
		case <-ticker.C:
			_, _ = fmt.Fprint(w, ": ping\n\n")
			flusher.Flush()
		case <-r.Context().Done():
			return
		}
	}
}

/* ---------- helpers ---------- */

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func fail(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func randomToken() string {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		log.Fatal(err)
	}
	return base64.RawURLEncoding.EncodeToString(b)
}

func hashToken(t string) string {
	h := sha256.Sum256([]byte(t))
	return hex.EncodeToString(h[:])
}

func nowISO() string { return time.Now().UTC().Format(time.RFC3339Nano) }

func str(m map[string]any, key string) string {
	if v, ok := m[key]; ok && v != nil {
		return fmt.Sprint(v)
	}
	return ""
}

func cookie(w http.ResponseWriter, r *http.Request, token string, maxAge int) {
	secure := r.TLS != nil || strings.EqualFold(r.Header.Get("X-Forwarded-Proto"), "https")
	http.SetCookie(w, &http.Cookie{
		Name: "ct_session", Value: token, Path: "/", MaxAge: maxAge,
		HttpOnly: true, Secure: secure, SameSite: http.SameSiteLaxMode,
	})
}

func currentSession(r *http.Request) (string, bool) {
	c, err := r.Cookie("ct_session")
	if err != nil || c.Value == "" {
		return "", false
	}
	var userID, expires string
	err = db.QueryRow(`SELECT user_id, expires_at FROM sessions WHERE token_hash = $1`, hashToken(c.Value)).Scan(&userID, &expires)
	if err != nil {
		return "", false
	}
	t, err := time.Parse(time.RFC3339Nano, expires)
	if err != nil || time.Now().After(t) {
		_, _ = db.Exec(`DELETE FROM sessions WHERE token_hash = $1`, hashToken(c.Value))
		return "", false
	}
	return userID, true
}

func withAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if _, ok := currentSession(r); !ok {
			fail(w, http.StatusUnauthorized, "не авторизован")
			return
		}
		next(w, r)
	}
}

func createSession(w http.ResponseWriter, r *http.Request, userID string) {
	token := randomToken()
	expires := time.Now().Add(time.Duration(sessionDays) * 24 * time.Hour).UTC().Format(time.RFC3339Nano)
	_, _ = db.Exec(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)`, hashToken(token), userID, expires)
	cookie(w, r, token, sessionDays*24*3600)
}

func getRecord(store, id string) (map[string]any, bool) {
	var raw string
	err := db.QueryRow(`SELECT data FROM records WHERE store = $1 AND id = $2`, store, id).Scan(&raw)
	if err != nil {
		return nil, false
	}
	var m map[string]any
	if json.Unmarshal([]byte(raw), &m) != nil {
		return nil, false
	}
	return m, true
}

func putRecord(store string, rec map[string]any) error {
	id := str(rec, "id")
	data, err := json.Marshal(rec)
	if err != nil {
		return err
	}
	_, err = db.Exec(`INSERT INTO records (store, id, data, updated_at) VALUES ($1, $2, $3, $4)
		ON CONFLICT (store, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
		store, id, string(data), nowISO())
	return err
}

func readStore(store string) []map[string]any {
	rows, err := db.Query(`SELECT data FROM records WHERE store = $1 ORDER BY id`, store)
	if err != nil {
		return []map[string]any{}
	}
	defer rows.Close()
	out := []map[string]any{}
	for rows.Next() {
		var raw string
		if rows.Scan(&raw) != nil {
			continue
		}
		var m map[string]any
		if json.Unmarshal([]byte(raw), &m) == nil {
			out = append(out, m)
		}
	}
	if err := rows.Err(); err != nil {
		log.Printf("readStore %s: %v", store, err)
		return []map[string]any{}
	}
	return out
}

/* ---------- auth ---------- */

func register(w http.ResponseWriter, r *http.Request) {
	var body map[string]any
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&body) != nil {
		fail(w, http.StatusBadRequest, "неверный JSON")
		return
	}
	name := strings.TrimSpace(str(body, "name"))
	email := strings.ToLower(strings.TrimSpace(str(body, "email")))
	password := str(body, "password")
	if name == "" || !strings.Contains(email, "@") || len(password) < 4 {
		fail(w, http.StatusBadRequest, "имя, email и пароль (от 4 символов) обязательны")
		return
	}
	// for the duration of the presentation! — registration is capped at 7 accounts
	var accountCount int
	if db.QueryRow(`SELECT COUNT(*) FROM credentials`).Scan(&accountCount) == nil && accountCount >= maxAccounts {
		fail(w, http.StatusForbidden, "Регистрация закрыта: лимит 7 аккаунтов (for the duration of the presentation!)")
		return
	}
	var exists int
	if db.QueryRow(`SELECT COUNT(*) FROM credentials WHERE email = $1`, email).Scan(&exists) == nil && exists > 0 {
		fail(w, http.StatusConflict, "этот email уже зарегистрирован")
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		fail(w, http.StatusInternalServerError, err.Error())
		return
	}
	id := "u_" + randomToken()[:12]
	user := map[string]any{
		"id": id, "name": name, "email": email,
		"campus": str(body, "campus"),
		"role": str(body, "role"), "course": body["course"],
		"specialty": str(body, "specialty"), "group": str(body, "group"),
		"skills": []string{}, "interests": []string{}, "achievements": []string{}, "about": "",
	}
	if user["role"] == "" {
		user["role"] = "student"
	}
	if user["role"] == "teacher" {
		user["group"] = ""
		user["course"] = nil
		user["specialty"] = ""
	} else if user["course"] == nil || user["course"] == "" {
		user["course"] = 1
	}
	tx, err := db.Begin()
	if err != nil {
		fail(w, http.StatusInternalServerError, err.Error())
		return
	}
	defer tx.Rollback()
	data, _ := json.Marshal(user)
	if _, err = tx.Exec(`INSERT INTO records (store,id,data,updated_at) VALUES ('users',$1,$2,$3)`, id, string(data), nowISO()); err != nil {
		fail(w, http.StatusInternalServerError, err.Error())
		return
	}
	if _, err = tx.Exec(`INSERT INTO credentials (user_id,email,password_hash,created_at) VALUES ($1,$2,$3,$4)`, id, email, string(hash), nowISO()); err != nil {
		fail(w, http.StatusInternalServerError, err.Error())
		return
	}
	if err = tx.Commit(); err != nil {
		fail(w, http.StatusInternalServerError, err.Error())
		return
	}
	createSession(w, r, id)
	writeJSON(w, http.StatusOK, user)
}

func login(w http.ResponseWriter, r *http.Request) {
	var body map[string]any
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&body) != nil {
		fail(w, http.StatusBadRequest, "неверный JSON")
		return
	}
	email := strings.ToLower(strings.TrimSpace(str(body, "email")))
	var userID, hash string
	err := db.QueryRow(`SELECT user_id, password_hash FROM credentials WHERE email = $1`, email).Scan(&userID, &hash)
	if err != nil || bcrypt.CompareHashAndPassword([]byte(hash), []byte(str(body, "password"))) != nil {
		fail(w, http.StatusUnauthorized, "неверный email или пароль")
		return
	}
	user, ok := getRecord("users", userID)
	if !ok {
		fail(w, http.StatusUnauthorized, "пользователь не найден")
		return
	}
	createSession(w, r, userID)
	writeJSON(w, http.StatusOK, user)
}

func logout(w http.ResponseWriter, r *http.Request) {
	if c, err := r.Cookie("ct_session"); err == nil {
		_, _ = db.Exec(`DELETE FROM sessions WHERE token_hash = $1`, hashToken(c.Value))
	}
	cookie(w, r, "", -1)
	writeJSON(w, http.StatusOK, map[string]string{"ok": "true"})
}

/* ---------- data API ---------- */

func apiRouter(w http.ResponseWriter, r *http.Request) {
	userID, ok := currentSession(r)
	if !ok {
		fail(w, http.StatusUnauthorized, "не авторизован")
		return
	}
	path := strings.Trim(strings.TrimPrefix(r.URL.Path, "/api/"), "/")
	if path == "me" && r.Method == http.MethodGet {
		user, ok := getRecord("users", userID)
		if !ok {
			fail(w, http.StatusUnauthorized, "пользователь не найден")
			return
		}
		writeJSON(w, http.StatusOK, user)
		return
	}
	if path == "state" && r.Method == http.MethodGet {
		writeJSON(w, http.StatusOK, map[string]any{
			"users": visible("users", userID), "projects": visible("projects", userID),
			"applications": visible("applications", userID),
			"notifications": visible("notifications", userID), "messages": visible("messages", userID),
		})
		return
	}
	parts := strings.Split(path, "/")
	store := parts[0]
	if !storeNames[store] {
		fail(w, http.StatusBadRequest, "неизвестное хранилище")
		return
	}
	id := ""
	if len(parts) > 1 {
		id = parts[1]
	}
	switch r.Method {
	case http.MethodGet:
		writeJSON(w, http.StatusOK, visible(store, userID))
	case http.MethodPost, http.MethodPut:
		var rec map[string]any
		if json.NewDecoder(http.MaxBytesReader(w, r.Body, 2<<20)).Decode(&rec) != nil {
			fail(w, http.StatusBadRequest, "неверный JSON")
			return
		}
		if id == "" {
			id = str(rec, "id")
		}
		if id == "" {
			id = store[:2] + "_" + randomToken()[:12]
		}
		rec["id"] = id
		existing, existed := getRecord(store, id)
		if !authorize(store, id, rec, existing, existed, userID) {
			fail(w, http.StatusForbidden, "нет прав на изменение")
			return
		}
		if err := putRecord(store, rec); err != nil {
			fail(w, http.StatusInternalServerError, err.Error())
			return
		}
		broadcast(store)
		writeJSON(w, http.StatusOK, map[string]string{"ok": "true", "id": id})
	case http.MethodDelete:
		existing, existed := getRecord(store, id)
		if !existed || !authorizeDelete(store, existing, userID) {
			fail(w, http.StatusForbidden, "нет прав на удаление")
			return
		}
		_, _ = db.Exec(`DELETE FROM records WHERE store = $1 AND id = $2`, store, id)
		broadcast(store)
		w.WriteHeader(http.StatusNoContent)
	default:
		fail(w, http.StatusMethodNotAllowed, "метод не поддерживается")
	}
}

func visible(store, me string) []map[string]any {
	all := readStore(store)
	out := []map[string]any{}
	projects := readStore("projects")
	authors := map[string]string{}
	for _, p := range projects {
		authors[str(p, "id")] = str(p, "authorId")
	}
	for _, m := range all {
		switch store {
		case "users", "projects":
			out = append(out, m)
		case "applications":
			pid := str(m, "projectId")
			if str(m, "applicantId") == me || str(m, "inviterId") == me || authors[pid] == me || str(m, "status") == "accepted" {
				out = append(out, m)
			}
		case "notifications":
			if str(m, "userId") == me {
				out = append(out, m)
			}
		case "messages":
			if str(m, "authorId") == me || str(m, "recipientId") == me || authors[str(m, "projectId")] == me {
				out = append(out, m)
			}
		}
	}
	return out
}

func projectAuthor(projectID string) string {
	p, ok := getRecord("projects", projectID)
	if !ok {
		return ""
	}
	return str(p, "authorId")
}

func isMember(projectID, me string) bool {
	if projectAuthor(projectID) == me {
		return true
	}
	for _, a := range readStore("applications") {
		if str(a, "projectId") == projectID && str(a, "applicantId") == me && str(a, "status") == "accepted" {
			return true
		}
	}
	return false
}

func isDMParticipant(key, me string) bool {
	return strings.Contains(key, me+"__") || strings.HasSuffix(key, "__"+me)
}

func authorize(store, id string, rec, existing map[string]any, existed bool, me string) bool {
	switch store {
	case "users":
		return id == me
	case "projects":
		if !existed {
			rec["authorId"] = me
			return true
		}
		return str(existing, "authorId") == me
	case "applications":
		if !existed {
			if str(rec, "type") == "invite" {
				return projectAuthor(str(rec, "projectId")) == me
			}
			return str(rec, "applicantId") == me
		}
		return str(existing, "applicantId") == me || projectAuthor(str(existing, "projectId")) == me
	case "notifications":
		if !existed {
			return len(str(rec, "text")) <= 300 && str(rec, "userId") != ""
		}
		return str(existing, "userId") == me
	case "messages":
		if !existed {
			if str(rec, "authorId") != me {
				return false
			}
			if str(rec, "dmKey") != "" {
				return isDMParticipant(str(rec, "dmKey"), me)
			}
			return isMember(str(rec, "projectId"), me)
		}
		return str(existing, "recipientId") == me || str(existing, "authorId") == me || projectAuthor(str(existing, "projectId")) == me
	}
	return false
}

func authorizeDelete(store string, rec map[string]any, me string) bool {
	switch store {
	case "users":
		return str(rec, "id") == me
	case "projects":
		return str(rec, "authorId") == me
	case "applications":
		return str(rec, "applicantId") == me || projectAuthor(str(rec, "projectId")) == me
	case "notifications":
		return str(rec, "userId") == me || projectAuthor(str(rec, "projectId")) == me
	case "messages":
		return str(rec, "authorId") == me || str(rec, "recipientId") == me || projectAuthor(str(rec, "projectId")) == me
	}
	return false
}