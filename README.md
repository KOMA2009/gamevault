# GameVault

GameVault — веб-каталог компьютерных игр. В нём можно смотреть игры, искать и фильтровать каталог, ставить оценки, писать отзывы и управлять содержимым через административную панель.

Проект сделан как полноценное приложение: статические страницы на HTML, CSS и JavaScript обращаются к REST API на Node.js и Express. Данные хранятся в PostgreSQL, доступ к ним идёт через Prisma ORM. Права гостя, пользователя и администратора проверяются на сервере.

## Возможности

- Главная страница с популярными и недавно добавленными играми и списком жанров.
- Каталог с поиском, фильтрами по жанру, платформе и году, сортировкой и пагинацией.
- Подборки игр по жанру, году выпуска, тексту описания и средней оценке отзывов.
- Избранное текущего пользователя. Список хранится в базе и не виден другим.
- Страница игры с описанием, средней оценкой и отзывами. Без отзывов оценка равна 0.
- Регистрация и вход. JWT хранится в `sessionStorage`, пароль в браузере не сохраняется.
- Личный кабинет: профиль и свои отзывы. Роль пользователь сам сменить не может.
- Админ-панель `/admin`: статистика из базы, игры, жанры, пользователи и модерация отзывов.

## Технологии

- JavaScript ES Modules
- Node.js и Express.js
- Prisma ORM и PostgreSQL
- HTML, CSS и JavaScript без frontend-фреймворков
- JWT, bcryptjs, Zod и Helmet
- Git: локальный репозиторий в ветке `main`. Удалённый репозиторий не подключён.

## Схема базы данных

Пять таблиц: `User`, `Genre`, `Game`, `Review`, `Favorite`. Рисунок и схема ниже совпадают с `backend/prisma/schema.prisma`.

- У пользователя много отзывов. При удалении пользователя его отзывы удаляются.
- У игры много отзывов. При удалении игры отзывы удаляются.
- У жанра много игр. Жанр с играми удалить нельзя: API вернёт 409.
- Пара `userId` + `gameId` в отзыве уникальна: один отзыв пользователя на одну игру.
- У пользователя много записей избранного, у игры тоже. Пара `userId` + `gameId` уникальна. При удалении пользователя или игры избранное удаляется. Чужой список через API недоступен.

![ER-диаграмма GameVault](docs/ER-diagram.png)

```mermaid
erDiagram
    GENRE ||--o{ GAME : "genreId"
    USER ||--o{ REVIEW : "userId"
    GAME ||--o{ REVIEW : "gameId"
    USER ||--o{ FAVORITE : "userId"
    GAME ||--o{ FAVORITE : "gameId"
    USER {
        int id PK
        string name
        string email UK
        string passwordHash
        enum role
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }
    GENRE {
        int id PK
        string name UK
        string description
        datetime createdAt
        datetime updatedAt
    }
    GAME {
        int id PK
        string title
        string description
        string developer
        string publisher
        int releaseYear
        string platform
        string imageUrl
        int genreId FK
        datetime createdAt
        datetime updatedAt
    }
    REVIEW {
        int id PK
        int rating
        string comment
        int userId FK
        int gameId FK
        datetime createdAt
        datetime updatedAt
    }
    FAVORITE {
        int id PK
        int userId FK
        int gameId FK
        datetime createdAt
    }
```

## Установка

### Node.js

Нужен Node.js 20 или новее вместе с npm. Проверка:

```powershell
node -v
npm -v
```

Установщик: [https://nodejs.org](https://nodejs.org).

### PostgreSQL

1. Установите PostgreSQL 16 или новее: [https://www.postgresql.org/download/windows/](https://www.postgresql.org/download/windows/).
2. Запомните пароль пользователя `postgres`, который задаёте при установке.
3. Служба PostgreSQL должна быть запущена.
4. Создайте базу `gamevault`. Если `psql` есть в PATH:

```powershell
psql -U postgres -h localhost -c "CREATE DATABASE gamevault;"
```

Если команда `psql` не находится, используйте полный путь, например:

```powershell
& "C:\Program Files\PostgreSQL\19\bin\psql.exe" -U postgres -h localhost -c "CREATE DATABASE gamevault;"
```

Повторный запуск выдаст сообщение, что база уже есть. Это нормально.

### Проект и зависимости

Откройте папку `GAMEVAULT` в VS Code или в терминале и выполните:

```powershell
cd D:\Gamse\Уроки\Курсовая\GAMEVAULT
npm install --prefix backend
npm run db:generate
```

## Настройка .env

Скопируйте пример и подставьте свои значения:

```powershell
Copy-Item backend\.env.example backend\.env
```

| Переменная | Назначение |
| --- | --- |
| `DATABASE_URL` | Строка подключения PostgreSQL. Вместо `YOUR_PASSWORD` поставьте пароль пользователя `postgres`. База в адресе — `gamevault`. |
| `JWT_SECRET` | Секрет подписи токена, не короче 16 символов. Его нельзя публиковать и нельзя класть во frontend. |
| `JWT_EXPIRES_IN` | Срок жизни токена, например `7d`. |
| `PORT` | Порт Express. В проекте используется `3000`. |
| `NODE_ENV` | `development`, `test` или `production`. |
| `ADMIN_NAME` | Имя первого администратора для `seed.js`. |
| `ADMIN_EMAIL` | Email администратора. Публичная регистрация не может создать администратора. |
| `ADMIN_PASSWORD` | Пароль администратора. Хранится только в `.env`, в базу попадает хеш. |
| `SEED_USER_PASSWORD` | Общий пароль демонстрационных пользователей из seed. |

Файл `backend/.env` указан в `.gitignore`. В репозиторий попадает только `backend/.env.example`.

Пример без настоящих секретов:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/gamevault?schema=public"
JWT_SECRET="replace-with-a-long-random-secret"
JWT_EXPIRES_IN="7d"
PORT=3000
NODE_ENV=development
ADMIN_NAME="Администратор"
ADMIN_EMAIL="admin@gamevault.local"
ADMIN_PASSWORD="ChangeMe_Admin_2026"
SEED_USER_PASSWORD="ChangeMe_User_2026"
```

Пароли из примера нужно заменить на свои до публикации проекта.

## Prisma

Из корня проекта:

```powershell
npm run db:generate
npm run db:migrate
npm run db:seed
```

- `db:generate` создаёт Prisma Client по `backend/prisma/schema.prisma`.
- `db:migrate` применяет SQL-миграции к базе `gamevault`.
- `db:seed` заполняет жанры, 10 игр, администратора и трёх пользователей. Оценки и отзывы seed не создаёт: они появляются только когда их пишет пользователь. Повторный запуск обновляет игры и учётные записи и не создаёт дубликаты. Уже сохранённые отзывы seed не удаляет.

Администратор создаётся из `ADMIN_EMAIL` и `ADMIN_PASSWORD`. Демонстрационные пользователи:

- `anna@gamevault.local`
- `ivan@gamevault.local`
- `maria@gamevault.local`

Их пароль берётся из `SEED_USER_PASSWORD`.

## Запуск

Backend отдаёт и API, и страницы сайта:

```powershell
npm run dev
```

Откройте [http://localhost:3000](http://localhost:3000).

Страницы:

- `/` — главная
- `/catalog` — каталог
- `/collections` — подборки
- `/favorites` — избранное текущего пользователя
- `/game?id=1` — страница игры
- `/login` и `/register`
- `/profile` — личный кабинет
- `/admin` — панель администратора

Для обычного запуска без автоперезапуска: `npm start`.

Страницы можно открыть и через Live Server. Запросы уйдут на `http://localhost:3000/api`, поэтому backend всё равно должен быть запущен. Основной способ для этой работы — открывать сайт через Express.

## Проверка сценариев

Подробные запросы и ответы: [docs/API.md](docs/API.md). Ниже те же сценарии через интерфейс и через API. Подставьте свой пароль администратора из `.env`.

1. Регистрация: откройте `/register`, укажите имя, email, пароль и повтор. Сервер ещё раз проверяет данные и всегда назначает роль `USER`.
2. Вход: `/login`. В ответе есть JWT. Сайт кладёт его в `sessionStorage` по ключу `token`.
3. Профиль: `GET /api/auth/me` с заголовком `Authorization: Bearer <token>`.
4. Каталог без токена: `GET /api/games` возвращает 200.
5. Карточка игры: `GET /api/games/1`. В ответе есть жанр и отзывы.
6. Добавление игры обычным пользователем: `POST /api/games` возвращает 403.
7. Добавление игры администратором: войдите под `ADMIN_EMAIL` и создайте игру в разделе «Игры» либо отправьте `POST /api/games`.
8. Редактирование: `PATCH /api/games/1` с токеном администратора.
9. Удаление: `DELETE /api/games/1` с токеном администратора. Связанные отзывы удаляются вместе с игрой.
10. Отзыв: на странице игры авторизованный пользователь отправляет оценку от 1 до 10 и комментарий.
11. Чужой отзыв: `PATCH /api/reviews/<id>` с токеном другого пользователя возвращает 403.
12. Свой отзыв можно изменить или удалить в кабинете.
13. Запрос `GET /api/admin/stats` без токена возвращает 401.
14. Тот же запрос с токеном обычного пользователя возвращает 403.
15. С токеном администратора статистика приходит из PostgreSQL. В интерфейсе она на вкладке «Обзор».
16. Блокировка пользователя в разделе «Пользователи» ставит `isActive: false`. Следующий защищённый запрос этого пользователя получает 403.

Автоматические проверки API:

```powershell
npm test
```

Тесты используют отдельную базу `gamevault_test`, применяют миграции и очищают только её. Рабочая база `gamevault` для тестов не очищается.

Команда имеет смысл после того, как `DATABASE_URL` подключается к PostgreSQL. Если пароль неверный, тесты не запускают проверки и завершаются ошибкой подключения.

## Публикация на GitHub

Секреты уже исключены: `node_modules/`, `.env`, `dist/`, `coverage/`. Перед первым коммитом убедитесь, что `backend/.env` не в индексе.

```powershell
cd D:\Gamse\Уроки\Курсовая\GAMEVAULT
git init
git add .
git status
git commit -m "Добавить каталог GameVault с REST API и админ-панелью"
```

На GitHub создайте пустой репозиторий и привяжите его:

```powershell
git remote add origin https://github.com/<ваш-аккаунт>/gamevault.git
git branch -M main
git push -u origin HEAD
```

Репозиторий не создаётся и не отправляется автоматически: публикацию нужно запустить самому. Для проверки запросов подойдут Postman или Thunder Client: коллекцию можно собрать по `docs/API.md`.
