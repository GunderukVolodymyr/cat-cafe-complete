# 🐱 Cat Cafe Website - Phase 2 Redesign

Професійна架構 веб-сайту кіт-кафе з сучасною системою автентифікації, базою даних MongoDB та готовою до розгортання на глобальних хостингах.

## 🎯 Особливості

✅ **Сучасна автентифікація**
- JWT токени (access tokens)
- HttpOnly cookies для безпеки
- Bcrypt хешування паролів
- Валідація email та пароля

✅ **База Даних**
- MongoDB з оптимізованими індексами
- Схеми для користувачів, відгуків, котів, подій
- Валідація на рівні БД

✅ **Frontend**
- Modal компонент для входу/реєстрації на home.html
- Публічна частина видима без входу
- Приватні сторінки захищені middleware

✅ **Production-Ready**
- CORS конфігурація
- Обробка помилок
- Логування
- Готово до розгортання

## 📋 Передумови

- Node.js (v14+)
- MongoDB (локально на `mongodb://localhost:27017` або Atlas)
- npm або yarn

## 🚀 Встановлення та Запуск

### 1. Клонування репозиторія

```bash
git clone <repo-url>
cd cat-cafe-complete
```

### 2. Встановлення залежностей

```bash
npm install
```

### 3. Налаштування .env файлу

Скопіюйте `.env.example` в `.env`:

```bash
cp .env.example .env
```

Заповніть необхідні значення:

```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/cat-cafe
JWT_SECRET=your_super_secret_key_at_least_32_chars_long_123456
JWT_REFRESH_SECRET=your_refresh_secret_key_at_least_32_chars_long_12345
COOKIE_EXPIRES_DAYS=7
CORS_ORIGIN=http://localhost:5000,http://localhost:3000
NODE_ENV=development
```

### 4. Запуск MongoDB

**Локально:**
```bash
mongod
```

**Або використайте MongoDB Atlas:**
- Создайте обліковий запис на [mongodb.com](https://www.mongodb.com)
- Замініть `MONGODB_URI` на вашу строку підключення

### 5. Запуск сервера

**Режим розробки (з auto-reload):**
```bash
npm run dev
```

**Production режим:**
```bash
npm start
```

Сервер буде запущений на `http://localhost:5000`

## 📖 API Документація

### Автентифікація

#### Реєстрація
```
POST /api/auth/register
Content-Type: application/json

{
  "name": "Ім'я Користувача",
  "email": "user@example.com",
  "phone": "+380...",
  "password": "SecurePass123!"
}

Response: 201 Created
{ "message": "✅ Реєстрація успішна! Тепер увійдіть." }
```

Вимоги до пароля:
- Мінімум 8 символів
- Містить велику літеру
- Містить цифру

#### Вхід
```
POST /api/auth/login
Content-Type: application/json
Cookie: автоматично встановлюється

{
  "email": "user@example.com",
  "password": "SecurePass123!"
}

Response: 200 OK
{
  "message": "✅ Вхід успішний",
  "user": {
    "_id": "...",
    "name": "Ім'я",
    "email": "user@example.com",
    "phone": "+380...",
    "avatar": "😺"
  }
}
```

#### Отримати поточного користувача
```
GET /api/auth/me
Authorization: Bearer <token>
Cookie: token=<httpOnly cookie>

Response: 200 OK
{
  "_id": "...",
  "name": "Ім'я",
  "email": "user@example.com",
  "phone": "+380...",
  "avatar": "😺",
  "createdAt": "..."
}
```

#### Вихід
```
POST /api/auth/logout

Response: 200 OK
{ "message": "✅ Вихід успішний" }
```

### Користувачі

#### Отримати профіль
```
GET /api/users/profile
Authorization: Bearer <token>

Response: 200 OK
{ ... }
```

#### Оновити профіль
```
PUT /api/users/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Нове ім'я",
  "phone": "+380...",
  "avatar": "😸"
}

Response: 200 OK
{ ... }
```

### Відгуки

#### Отримати всі відгуки
```
GET /api/reviews

Response: 200 OK
[
  {
    "_id": "...",
    "userId": "...",
    "userName": "Ім'я",
    "text": "Чудово!",
    "rating": 5,
    "date": "..."
  }
]
```

#### Додати відгук
```
POST /api/reviews
Authorization: Bearer <token>
Content-Type: application/json

{
  "text": "Чудово!",
  "rating": 5
}

Response: 201 Created
{ ... }
```

### Котики

#### Отримати всіх котів
```
GET /api/cats

Response: 200 OK
[ { ... } ]
```

#### Додати кота
```
POST /api/cats
Content-Type: application/json

{
  "name": "Мур",
  "breed": "Перська",
  "age": 3,
  "description": "Дружелюбний",
  "color": "Помаранчевий",
  "image": "URL"
}

Response: 201 Created
{ ... }
```

### Події

#### Отримати всі події
```
GET /api/events

Response: 200 OK
[ { ... } ]
```

#### Додати подію
```
POST /api/events
Content-Type: application/json

{
  "title": "Вечір котів",
  "description": "Приходьте познайомитися з нашими котиками",
  "date": "2024-06-15",
  "time": "18:00",
  "maxParticipants": 30
}

Response: 201 Created
{ ... }
```

## 🔒 Безпека

- **HttpOnly Cookies**: Токени зберігаються в httpOnly cookies, недоступні для JavaScript
- **CORS**: Налаштовано для дозволу запитів тільки з авторизованих джерел
- **Bcrypt**: Паролі хешуються з солю (10 раундів)
- **JWT**: Токени мають термін дії 24 години
- **Валідація**: Email та пароль валідуються на клієнті та сервері

## 📦 Розгортання

### Render.com

1. Запуште код на GitHub
2. Перейдіть на [render.com](https://render.com)
3. Створіть новий Web Service
4. Виберіть ваш GitHub репозиторій
5. Налаштуйте环境 змінні в Dashboard
6. Deploy!

### Railway.app

1. Запуште код на GitHub
2. Перейдіть на [railway.app](https://railway.app)
3. Натисніть "New Project" → "Deploy from GitHub"
4. Виберіть ваш репозиторій
5. Додайте MongoDB плагін
6. Налаштуйте環境 змінні
7. Deploy!

### Vercel (Next.js) або інші платформи

Переконайтеся, що ви маєте:
- `.env.production` з production значеннями
- `.gitignore` налаштовано правильно
- MongoDB URI налаштовано для production

## 🛠 Структура Проекту

```
cat-cafe-complete/
├── server.js              # Express сервер
├── package.json           # Залежності
├── .env.example           # Шаблон環境 змінних
├── .gitignore             # Git конфігурація
├── README.md              # Цей файл
├── public/
│   ├── home.html          # Головна сторінка з Modal
│   ├── about.html         # Про нас
│   ├── profile.html       # Профіль користувача
│   ├── cats.html          # Сторінка котів
│   ├── reviews.html       # Відгуки
│   ├── events.html        # Події
│   ├── menu.html          # Меню
│   ├── drinks.html        # Напої
│   ├── styles.css         # Стилі (включаючи Modal)
│   └── script.js          # JavaScript (JWT, Modal логіка)
```

## 🔧 Розробка

### Додання нових маршрутів

1. Визначіть маршрут в `server.js`
2. Додайте middleware `verifyToken` для приватних маршрутів
3. Верніть JSON відповідь

### Добавлення нових полів до User

1. Оновіть `userSchema` в `server.js`
2. Додайте валідацію
3. Оновіть відповідні endpoints

## 🐛 Troubleshooting

### MongoDB не підключується

```
❌ ПОМИЛКА MongoDB: connect ECONNREFUSED
```

Переконайтеся, що:
- MongoDB запущена (`mongod` локально)
- `MONGODB_URI` налаштована правильно
- MongoDB Atlas IP на whitelist (якщо використовується)

### Токен невалідний

```
❌ Невалідний або istekший токен
```

- Токен може бути истекшим (24 години)
- Впевніться, що `JWT_SECRET` однаковий на фронтенді та бекенді
- Очистіть cookies браузера

### CORS помилки

```
Access to XMLHttpRequest blocked by CORS policy
```

- Додайте URL фронтенду до `CORS_ORIGIN` в `.env`
- Переконайтеся, що `credentials: 'include'` використовується в fetch запитах

## 📝 Ліцензія

MIT License

## 📧 Контакти

За питаннями звертайтеся до розробника.

---

**Версія**: 2.0 (Phase 2 Redesign)  
**Останнє оновлення**: 2024  
**Статус**: Production Ready 🚀
