# 🔐 Production-Grade Authentication Endpoints

## Overview
Всі ендпоїнти аутентифікації переписані з дотриманням best practices для security, обробки помилок та чистої архітектури.

---

## Key Features

✅ **Token Security**
- JWT токени зберігаються **ВИКЛЮЧНО** в httpOnly cookies (недоступна для JavaScript)
- Токени **НЕ відправляються** в тілі відповіді
- Браузер автоматично відправляє cookie з кожним запитом

✅ **Error Handling**
- Всі ендпоїнти обернуті в try/catch блоки
- Правильні HTTP статус коди (400, 401, 403, 404, 409, 500)
- Детальні повідомлення про помилки українською мовою

✅ **Password Security**
- bcryptjs хешування з salt-раундами 10
- Валідація пароля: мінімум 8 символів, велика літера, цифра
- Пароль ніколи не повертається у відповідях API

✅ **Input Validation**
- Валідація email формату
- Валідація наявності обов'язкових полів
- Trim/sanitize строкових полів
- Перевірка унікальності email

---

## Endpoints

### 1️⃣ POST `/api/auth/register`
**Реєстрація нового користувача**

**Request:**
```json
{
  "name": "Іван Петренко",
  "email": "ivan@example.com",
  "phone": "+380123456789",
  "password": "SecurePass123"
}
```

**Success Response (201 Created):**
```json
{
  "message": "Реєстрація успішна. Тепер ви можете увійти в систему."
}
```

**Error Responses:**
- `400` - Відсутні обов'язкові поля
- `400` - Невалідна email адреса
- `400` - Пароль не відповідає вимогам
- `409` - Email вже зареєстрований
- `500` - Помилка сервера

**Cookie Set:**
- ❌ НЕ встановлюється, оскільки користувач ще не вчинив вхід

---

### 2️⃣ POST `/api/auth/login`
**Вхід користувача в систему**

**Request:**
```json
{
  "email": "ivan@example.com",
  "password": "SecurePass123"
}
```

**Success Response (200 OK):**
```json
{
  "message": "Вхід успішний.",
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Іван Петренко",
    "email": "ivan@example.com",
    "phone": "+380123456789",
    "avatar": "😺",
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

**Cookie Set:**
```
Set-Cookie: token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...; 
  HttpOnly; 
  Secure (in production); 
  SameSite=Strict; 
  Max-Age=604800000 (7 days)
```

**Error Responses:**
- `400` - Відсутні email або пароль
- `401` - Користувача з такою email не знайдено
- `401` - Неправильний пароль
- `500` - Помилка сервера

---

### 3️⃣ GET `/api/auth/me`
**Отримати дані поточного авторизованого користувача**

**Headers Required:**
```
Cookie: token=<jwt_token>
```

**Success Response (200 OK):**
```json
{
  "_id": "507f1f77bcf86cd799439011",
  "name": "Іван Петренко",
  "email": "ivan@example.com",
  "phone": "+380123456789",
  "avatar": "😺",
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

**Error Responses:**
- `401` - Токен відсутній
- `401` - Токен істекш
- `403` - Невалідний токен
- `404` - Користувача не знайдено
- `500` - Помилка сервера

---

### 4️⃣ POST `/api/auth/logout`
**Вихід користувача з системи**

**Headers Required:**
```
Cookie: token=<jwt_token>
```

**Success Response (200 OK):**
```json
{
  "message": "Ви успішно вийшли з системи."
}
```

**Cookie Clear:**
```
Set-Cookie: token=; HttpOnly; SameSite=Strict; Max-Age=0; Path=/
```

**Error Responses:**
- `500` - Помилка сервера

---

## Middleware

### `verifyToken`
Защищает приватные маршруты. Автоматически проверяет JWT токен из cookies.

**Usage:**
```javascript
app.get('/api/protected-route', verifyToken, (req, res) => {
  // req.user содержит { userId, email } из decoded JWT
  console.log(req.user.userId);
});
```

**Error Handling:**
- `401` - Токен отсутствует
- `401` - TokenExpiredError (истекший токен)
- `403` - JsonWebTokenError (невалидный токен)

---

## Validation Functions

### `validateEmail(email)`
Проверяет формат email адреса.
```javascript
const isValid = validateEmail('user@example.com'); // true
```

### `validatePassword(password)`
Проверяет:
- Минимум 8 символов
- Минимум одну заглавную букву
- Минимум одну цифру

```javascript
const isValid = validatePassword('SecurePass123'); // true
const isInvalid = validatePassword('weak');        // false
```

---

## Security Best Practices Implemented

| Feature | Implementation |
|---------|-----------------|
| **Password Hashing** | bcryptjs (10 rounds) |
| **Token Storage** | httpOnly cookies only |
| **CSRF Protection** | SameSite=Strict |
| **XSS Protection** | httpOnly (JS can't access token) |
| **HTTPS Enforcement** | Secure flag in production |
| **Token Expiration** | 24 hours |
| **Input Validation** | Email format + password requirements |
| **Error Messages** | Generic + detailed logging |
| **SQL Injection** | MongoDB (parameterized queries) |
| **Rate Limiting** | Ready for implementation |

---

## Testing

### Register
```bash
POST http://localhost:5000/api/auth/register
Content-Type: application/json

{
  "name": "Test User",
  "email": "test@example.com",
  "phone": "+380123456",
  "password": "TestPass123"
}
```

### Login
```bash
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "test@example.com",
  "password": "TestPass123"
}
```

### Get Current User
```bash
GET http://localhost:5000/api/auth/me
Cookie: token=<received_from_login>
```

### Logout
```bash
POST http://localhost:5000/api/auth/logout
Cookie: token=<current_token>
```

---

## Environment Variables

```env
# Auth
JWT_SECRET=your_super_secret_key_at_least_32_chars_long_development_12345
COOKIE_EXPIRES_DAYS=7

# Node
NODE_ENV=development

# Database
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/db-name

# Server
PORT=5000
CORS_ORIGIN=http://localhost:5000
```

---

## Status Codes Summary

| Code | Meaning |
|------|---------|
| **200** | OK - Request successful |
| **201** | Created - Resource created |
| **400** | Bad Request - Invalid input |
| **401** | Unauthorized - Invalid credentials / expired token |
| **403** | Forbidden - Valid token but insufficient permissions |
| **404** | Not Found - Resource not found |
| **409** | Conflict - Duplicate email |
| **500** | Internal Server Error |

---

## Frontend Integration (script.js)

```javascript
// Login
const response = await fetch('http://localhost:5000/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include', // ВАЖНО: включить cookies
  body: JSON.stringify({ email, password })
});

// Get current user
const userResponse = await fetch('http://localhost:5000/api/auth/me', {
  method: 'GET',
  credentials: 'include' // ВАЖНО: браузер автоматически отправит cookie
});

// Logout
await fetch('http://localhost:5000/api/auth/logout', {
  method: 'POST',
  credentials: 'include'
});
```

---

## Next Steps

1. ✅ Auth endpoints refactored with production-grade code
2. ⏳ MongoDB connection verification
3. ⏳ Frontend integration testing
4. ⏳ Rate limiting middleware
5. ⏳ Password reset flow
6. ⏳ Refresh token implementation
