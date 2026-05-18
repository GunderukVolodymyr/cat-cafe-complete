# 🎨 Frontend Architecture Redesign

## Огляд

Фронтенд був повністю переробітий з модальної архітектури на чисту та масштабовану структуру з окремими сторінками для авторизації.

---

## 📁 Структура файлів

```
public/
├── script.js           ← Централізований скрипт з новою архітектурою
├── header-manager.js   ← Управління header на всіх сторінках
├── styles.css          ← Глобальні стилі
│
├── index.html          ← Головна сторінка з оновленим header
├── login.html          ← Сторінка входу (окремо від модалі)
├── register.html       ← Сторінка реєстрації (окремо від модалі)
├── about.html          ← Про нас
├── cats.html           ← Котики
├── events.html         ← События
├── reviews.html        ← Відгуки
├── menu.html           ← Меню
├── drinks.html         ← Напої
├── profile.html        ← Профіль користувача
└── test.html           ← Інтерактивний тест API
```

---

## 🔑 Ключові зміни

### 1. Централізована функція API (`apiCall()`)

```javascript
async function apiCall(endpoint, options = {}) {
  // ЗАВЖДИ включає credentials: 'include' для httpOnly cookies
  // Автоматично редиректить на login при 401
  // Обробляє помилки мережі
}
```

**Користування:**
```javascript
const result = await apiCall('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email, password })
});

if (result.ok) {
  // Успішно
} else {
  // Помилка: result.data.error
}
```

---

### 2. Функція перевірки авторизації (`checkAuthStatus()`)

Викликається при завантаженні КОЖНОЇ сторінки:

```javascript
document.addEventListener('DOMContentLoaded', async () => {
  await checkAuthStatus();  // Перевіряє /api/auth/me
  setupLoginForm();         // Якщо є форма входу
  setupRegisterForm();      // Якщо є форма реєстрації
});
```

**Що вона робить:**
1. ✅ Робить запит на `GET /api/auth/me`
2. ✅ Якщо користувач залогінений - оновлює header
3. ✅ Якщо не залогінений - показує кнопку входу

---

### 3. Динамічна заміна Header (`updateHeader()`)

Автоматично оновлює header на всіх сторінках:

**Якщо користувач залогінений:**
```html
<div class="topbar__profile">
  <a id="user-link" href="profile.html">Іван Петренко</a>
  <a id="logout-link" href="#">Вийти</a>
</div>
```

**Якщо не залогінений:**
```html
<div class="topbar__profile">
  <a id="auth-trigger-btn" href="login.html">Вхід</a>
</div>
```

---

### 4. Обробка форм входу та реєстрації

#### login.html
```html
<form id="login-form">
  <input type="email" id="login-email" />
  <input type="password" id="login-password" />
  <div id="login-error"></div>
</form>
```

**Обробка:**
```javascript
function setupLoginForm() {
  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const result = await loginUser(email, password);
    if (result.ok) {
      redirectTo('index.html');
    } else {
      showError('login-error', result.data.error);
    }
  });
}
```

#### register.html
```html
<form id="register-form">
  <input type="text" id="register-name" />
  <input type="email" id="register-email" />
  <input type="tel" id="register-phone" />
  <input type="password" id="register-password" />
  <div id="register-error"></div>
</form>
```

**Обробка:**
- Валідація email за regex
- Валідація пароля (мінімум 8 символів, велика літера, цифра)
- Показ помилок в реальному часі
- Редирект на login при успіху

---

## 🔄 Робочий процес

### Реєстрація
1. Користувач переходить на `/register.html`
2. Заповнює форму
3. `setupRegisterForm()` перехоплює submit
4. `registerUser()` робить POST на `/api/auth/register`
5. При успіху → перенаправляємо на `/login.html`
6. При помилці → показуємо помилку в `#register-error`

### Вхід
1. Користувач переходить на `/login.html`
2. Заповнює форму
3. `setupLoginForm()` перехоплює submit
4. `loginUser()` робить POST на `/api/auth/login`
5. Backend встановлює httpOnly cookie з токеном
6. При успіху → перенаправляємо на `/index.html`
7. При помилці → показуємо помилку в `#login-error`

### На будь-якій сторінці
1. Page load → `DOMContentLoaded`
2. `checkAuthStatus()` робить GET на `/api/auth/me`
3. Якщо 200 OK → користувач залогінений
4. `updateHeader()` оновлює header:
   - Ховає кнопку "Вхід"
   - Показує ім'я користувача
   - Показує кнопку "Вийти"

### Вихід
1. Користувач клікає на "Вийти"
2. `logoutUser()` робить POST на `/api/auth/logout`
3. Backend очищує cookie
4. Перенаправляємо на `/index.html`
5. `checkAuthStatus()` перевіряє знову
6. Header оновлюється - показується кнопка "Вхід"

---

## 🛡️ Безпека

### httpOnly Cookies
- ✅ Токен ЗАВЖДИ передається в cookie
- ✅ Недоступний для JavaScript (захист від XSS)
- ✅ Автоматично відправляється з кожним запитом
- ✅ Backend встановлює `sameSite: 'strict'` та `secure` (в production)

### Валідація
- ✅ Email валідація за regex
- ✅ Пароль: мінімум 8 символів, велика літера, цифра
- ✅ Помилки показуються у UI (безпечні повідомлення)
- ✅ Protected endpoints повертають 401 без токена

---

## 📱 Утиліти

### `apiCall(endpoint, options)`
Центральна функція для всіх запитів. ЗАВЖДИ включає `credentials: 'include'`.

### `checkAuthStatus()`
Перевіряє авторизацію при завантаженні сторінки.

### `updateHeader(user)`
Оновлює header залежно від статусу користувача.

### `showError(elementId, message)`
Показує помилку в UI.

### `hideError(elementId)`
Ховає помилку.

### `redirectTo(path)`
Перенаправляє на інший URL.

### `getCurrentUser()`
Отримує дані поточного користувача з `/api/auth/me`.

### `loginUser(email, password)`
Робить запит на вхід.

### `registerUser(name, email, phone, password)`
Робить запит на реєстрацію.

### `logoutUser()`
Робить запит на вихід та перенаправляє на index.html.

---

## ✅ Тестування

### Автоматичний тест
```bash
node test-frontend.js
```

Перевіряє:
- ✅ Реєстрацію
- ✅ Вхід
- ✅ Отримання профілю (protected)
- ✅ Вихід
- ✅ Відмову доступу без авторизації

### Ручне тестування
1. Відкрийте `http://localhost:5000/public/test.html`
2. Протестуйте всі форми та API

---

## 🎯 Переваги нової архітектури

| Аспект | До | Після |
|--------|-----|-------|
| **Форми** | Модалі в одному файлі | Окремі сторінки |
| **API** | Різні форми запитів | Централізована функція |
| **Авторизація** | Ручна перевірка | Автоматична при завантаженні |
| **Header** | Один формат | Динамічна заміна на всіх сторінках |
| **Помилки** | Не завжди видні | Чітко виводяться в UI |
| **Cookies** | Ручна обробка | Автоматична з credentials |

---

## 📝 Приклади

### Додавання нового API запиту

```javascript
async function getCats() {
  const result = await apiCall('/cats');
  if (result.ok) {
    console.log(result.data); // Масив котів
  } else {
    console.error(result.data.error);
  }
}
```

### Додавання нової форми

```html
<form id="my-form">
  <input type="text" id="my-input" />
  <div id="my-error"></div>
</form>
```

```javascript
document.getElementById('my-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const value = document.getElementById('my-input').value;
  
  const result = await apiCall('/my-endpoint', {
    method: 'POST',
    body: JSON.stringify({ value })
  });
  
  if (result.ok) {
    // Success
  } else {
    showError('my-error', result.data.error);
  }
});
```

---

## 🚀 Готово до production!

Архітектура повністю готова до розгортання на production сервері.
