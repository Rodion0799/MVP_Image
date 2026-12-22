# SkillTeam service

Go-сервер: REST API + PostgreSQL + раздача собранного фронтенда (Rspack). Браузерные хранилища и демо-боты удалены.

## Переменные окружения

| Переменная | По умолчанию | Назначение |
| --- | --- | --- |
| `DATABASE_URL` | — | **обязательна**: `postgres://user:pass@host:5432/db?sslmode=require` |
| `PORT` | `8080` | порт HTTP-сервера |
| `HOST` | `0.0.0.0` | адрес прослушивания |
| `ALLOWED_ORIGIN` | `''` | точный origin фронтенда, если он на другом домене |

Таблицы `records`, `credentials`, `sessions` создаются автоматически.

## Продакшн (рекомендуется)

Из корня проекта:

```bash
cp .env.example .env
# обязательно замени POSTGRES_PASSWORD
docker compose up --build -d
```

Docker Compose:
1. на Bun+Rspack собирает `dist/`;
2. на Go компилирует сервер;
3. в финальном образе сервер раздаёт `dist/` и подключается к PostgreSQL.

Проверка: `GET /api/health`.

## Локальная разработка

Фронтенд теперь собирается через Rspack, поэтому просто `go run .` из корня покажет страницу без стилей и скриптов — в `index.html` нет`<link>`/`<script>`, они добавляются сборкой в `dist/index.html`.

Вариант 1 — dev-сервер Rspack (рекомендуется):

```powershell
# терминал 1 — API
cd server
$env:DATABASE_URL='postgres://skillteam:pass@localhost:5432/skillteam?sslmode=disable'
go run .

# терминал 2 — фронтенд
cd ..
bun install
bun run dev
```

Dev-сервер поднимается на `http://localhost:3000` и проксирует `/api` на `http://localhost:8080` (`rspack.config.js`).

Вариант 2 — собрать и отдать вручную:

```bash
bun install
bun run build
# скопируй содержимое dist/ в папку, из которой запущен сервер, рядом с index.html
```

## Авторизация

`POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/me`. Пароли — bcrypt, сессия — httpOnly cookie, лимит 20 попыток с IP за 10 минут. Регистрация ограничена 7 аккаунтами — for the duration of the presentation!

## Данные

`GET /api/state` возвращает только доступное пользователю. Все изменения проверяют права на сервере.

## Живые обновления

`GET /api/events` — Server-Sent Events. При любой записи сервер рассылает событие `changed`, клиент скрыто перетягивает `/api/state` и перерисовывает текущий экран без перезагрузки страницы.

Сервер уже отдаёт заголовок `X-Accel-Buffering: no`, но явная настройка прокси надёжнее.
