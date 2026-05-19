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
// DATABASE OPERATIONS - CRUD для PROFILE
// =====================================================

/**
 * Завантажити та відобразити профіль користувача
 */
async function loadUserProfile() {
  const user = await getCurrentUser();
  if (!user) return;

  const profileName = document.getElementById('profile-name');
  const profileEmail = document.getElementById('profile-email');
  const profilePhone = document.getElementById('profile-phone');

  if (profileName) profileName.textContent = user.name || 'Користувач';
  if (profileEmail) profileEmail.textContent = user.email || '—';
  if (profilePhone) profilePhone.textContent = user.phone || '—';
}

// =====================================================
// DATABASE OPERATIONS - CRUD для CATS
// =====================================================

/**
 * Завантажити всіх котів з БД
 */
async function loadCats() {
  try {
    const result = await apiCall('/cats');
    if (!result.ok) return [];
    
    const catsContainer = document.getElementById('cats-list');
    const catsTemplate = document.getElementById('cats-template');

    if (!catsContainer) return result.data || [];

    catsContainer.innerHTML = '';

    if (!result.data || result.data.length === 0) {
      catsContainer.innerHTML = '<p class="empty-message">Котики поки що не додані</p>';
      return [];
    }

    result.data.forEach(cat => {
      const catCard = document.createElement('div');
      catCard.className = 'cat-card';
      const imageHtml = cat.image && cat.image.startsWith('http') 
        ? `<img src="${cat.image}" alt="${cat.name}" class="cat-card__image" />` 
        : `<div class="cat-avatar">${cat.image || '😺'}</div>`;
      
      catCard.innerHTML = `
        ${imageHtml}
        <h3>${cat.name || 'Без імені'}</h3>
        <p><strong>Порода:</strong> ${cat.breed || '—'}</p>
        <p><strong>Вік:</strong> ${cat.age ? cat.age + ' років' : '—'}</p>
        <p>${cat.description || 'Опис відсутній'}</p>
        ${cat.color ? `<p><strong>Колір:</strong> ${cat.color}</p>` : ''}
      `;
      catsContainer.appendChild(catCard);
    });

    return result.data;
  } catch (err) {
    console.error('Load cats error:', err);
    return [];
  }
}

// =====================================================
// DATABASE OPERATIONS - CRUD для EVENTS
// =====================================================

/**
 * Завантажити всі події з БД
 */
async function loadEvents() {
  try {
    const result = await apiCall('/events');
    if (!result.ok) return [];

    const eventsContainer = document.getElementById('events-list');
    if (!eventsContainer) return result.data || [];

    eventsContainer.innerHTML = '';

    if (!result.data || result.data.length === 0) {
      eventsContainer.innerHTML = '<p class="empty-message">Заходів немає</p>';
      return [];
    }

    result.data.forEach(event => {
      const eventCard = document.createElement('div');
      eventCard.className = 'event-card';
      eventCard.innerHTML = `
        <h3>${event.title || 'Без назви'}</h3>
        <p><strong>Дата:</strong> ${event.date || '—'}</p>
        <p><strong>Час:</strong> ${event.time || '—'}</p>
        <p>${event.description || 'Опис відсутній'}</p>
        <p><strong>Макс учасників:</strong> ${event.maxParticipants || '50'}</p>
        <span class="event-status" data-status="${event.status || 'upcoming'}">
          ${event.status === 'upcoming' ? '🔵 Очікується' : event.status === 'ongoing' ? '🟢 Проходить' : '⚫ Завершено'}
        </span>
      `;
      eventsContainer.appendChild(eventCard);
    });

    return result.data;
  } catch (err) {
    console.error('Load events error:', err);
    return [];
  }
}

// =====================================================
// DATABASE OPERATIONS - CRUD для REVIEWS
// =====================================================

/**
 * Завантажити всі відгуки з БД
 */
async function loadReviews() {
  try {
    const result = await apiCall('/reviews');
    if (!result.ok) return [];

    const reviewsContainer = document.getElementById('reviews-list');
    if (!reviewsContainer) return result.data || [];

    reviewsContainer.innerHTML = '';

    if (!result.data || result.data.length === 0) {
      reviewsContainer.innerHTML = '<p class="empty-message">Відгуків ще немає</p>';
      return [];
    }

    result.data.forEach(review => {
      const reviewCard = document.createElement('div');
      reviewCard.className = 'review-card';
      reviewCard.innerHTML = `
        <div class="review-header">
          <h4>${review.userName || 'Анонім'}</h4>
          <span class="review-rating">${'⭐'.repeat(review.rating || 0)}</span>
        </div>
        <p>${review.text || 'Без тексту'}</p>
        <small>${new Date(review.date).toLocaleDateString('uk-UA') || '—'}</small>
      `;
      reviewsContainer.appendChild(reviewCard);
    });

    return result.data;
  } catch (err) {
    console.error('Load reviews error:', err);
    return [];
  }
}

/**
 * Додати новий відгук
 */
async function addReview(text, rating) {
  const result = await apiCall('/reviews', {
    method: 'POST',
    body: JSON.stringify({ text, rating })
  });

  return result;
}

/**
 * Налаштувати форму для додавання відгуку
 */
function setupReviewForm() {
  const form = document.getElementById('review-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const text = document.getElementById('review-text').value.trim();
    const rating = document.getElementById('review-rating').value;
    const errorEl = document.getElementById('review-error');

    if (!text) {
      showError('review-error', '❌ Будь ласка, напишіть відгук');
      return;
    }

    showError('review-error', '⏳ Додавання...');

    const result = await addReview(text, rating);

    if (result.ok) {
      hideError('review-error');
      form.reset();
      // Перезавантажуємо список відгуків
      await loadReviews();
      showError('review-error', '✅ Відгук успішно додано!');
      setTimeout(() => hideError('review-error'), 2000);
    } else {
      const errorMsg = result.data.error || 'Помилка при додаванні відгуку';
      showError('review-error', `❌ ${errorMsg}`);
    }
  });
}

// =====================================================
// INITIALIZATION
// =====================================================

document.addEventListener('DOMContentLoaded', async () => {
  // Перевіряємо авторизацію на кожній сторінці
  const user = await checkAuthStatus();

  // Налаштовуємо форми, якщо вони існують
  setupLoginForm();
  setupRegisterForm();
  setupReviewForm();

  // Завантажуємо дані залежно від сторінки
  const pageName = getPageName();

  if (pageName === 'profile.html') {
    await loadUserProfile();
  }
  
  if (pageName === 'cats.html') {
    await loadCats();
  }
  
  if (pageName === 'events.html') {
    await loadEvents();
  }
  
  if (pageName === 'reviews.html') {
    await loadReviews();
  }
});
