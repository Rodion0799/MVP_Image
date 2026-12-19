# SkillTeam service

Go-сервер: отдаёт сайт, хранит все данные в PostgreSQL, проверяет авторизацию и права доступа. Браузерные хранилища и демо-боты удалены.

## Переменные окружения

| Переменная | По умолчанию | Назначение |
| --- | --- | --- |
| `DATABASE_URL` | — | **обязательна**. `postgres://user:pass@host:5432/db?sslmode=require` |
| `PORT` | `8080` | порт HTTP-сервера |
| `HOST` | `0.0.0.0` | адрес прослушивания |
| `ALLOWED_ORIGIN` | `''` | точный origin фронтенда, если он на другом домене; пусто = только same-origin |

При старте автоматически создаются таблицы `records`, `credentials`, `sessions` и индексы.

## Локальный запуск

Нужна доступная PostgreSQL. Затем:

```powershell
$env:DATABASE_URL='postgres://skillteam:password@localhost:5432/skillteam?sslmode=disable'
go mod tidy
go run .
```

Открой http://localhost:8080 и зарегистрируй первого пользователя.

## Хостинг (Docker Compose)

Из корня проекта:

```bash
cp .env.example .env    # обязательно замени POSTGRES_PASSWORD
docker compose up --build -d
```

Поднимаются PostgreSQL и приложение. База живёт в volume `pgdata`, сайт — на `8080`. Проверка работоспособности: `GET /api/health`.

Перед публикацией в интернет:
- поставь reverse proxy с HTTPS (Nginx/Caddy) и проксируй `X-Forwarded-Proto` — от этого зависит `Secure` у cookie;
- задай надёжный `POSTGRES_PASSWORD` в `.env`;
- если фронтенд на другом домене, укажи `ALLOWED_ORIGIN`.

## Авторизация

- `POST /api/auth/register` — `{name, email, password, institution, campus, role, course, specialty, group}`
- `POST /api/auth/login` — `{email, password}`
- `POST /api/auth/logout`
- `GET /api/me` — текущий пользователь

Пароли хешируются bcrypt. Сессия — httpOnly + SameSite cookie, хеш токена лежит в `sessions`. Ограничение на перебор: 20 попыток с IP за 10 минут.

## Данные

`GET /api/state` возвращает только доступное пользователю: пользователи и проекты — все; отклики — свои, по своим проектам и принятые; уведомления — только свои; сообщения — свои и чаты своих команд.

Изменения проверяют права: проект меняет автор, отклик — его автор или автор проекта, личные сообщения — только участники, профиль — только владелец.
