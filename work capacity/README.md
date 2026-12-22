# SkillTeam — полный гид по устройству проекта

Этот документ описывает, как устроен сайт **SkillTeam**: фронтенд, сборщик, бэкенд, база данных, Docker и страница 404. Документ написан по состоянию на декабрь 2026 года.

---

## 1. Общая архитектура

```
Браузер
  │
  ├── GET /                → Go-сервер отдаёт dist/index.html + бандлы
  ├── GET /404.html        → кастомная страница 404
  ├── GET /api/events      → SSE: живые обновления
  ├── GET /api/state       → все данные текущего пользователя
  ├── GET /api/me          → текущий пользователь
  ├── POST /api/auth/*     → регистрация / вход / выход
  └── POST|PUT|DELETE /api/{store}  → CRUD с проверкой прав
        │
        ▼
   Go-сервер (net/http)
        │
        ├── bcrypt + cookie-сессии
        ├── rate limit, CORS, security headers
        └── database/sql + pgx
              │
              ▼
         PostgreSQL
         ├── records       — все данные приложения (JSON)
         ├── credentials   — email + bcrypt-хэш пароля
         └── sessions      — хэши токенов сессий
```

Ключевой принцип: **браузер не хранит данные**. Раньше был IndexedDB/localStorage, теперь всё живёт в PostgreSQL. Клиент держит данные только в памяти (`users`, `projects`, …) и перетягивает их с сервера.

---

## 2. Стек

| Слой | Технология | Зачем |
|---|---|---|
| Фронтенд | HTML/CSS/JavaScript без фреймворков | Разметка, стили, логика |
| Бандлер | Bun + Rspack 2 | Сборка JS/CSS в `dist/`, dev-сервер |
| Бэкенд | Go 1.22, `net/http`, `database/sql`, pgx | REST API, авторизация, SSE, статика |
| БД | PostgreSQL 16 | Единое хранилище данных и сессий |
| Пароли | `golang.org/x/crypto/bcrypt` | Хеширование |
| Деплой | Docker + Docker Compose | Сборка и запуск сервиса |

---

## 3. Структура проекта

```
MVP_Image/
├── index.html              # исходная разметка приложения (шаблон для Rspack)
├── 404.html                # шаблон страницы 404
├── package.json            # bun run dev / bun run build
├── bun.lock                # заблокированные версии JS-зависимостей
├── rspack.config.js        # два entry: main и notfound
├── global-loader.js        # замена const/let → var для глобалов
├── Dockerfile              # трёхступенчатая сборка
├── docker-compose.yml      # PostgreSQL + приложение
├── .env.example            # шаблон переменных окружения
├── .env                    # локальные секреты (НЕ коммитится)
├── .gitignore              # ignores: .env, dist, node_modules, *.db, server/*.exe
├── .dockerignore           # те же ignore для build context
├── dist/                   # результат bun run build (генерируется)
│   ├── index.html
│   ├── 404.html
│   ├── main.[hash].js / .css
│   └── notfound.[hash].js / .css
├── scripts/                # исходники фронтенда
├── styles/                 # CSS
├── server/                 # Go-бэкенд
└── work capacity/          # этот гайд
```

---

## 4. Фронтенд

### 4.1. Rspack и два entry point

`rspack.config.js` собирает два независимых бандла:

```js
entry: {
  main: './scripts/main.js',       // приложение
  notfound: './scripts/main-404.js' // страница 404
}
```

- `output.filename: '[name].[contenthash].js'` — имена с хэшем, кэш не мешает обновлениям.
- `output.publicPath: '/'` —absolute пути к ассетам important для 404-страницы, которая может открыться с любого URL.
- `HtmlRspackPlugin` дважды: `index.html` (chunks: `main`) и `404.html` (chunks: `notfound`).
- `clean: true` — `dist/` очищается перед сборкой.

#### Почему `script-loader` + `global-loader`

Все функции в `scripts/*.js` вызываются из разметки через `onclick="..."`, поэтому они должны быть глобальными. Порядок загрузки в `main.js` важен: сначала `config.js`, `groups.js`, `utils.js`, затем адаптеры и только потом `auth.js`/`script.js`.

`global-loader.js` делает простую замену:

```js
source.replace(/^(const|let)\s+/gm, 'var ')
```

Благодаря этому верхнеуровневые `const`/`let` становятся глобальными `var`-переменными внутри `script-loader`.

### 4.2. Точка входа `scripts/main.js`

Импортирует:

1. все CSS (`style.css`, `buttons.css`, `logo.css`, `auth.css`, `direct.css`, `polish.css`);
2. `config.js`, `groups.js`, `utils.js`, `group-picker.js`, `dropdown.js`, `validation.js`;
3. адаптеры `api-db.js`, `db.js`, `state.js`;
4. `venom.js`, `monkey.js`, `modal.js`, `api.js`, `realtime.js`;
5. `auth.js`, `navigation.js`, `notifications.js`, `invite.js`, `people.js`, `project.js`, `apply.js`, `responses.js`, `workspace.js`, `teams.js`, `dm.js`, `profile.js`, `skills.js`, `data.js`;
6. `script.js` — финальная инициализация.

`script.js` при старте вызывает `populateCampusSelects()`, эффекты, `loadSession()` и, если сессия жива, `loadAll()` + `enterApp()`.

### 4.3. Работа с данными

| Файл | Роль |
|---|---|
| `scripts/api-db.js` | `ApiDB` — адаптер с интерфейсом `LocalDB` (`open/getAll/put/del/clear`), но через `fetch('/api/...')` |
| `scripts/db.js` | `const LocalDB = ApiDB;` — алиас для совместимости со старым кодом |
| `scripts/api.js` | `loadAll()` (GET `/api/state`), `loadSession()` (GET `/api/me`), `populateCampusSelects()` |
| `scripts/state.js` | Глобальные массивы `users`, `projects`, `applications`, `notifications`, `messages`, `currentUser`, `activeTab`, `respTab`, `openDmWith` и хелперы (`userById`, `myProjects`, `instUsers`, `dbPut`, `dbDel`) |

Все мутации идут через `dbPut`/`dbDel` → `ApiDB` → HTTP → PostgreSQL.

### 4.4. Регистрация

- Поля: ФИО, email, пароль, роль, **номер группы**.
- Курс, корпус и специальность убраны из регистрации.
- Номер группы выбирается **только из реестра** (`scripts/groups.js`, 266 групп из Excel-файла) через комбобокс `scripts/group-picker.js`.
- `parseGroup('1РУП-4-26')` возвращает `{ code: 'РУП', course: 1, specialty: '09.02.11 Разработка и управление программным обеспечением' }`.
- Для преподавателя поле группы скрыто и очищается; сервер принудительно пишет `group: ''`, `course: null`, `specialty: ''`.
- **Лимит: 7 аккаунтов** (`maxAccounts = 7 // for the duration of the presentation!`). Проверка на сервере, обойти нельзя.

### 4.5. Резюме (`#моё-резюме`)

- `Фамилия и имя` — редактируется.
- `Номер группы`, `Курс`, `Специальность` — только для чтения (`readonly`), у преподавателя скрыты полностью.
- `Корпус` — пользователь выбирает сам (кастомный дропдаун).
- `О себе` — редактируется.
- Навыки — только из `IT_SKILLS` (~60 IT-навыков) через `scripts/skills.js`: ввод первых букв → подсказки → выбор. Свой текст не принимается.
- Интересы и достижения — свободные теги.
- Теги сохраняются **автоматически** (`persistDraft()` в `profile.js`), кнопка «Сохранить резюме» сохраняет остальные поля.
- Заполненность:
  - студент: 5 проверок (`about`, `specialty`, `skills`, `interests`, `achievements`);
  - преподаватель: 4 проверки (без `specialty`) → 100% при заполненных навыках, интересах, достижениях и «О себе».

### 4.6. Кастомные элементы интерфейса

- **Дропдауны** (`scripts/dropdown.js`): нативный `<select>` остаётся в DOM (скрыт), поверх него кнопка + меню. Поддержка клавиатуры, ARIA, `MutationObserver`, позиционирование вниз, расширение по длине текста.
- **Валидация** (`scripts/validation.js`): перехватывает `invalid`, гасит нативный бабл браузера и показывает тёмный тултип с красной иконкой.
- **Анимации появления**: класс `.section.is-entering` добавляется в `switchTab()` только при реальном входе в раздел и снимается через 700 мс. Карточки (`person-row`, `proj-card`, `app-card`, `dialog-row`) анимируются только под этим классом — живые обновления не дёргают список.
- **Визуальный слой** `styles/polish.css`: градиенты, стеклянные панели, hover-эффекты, скроллбары; подключён последним.

### 4.7. Сообщения и живые обновления

- Личные сообщения (DM) и чаты команд.
- `scripts/realtime.js` открывает `EventSource('/api/events')` после входа и закрывает при выходе.
- При каждом SSE-событии (с задержкой 250 мс): `loadAll()`, обновление `currentUser`, бейджи, перерисовка открытого чата по `chat-box[data-with]`.
- Список диалогов обновляется **на месте** (`updateDialogRows()`), без пересоздания DOM — нет «подпрыгивания».
- При входе в чат с человеком (`openDirectChat`) его сообщения помечаются прочитанными и удаляются связанные уведомления `type: 'dm'` (`clearDmNotifications`). При просто входящем сообщении уведомления не трогаются.
- Отправка сообщения отображаетсяoptimistically сразу, до ответа сервера.

### 4.8. Проекты, отклики, уведомления

- `project.js` — создание/редактирование проектов, роли с кастомным счётчиком `− / +` (1–10), нужные навыки.
- `apply.js` — отклик на роль; автоприятия **удалены** (раньше был `scheduleOwnerReview`).
- `responses.js` — входящие («На мои проекты»), исходящие, приглашения; принять/отклонить/отозвать.
- `notifications.js` — `readNotif()` помечает уведомление прочитанным и ведёт в нужный раздел (отклик → `#отклики / На мои проекты`); `markAllRead()` только читает, ничего не принимает.
- `modal.js` — модалки; `closeModal()` сбрасывает `openDmWith`.

---

## 5. Бэкенд (`server/main.go`)

### 5.1. Запуск и переменные окружения

| Переменная | По умолчанию | Назначение |
|---|---|---|
| `DATABASE_URL` | — | **обязательна**, строка подключения к PostgreSQL |
| `PORT` | `8080` | порт HTTP |
| `HOST` | `0.0.0.0` | адрес прослушивания |
| `ALLOWED_ORIGIN` | `''` | точный origin фронтенда, если он на другом домене |

При старте:
- `sql.Open("pgx", DATABASE_URL)`, пул 20 соединений, `Ping()`;
- автоматически создаются таблицы и индексы;
- запускается горутина очистки просроченных сессий (раз в час);
- сервер слушает `HOST:PORT`.

### 5.2. База данных

```sql
records(store TEXT, id TEXT, data TEXT, updated_at TEXT, PRIMARY KEY(store,id))
credentials(user_id TEXT PRIMARY KEY, email TEXT UNIQUE, password_hash TEXT, created_at TEXT)
sessions(token_hash TEXT PRIMARY KEY, user_id TEXT, expires_at TEXT)
```

- `records` хранит все пять хранилищ: `users`, `projects`, `applications`, `notifications`, `messages`. Данные записи — JSON. Это позволяет сохранить точную форму объектов, которую ожидает фронтенд, и не переписывать рендер.
- `credentials` — email + bcrypt-хэш. Пароли в открытом виде **никогда** не хранятся и не приходят в JSON.
- `sessions` — хэш (SHA-256) случайного токена из cookie + срок годности (30 дней).
- Индексы: `idx_records_store`, `idx_sessions_user`.

План на будущее: нормализовать `records` в отдельные таблицы с foreign keys — HTTP-контракт при этом можно оставить прежним.

### 5.3. Авторизация и безопасность

- `POST /api/auth/register` — bcrypt, лимит 7 аккаунтов, для преподавателя принудительно пустые group/course/specialty.
- `POST /api/auth/login` — сравнение bcrypt, выдача сессии.
- `POST /api/auth/logout` — удаление сессии.
- Cookie: `HttpOnly`, `SameSite=Lax`, `Secure` если есть TLS или `X-Forwarded-Proto: https`.
- Rate limit: 20 попыток с IP за 10 минут на register/login.
- Security headers: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`.
- CORS: заголовки выставляются только если задан `ALLOWED_ORIGIN`.

### 5.4. API

| Метод | Путь | Описание |
|---|---|---|
| GET | `/api/health` | healthcheck |
| GET | `/api/me` | текущий пользователь |
| GET | `/api/state` | все доступные пользователю данные |
| GET | `/api/events` | SSE-поток обновлений |
| POST | `/api/auth/register` | регистрация |
| POST | `/api/auth/login` | вход |
| POST | `/api/auth/logout` | выход |
| GET | `/api/{store}` | записи хранилища |
| POST | `/api/{store}` | upsert по `id` |
| PUT | `/api/{store}/{id}` | upsert с id из пути |
| DELETE | `/api/{store}/{id}` | удалить запись |
| DELETE | `/api/{store}` | очистить хранилище |

### 5.5. Права доступа

Проверяются на сервере для каждой записи:

- `users` — только сам пользователь;
- `projects` —creating: автор подставляется сервером; изменение/удаление — только автор;
- `applications` — отклик создаёт сам кандидат; приглашение — только автор проекта; изменить может автор отклика или автор проекта;
- `notifications` — свои; создание уведомлений допустимо с текстом ≤ 300 символов;
- `messages` — личные: только участники; чат проекта: автор или принятый участник.

`GET /api/state` фильтрует данные: уведомления — только свои; сообщения — свои и чаты команд; отклики — свои, по своим проектам и принятые; пользователи и проекты — все.

### 5.6. SSE

`GET /api/events` держит соединение, шлёт `: ping` каждые 25 секунд. После каждой успешной записи `broadcast(store)` рассылает событие `{"type":"changed","store":"..."}`. Заголовок `X-Accel-Buffering: no` мешает прокси буферизовать поток.

---

## 6. Docker

### 6.1. Dockerfile (три stage)

1. **frontend** (`oven/bun:1-alpine`) — `bun install --frozen-lockfile`, `bun run build` → `dist/`.
2. **build** (`golang:1.22-alpine`) — `go mod download`, сборка бинарника `/app/skillteam`.
3. **runtime** (`alpine:3.20`) — `ca-certificates`, непривилегированный пользователь `appuser`, копируются бинарник и `dist/`, `HEALTHCHECK` дёргает `/api/health`.

### 6.2. docker-compose.yml

- сервис `db`: `postgres:16-alpine`, volume `pgdata`, healthcheck `pg_isready`.
- сервис `app`: ждёт `service_healthy`, порт `${APP_PORT:-8080}:8080`, передаёт `DATABASE_URL`, `ALLOWED_ORIGIN`, `HOST=0.0.0.0`.
- пароль берётся из `.env` (`POSTGRES_PASSWORD` обязателен).

### 6.3. Запуск

```bash
cp .env.example .env
# заменить POSTGRES_PASSWORD
docker compose up --build -d
curl http://localhost:8080/api/health
```

Для локальной разработки без Docker:

```powershell
# терминал 1
cd server
$env:DATABASE_URL='postgres://skillteam:pass@localhost:5432/skillteam?sslmode=disable'
go run .

# терминал 2
cd ..
bun install
bun run dev     # http://localhost:3000, /api проксируется на 8080
```

---

## 7. Страница 404

- Шаблон: `404.html`, стили `styles/404.css`, логика `scripts/404.js`, отдельный entry `scripts/main-404.js`.
- Rspack собирает `notfound.[hash].js/css` и генерирует `404.html` со ссылками на этот бандл (`publicPath: '/'`).
- Go-сервер на любой неизвестный GET/HEAD путь отдаёт `404.html` **со статусом 404** (`serveNotFound`), либо стандартный `http.NotFound`, если файла нет.
- Кнопка «Назад» в `404.js` делает `history.back()`, а если открыто напрямую — `location.href = '/'`.

---

## 8. Что важно перед деплоем

1. `.env` — задать надёжный `POSTGRES_PASSWORD`, `ALLOWED_ORIGIN` оставить пустым при same-origin.
2. `bun run build` — обновить `dist/` (там должны быть `index.html`, `404.html`, `main.*`, `notfound.*`).
3. `docker compose up --build -d`.
4. Проверить `/api/health`, `/404.html` и произвольный несуществующий путь.
5. Сделать бэкап volume `pgdata` (`pg_dump`).
6. В репозиторий коммитить `go.sum`, `bun.lock`, исходники; **не коммитить** `.env`, `dist/`, `node_modules/`, `server/skillteam.exe`.

---

## 9. Известные ограничения

- Ограничения по навыкам и группе проверяются только в браузере; прямой API-запрос может записать произвольные значения. Для усиления — дублировать проверку в Go.
- Соответствия для некоторых кодов групп (КНо, ПВо, ЭВМо и др.) подставлены приблизительно — стоит сверить с колледжем.
- Регистрация ограничена 7 аккаунтами (`for the duration of the presentation!`), но приглашения/подтверждение принадлежности к колледжу пока не реализованы.
- Корневой `README.md` ещё описывает старую архитектуру (IndexedDB/демо) — по просьбе владельца он не менялся.
- Локальный `server/skillteam.exe` может быть старше `main.go`; Docker собирает свежий бинарник.

---

## 10. Быстрые справочники

### Где что менять

| Задача | Файл |
|---|---|
| Лимит аккаунтов | `server/main.go` → `maxAccounts` |
| Список навыков | `scripts/config.js` → `IT_SKILLS` |
| Список групп/специальностей | `scripts/groups.js` |
| Корпуса | `scripts/config.js` → `CAMPUSES` |
| Внешний вид | `styles/polish.css`, `styles/auth.css`, `styles/buttons.css` |
| API и права | `server/main.go` |
| Сборка/деплой | `rspack.config.js`, `Dockerfile`, `docker-compose.yml`, `.env.example` |
| 404 | `404.html`, `styles/404.css`, `scripts/404.js`, `scripts/main-404.js`, `server/main.go` |

<p align="left">
  <img src="https://raw.githubusercontent.com/harimasa/perfect-icons-trust-me/main/neuro.png" alt="neuro" width="100">
</p>