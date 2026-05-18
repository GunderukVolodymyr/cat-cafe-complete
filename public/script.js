// =====================================================
// CENTRALIZED API CONFIGURATION
// =====================================================

const API_BASE = 'http://localhost:5000/api';

/**
 * Централізована функція для всіх API запитів
 * ЗАВЖДИ включає credentials: 'include' для httpOnly cookies
 */
async function apiCall(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  
  const config = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    credentials: 'include' // 🔑 ЗАВЖДИ включаємо cookies!
  };

  try {
    const response = await fetch(url, config);
    const data = await response.json();

    // Якщо токен истік (401), редиректимо на login
    if (response.status === 401 && !endpoint.includes('/auth/')) {
      console.warn('🔴 Token expired, redirecting to login');
      redirectTo('login.html');
      return null;
    }

    return {
      ok: response.ok,
      status: response.status,
      data: data
    };
  } catch (error) {
    console.error('API Error:', error);
    return {
      ok: false,
      status: 0,
      data: { error: `Помилка мережі: ${error.message}` }
    };
  }
}

// =====================================================
// UTILITY FUNCTIONS
// =====================================================

function redirectTo(path) {
  window.location.href = path;
}

function getPageName() {
  return window.location.pathname.split('/').pop().toLowerCase() || 'index.html';
}

function showError(elementId, message) {
  const el = document.getElementById(elementId);
  if (el) {
    el.textContent = message;
    el.style.display = 'block';
  }
}

function hideError(elementId) {
  const el = document.getElementById(elementId);
  if (el) {
    el.style.display = 'none';
    el.textContent = '';
  }
}

// =====================================================
// AUTHENTICATION FUNCTIONS
// =====================================================

/**
 * Отримати поточного користувача
 */
async function getCurrentUser() {
  const result = await apiCall('/auth/me');
  return result?.ok ? result.data : null;
}

/**
 * Увійти до системи
 */
async function loginUser(email, password) {
  const result = await apiCall('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });

  return result;
}

/**
 * Зареєструватися
 */
async function registerUser(name, email, phone, password) {
  const result = await apiCall('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, phone, password })
  });

  return result;
}

/**
 * Вийти з системи
 */
async function logoutUser() {
  await apiCall('/auth/logout', {
    method: 'POST'
  });
  redirectTo('index.html');
}

// =====================================================
// AUTH STATUS CHECK
// =====================================================

/**
 * Перевірити статус авторизації при завантаженні
 * Оновлює header залежно від того, хто зайшов
 */
async function checkAuthStatus() {
  const user = await getCurrentUser();
  updateHeader(user);
  return user;
}

/**
 * Динамічно замінити header на інших сторінках
 */
function replacePageHeader(user) {
  const existingHeader = document.querySelector('header.topbar');
  if (!existingHeader) return;

  const profileHTML = user 
    ? `<span id="user-info"><a id="user-link" class="topbar__profile-link" href="profile.html">${user.name || user.email}</a><a id="logout-link" class="topbar__link" href="#">Вийти</a></span>`
    : `<a id="auth-trigger-btn" class="topbar__link topbar__link--primary" href="login.html">Вхід</a>`;

  existingHeader.querySelector('.topbar__profile').innerHTML = profileHTML;

  if (user && document.getElementById('logout-link')) {
    document.getElementById('logout-link').addEventListener('click', (e) => {
      e.preventDefault();
      logoutUser();
    });
  }
}

/**
 * Оновити header залежно від статусу авторизації
 */
function updateHeader(user) {
  const authBtn = document.getElementById('auth-trigger-btn');
  const userInfo = document.getElementById('user-info');
  const userName = document.getElementById('user-name');
  const userLink = document.getElementById('user-link');
  const logoutLink = document.getElementById('logout-link');

  if (user) {
    // Користувач залогінений
    if (authBtn) authBtn.style.display = 'none';
    if (userInfo) userInfo.style.display = 'flex';
    if (userName) userName.textContent = user.name || user.email;
    if (userLink) userLink.textContent = user.name || user.email;
    
    if (logoutLink && !logoutLink.hasLogoutListener) {
      logoutLink.addEventListener('click', (e) => {
        e.preventDefault();
        logoutUser();
      });
      logoutLink.hasLogoutListener = true;
    }
  } else {
    // Користувач не залогінений
    if (authBtn) authBtn.style.display = 'block';
    if (userInfo) userInfo.style.display = 'none';
    if (userName) userName.textContent = 'гостю';
  }
  
  // Також замінюємо header на інших сторінках
  replacePageHeader(user);
}

// =====================================================
// FORM HANDLERS - LOGIN
// =====================================================

function setupLoginForm() {
  const form = document.getElementById('login-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');

    // Валідація
    if (!email || !password) {
      showError('login-error', '❌ Будь ласка, заповніть все поля');
      return;
    }

    // Показуємо завантаження
    showError('login-error', '⏳ Завантаження...');

    const result = await loginUser(email, password);

    if (result.ok) {
      hideError('login-error');
      // Редирект на головну
      setTimeout(() => redirectTo('index.html'), 500);
    } else {
      const errorMsg = result.data.error || 'Помилка при вході';
      showError('login-error', `❌ ${errorMsg}`);
    }
  });
}

// =====================================================
// FORM HANDLERS - REGISTER
// =====================================================

function setupRegisterForm() {
  const form = document.getElementById('register-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const phone = document.getElementById('register-phone').value.trim();
    const password = document.getElementById('register-password').value;
    const errorEl = document.getElementById('register-error');

    // Валідація полів
    if (!name || !email || !phone || !password) {
      showError('register-error', '❌ Будь ласка, заповніть все поля');
      return;
    }

    // Валідація email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showError('register-error', '❌ Невалідна email адреса');
      return;
    }

    // Валідація пароля
    if (password.length < 8) {
      showError('register-error', '❌ Пароль повинен мати мінімум 8 символів');
      return;
    }
    if (!/[A-Z]/.test(password)) {
      showError('register-error', '❌ Пароль повинен містити велику літеру');
      return;
    }
    if (!/[0-9]/.test(password)) {
      showError('register-error', '❌ Пароль повинен містити цифру');
      return;
    }

    // Показуємо завантаження
    showError('register-error', '⏳ Реєстрація...');

    const result = await registerUser(name, email, phone, password);

    if (result.ok) {
      hideError('register-error');
      // Редирект на сторінку входу з повідомленням
      showError('register-error', '✅ Реєстрація успішна! Перенаправляємо...');
      setTimeout(() => redirectTo('login.html'), 1500);
    } else {
      const errorMsg = result.data.error || 'Помилка при реєстрації';
      showError('register-error', `❌ ${errorMsg}`);
    }
  });
}

// =====================================================
// INITIALIZATION
// =====================================================

document.addEventListener('DOMContentLoaded', async () => {
  // Перевіряємо авторизацію на кожній сторінці
  await checkAuthStatus();

  // Налаштовуємо форми, якщо вони існують
  setupLoginForm();
  setupRegisterForm();
});
