# GameVault API

Базовый URL локального сервера: `http://localhost:3000`.

Все маршруты начинаются с `/api`. Запросы и ответы используют JSON.

Успешный ответ:

```json
{ "success": true, "data": {} }
```

Ошибка:

```json
{ "success": false, "message": "Пояснение" }
```

Ошибка валидации дополнительно содержит массив `errors` с полями `path` и `message`.

Заголовок авторизации, если он нужен: `Authorization: Bearer <JWT>`. Токен выдаёт `POST /api/auth/login`. В токене есть `userId` и `role`.

Роль при публичной регистрации всегда `USER`. Поле `passwordHash` не возвращается.

## Auth

### POST /api/auth/register

- Назначение: регистрация пользователя.
- Параметры URL: нет.
- Query: нет.
- Доступ: Guest.
- Заголовки: `Content-Type: application/json`.
- Успешный статус: 201.

Request:

```json
{
  "name": "Анна Соколова",
  "email": "anna@example.com",
  "password": "Player123"
}
```

Response:

```json
{
  "success": true,
  "data": {
    "id": 2,
    "name": "Анна Соколова",
    "email": "anna@example.com",
    "role": "USER",
    "isActive": true,
    "createdAt": "2026-11-20T12:00:00.000Z",
    "updatedAt": "2026-11-20T12:00:00.000Z"
  }
}
```

Ошибки: 400 некорректные данные, 409 email уже занят.

### POST /api/auth/login

- Назначение: вход и выдача JWT.
- Параметры URL: нет.
- Query: нет.
- Доступ: Guest.
- Заголовки: `Content-Type: application/json`.
- Успешный статус: 200.

Request:

```json
{ "email": "anna@example.com", "password": "Player123" }
```

Response:

```json
{
  "success": true,
  "data": {
    "token": "<jwt>",
    "user": {
      "id": 2,
      "name": "Анна Соколова",
      "email": "anna@example.com",
      "role": "USER",
      "isActive": true,
      "createdAt": "2026-11-20T12:00:00.000Z",
      "updatedAt": "2026-11-20T12:00:00.000Z"
    }
  }
}
```

Ошибки: 400, 401 неверный email или пароль, 403 учётная запись заблокирована.

### GET /api/auth/me

- Назначение: текущий пользователь по JWT.
- Параметры URL: нет.
- Query: нет.
- Доступ: User, Admin.
- Заголовки: `Authorization: Bearer <JWT>`.
- Успешный статус: 200.

Response: `{ "success": true, "data": { "id": 2, "name": "Анна Соколова", "email": "anna@example.com", "role": "USER", "isActive": true, "createdAt": "...", "updatedAt": "..." } }`

Ошибки: 401 нет или недействителен токен, 403 пользователь заблокирован.

## Games

### GET /api/games

- Назначение: список игр с поиском, фильтрами, сортировкой и пагинацией.
- Параметры URL: нет.
- Доступ: Guest.
- Заголовки: нет обязательных.
- Успешный статус: 200.

Query:

| Параметр | Описание |
| --- | --- |
| search | часть названия |
| genre | id жанра или точное название |
| platform | часть строки платформы |
| releaseYear | год выпуска |
| sortBy | `title`, `releaseYear`, `createdAt`, `rating`, `popular` |
| order | `asc` или `desc` |
| page | страница, по умолчанию 1 |
| limit | размер страницы, по умолчанию 12, максимум 50 |

Response:

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "title": "The Witcher 3: Wild Hunt",
      "description": "Ведьмак Геральт из Ривии ищет Цири.",
      "developer": "CD PROJEKT RED",
      "publisher": "CD PROJEKT RED",
      "releaseYear": 2015,
      "platform": "PC, PlayStation 5, Xbox Series X|S, Nintendo Switch",
      "imageUrl": "https://cdn.cloudflare.steamstatic.com/steam/apps/292030/header.jpg",
      "genreId": 1,
      "createdAt": "2026-11-20T12:00:00.000Z",
      "updatedAt": "2026-11-20T12:00:00.000Z",
      "genre": { "id": 1, "name": "RPG" },
      "averageRating": 10,
      "reviewCount": 1
    }
  ],
  "meta": { "page": 1, "limit": 12, "total": 10, "totalPages": 1, "platforms": ["PC", "PlayStation 5"] }
}
```

`averageRating` — среднее оценок из таблицы Review. Если отзывов нет, `averageRating` равен 0, а `reviewCount` равен 0.

Ошибки: 400 некорректные query-параметры.

### GET /api/games/:id

- Назначение: карточка игры вместе с жанром и отзывами.
- Параметры URL: `id` — числовой идентификатор.
- Query: нет.
- Доступ: Guest.
- Заголовки: нет обязательных.
- Успешный статус: 200.

Response содержит поля игры, объект `genre`, `averageRating`, `reviewCount` и массив `reviews`. У автора отзыва возвращаются только `id` и `name`.

Ошибки: 400 некорректный id, 404 игра не найдена.

### POST /api/games

- Назначение: создать игру.
- Параметры URL: нет.
- Query: нет.
- Доступ: Admin.
- Заголовки: `Content-Type: application/json`, `Authorization: Bearer <JWT>`.
- Успешный статус: 201.

Request:

```json
{
  "title": "Elden Ring",
  "description": "Экшен-RPG в открытом мире Междуземья.",
  "developer": "FromSoftware",
  "publisher": "Bandai Namco Entertainment",
  "releaseYear": 2022,
  "platform": "PC, PlayStation 5",
  "imageUrl": "https://cdn.cloudflare.steamstatic.com/steam/apps/1245620/header.jpg",
  "genreId": 1
}
```

Response: `{ "success": true, "data": { "...игра с жанром и отзывами..." } }`

Ошибки: 400, 401, 403, 404 жанр не найден.

### PATCH /api/games/:id

- Назначение: изменить любые переданные поля игры.
- Параметры URL: `id`.
- Query: нет.
- Доступ: Admin.
- Заголовки: `Content-Type: application/json`, `Authorization: Bearer <JWT>`.
- Успешный статус: 200.

Request: любой непустой набор полей из создания игры, например `{ "title": "Новое название" }`.

Response: обновлённая игра в `data`.

Ошибки: 400, 401, 403, 404 игра или жанр не найдены.

### DELETE /api/games/:id

- Назначение: удалить игру. Отзывы удаляются каскадно.
- Параметры URL: `id`.
- Query: нет.
- Доступ: Admin.
- Заголовки: `Authorization: Bearer <JWT>`.
- Успешный статус: 200.

Response: `{ "success": true, "message": "Игра удалена" }`

Ошибки: 401, 403, 404.

## Genres

### GET /api/genres

- Назначение: список жанров и число связанных игр.
- Параметры URL и query: нет.
- Доступ: Guest.
- Заголовки: нет обязательных.
- Успешный статус: 200.

Response:

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "RPG",
      "description": "Ролевые игры с развитием персонажа.",
      "createdAt": "2026-11-20T12:00:00.000Z",
      "updatedAt": "2026-11-20T12:00:00.000Z",
      "_count": { "games": 3 }
    }
  ]
}
```

### GET /api/genres/:id

- Назначение: жанр и краткий список его игр.
- Параметры URL: `id`.
- Доступ: Guest.
- Успешный статус: 200.
- Ошибки: 400, 404.

### POST /api/genres

- Назначение: создать жанр. Название уникально без учёта регистра.
- Доступ: Admin.
- Заголовки: `Content-Type: application/json`, `Authorization`.
- Успешный статус: 201.

Request: `{ "name": "Strategy", "description": "Стратегии" }`

Ошибки: 400, 401, 403, 409 дубликат названия.

### PATCH /api/genres/:id

- Назначение: изменить название и/или описание.
- Доступ: Admin.
- Успешный статус: 200.
- Ошибки: 400, 401, 403, 404, 409.

### DELETE /api/genres/:id

- Назначение: удалить жанр, только если с ним нет игр.
- Доступ: Admin.
- Успешный статус: 200.
- Response: `{ "success": true, "message": "Жанр удалён" }`
- Ошибки: 401, 403, 404, 409 жанр связан с играми.

## Reviews

Один пользователь может оставить только один отзыв на одну игру. `userId` берётся из JWT, а не из тела запроса.

### GET /api/reviews

- Назначение: список отзывов.
- Доступ: Guest.
- Успешный статус: 200.

Query: `search`, `gameId`, `userId`, `page`, `limit` (по умолчанию 20, максимум 50).

Response:

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "rating": 10,
      "comment": "Огромный мир и сильный сюжет.",
      "userId": 2,
      "gameId": 1,
      "createdAt": "2026-11-20T12:00:00.000Z",
      "updatedAt": "2026-11-20T12:00:00.000Z",
      "user": { "id": 2, "name": "Анна Соколова" },
      "game": { "id": 1, "title": "The Witcher 3: Wild Hunt", "imageUrl": "https://example.com/cover.jpg" }
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

Ошибки: 400.

### GET /api/reviews/:id

- Назначение: один отзыв с автором и игрой.
- Доступ: Guest.
- Успешный статус: 200.
- Ошибки: 400, 404.

### POST /api/reviews

- Назначение: создать отзыв от текущего пользователя.
- Доступ: User, Admin.
- Заголовки: `Content-Type: application/json`, `Authorization`.
- Успешный статус: 201.

Request: `{ "gameId": 1, "rating": 9, "comment": "Хорошая игра." }`

Ошибки: 400, 401, 403 заблокированный пользователь, 404 игра не найдена, 409 отзыв уже есть.

### PATCH /api/reviews/:id

- Назначение: изменить оценку и/или комментарий. Владелец или администратор.
- Доступ: владелец или Admin.
- Успешный статус: 200.
- Request: `{ "rating": 8, "comment": "Обновлённый текст." }`
- Ошибки: 400, 401, 403, 404.

### DELETE /api/reviews/:id

- Назначение: удалить отзыв. Владелец или администратор.
- Доступ: владелец или Admin.
- Успешный статус: 200.
- Response: `{ "success": true, "message": "Отзыв удалён" }`
- Ошибки: 401, 403, 404.

## Users

### GET /api/users

- Назначение: список пользователей без хеша пароля.
- Доступ: Admin.
- Query: `search`, `page`, `limit`.
- Успешный статус: 200.
- Ошибки: 401, 403.

### GET /api/users/:id

- Назначение: профиль и отзывы пользователя.
- Доступ: сам пользователь или Admin. Чужой профиль обычному пользователю недоступен.
- Успешный статус: 200.
- Ошибки: 401, 403, 404.

### PATCH /api/users/:id/role

- Назначение: назначить роль `USER` или `ADMIN`.
- Доступ: Admin. Свою роль изменить нельзя. Нельзя снять роль с последнего активного администратора.
- Заголовки: `Content-Type: application/json`, `Authorization`.
- Успешный статус: 200.
- Request: `{ "role": "ADMIN" }`
- Ошибки: 400, 401, 403, 404, 409.

### PATCH /api/users/:id/status

- Назначение: заблокировать или разблокировать пользователя через `isActive`.
- Доступ: Admin. Нельзя заблокировать себя и последнего активного администратора.
- Успешный статус: 200.
- Request: `{ "isActive": false }`
- Ошибки: 400, 401, 403, 404, 409.

Заблокированный пользователь получает 403 на защищённых маршрутах.

## Favorites

Список избранного всегда строится по пользователю из JWT. В запросе нет `userId`, поэтому чужое избранное прочитать или изменить нельзя. Повторное добавление той же игры не создаёт вторую запись.

### GET /api/favorites

- Назначение: избранные игры текущего пользователя.
- Параметры URL: нет.
- Query: нет.
- Доступ: User, Admin.
- Заголовки: `Authorization: Bearer <token>`.
- Успешный статус: 200.

Response:

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "gameId": 3,
      "createdAt": "2026-11-25T12:00:00.000Z",
      "game": {
        "id": 3,
        "title": "The Witcher 3: Wild Hunt",
        "averageRating": 0,
        "reviewCount": 0
      }
    }
  ]
}
```

`averageRating` равен 0, если у игры нет отзывов. Иначе это среднее арифметическое оценок из таблицы Review. `reviewCount` — число этих записей.

Ошибки: 401, 403.

### POST /api/favorites

- Назначение: добавить игру в избранное текущего пользователя.
- Параметры URL: нет.
- Доступ: User, Admin.
- Заголовки: `Content-Type: application/json`, `Authorization: Bearer <token>`.
- Успешный статус: 201, если запись создана; 200, если эта игра уже была в избранном.

Request:

```json
{ "gameId": 3 }
```

Ошибки: 400, 401, 403, 404.

### DELETE /api/favorites/:gameId

- Назначение: убрать игру из избранного текущего пользователя.
- Параметры URL: `gameId`.
- Доступ: User, Admin.
- Заголовки: `Authorization: Bearer <token>`.
- Успешный статус: 200.

Ошибки: 401, 403, 404. Если игра есть только в чужом избранном, ответ тоже 404.

## Admin

### GET /api/admin/stats

- Назначение: счётчики для панели управления. Значения считаются в PostgreSQL.
- Доступ: Admin.
- Успешный статус: 200.

Response:

```json
{
  "success": true,
  "data": { "games": 10, "users": 4, "genres": 6, "reviews": 8 }
}
```

Ошибки: 401, 403.

### GET /api/admin/activity

- Назначение: пять последних игр, пользователей и отзывов.
- Доступ: Admin.
- Успешный статус: 200.

Response:

```json
{
  "success": true,
  "data": {
    "games": [{ "id": 1, "title": "Cyberpunk 2077", "releaseYear": 2020, "createdAt": "...", "genre": { "id": 1, "name": "RPG" } }],
    "users": [{ "id": 1, "name": "Администратор", "email": "admin@gamevault.local", "role": "ADMIN", "isActive": true, "createdAt": "...", "updatedAt": "..." }],
    "reviews": [{ "id": 1, "rating": 8, "comment": "Текст", "userId": 2, "gameId": 1, "user": { "id": 2, "name": "Иван Петров" }, "game": { "id": 1, "title": "Cyberpunk 2077", "imageUrl": "https://example.com/cover.jpg" }, "createdAt": "...", "updatedAt": "..." }]
  }
}
```

Ошибки: 401, 403.
