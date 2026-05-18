// =====================================================
// API CONFIGURATION
// =====================================================
const API_BASE = 'http://localhost:5000/api';

// =====================================================
// UTILITY FUNCTIONS
// =====================================================

function getPageName() {
  return window.location.pathname.split('/').pop().toLowerCase();
}

function redirectTo(path) {
  window.location.href = path;
}

// =====================================================
// AUTH STATE MANAGEMENT
// =====================================================

async function getCurrentUser() {
  try {
    const response = await fetch(`${API_BASE}/auth/me`, {
      credentials: 'include' // Include cookies
    });
    if (!response.ok) return null;
    return await response.json();
  } catch (err) {
    console.error('Error fetching current user:', err);
    return null;
  }
}

async function loginUser(email, password) {
  try {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, error: data.error || 'Помилка входу' };
    }
    return { success: true, user: data.user };
  } catch (err) {
    return { success: false, error: 'Помилка мережі: ' + err.message };
  }
}

async function registerUser(name, email, phone, password) {
  try {
    const response = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone, password })
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, error: data.error || 'Помилка реєстрації' };
    }
    return { success: true, message: data.message };
  } catch (err) {
    return { success: false, error: 'Помилка мережи: ' + err.message };
  }
}

async function logoutUser() {
  try {
    await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      credentials: 'include'
    });
  } catch (err) {
    console.error('Logout error:', err);
  }
}

// =====================================================
// MODAL MANAGEMENT
// =====================================================

function initAuthModal() {
  const modal = document.getElementById('auth-modal');
  const triggerBtn = document.getElementById('auth-trigger-btn');
  const closeBtn = document.querySelector('.modal__close');
  const overlay = document.querySelector('.modal__overlay');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const toggleFormText = document.getElementById('toggle-form-text');
  const modalTitle = document.getElementById('modal-title');

  if (!modal) return;

  // Open modal
  triggerBtn.addEventListener('click', () => {
    modal.classList.remove('modal--hidden');
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
    toggleFormText.innerHTML = 'Немає облікового запису? <button type="button" id="toggle-form-btn" class="btn btn--link">Зареєструватися</button>';
    modalTitle.textContent = 'Вхід у систему';
    reattachToggleListener();
  });

  // Close modal
  const closeModal = () => {
    modal.classList.add('modal--hidden');
    document.getElementById('login-error').textContent = '';
    document.getElementById('register-error').textContent = '';
  };

  closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', closeModal);

  // Toggle between login and register
  function reattachToggleListener() {
    const newToggleBtn = document.getElementById('toggle-form-btn');
    if (newToggleBtn) {
      newToggleBtn.addEventListener('click', toggleForm);
    }
  }

  function toggleForm() {
    if (loginForm.style.display === 'block') {
      // Switch to register
      loginForm.style.display = 'none';
      registerForm.style.display = 'block';
      toggleFormText.innerHTML = 'Вже маєте обліковий запис? <button type="button" id="toggle-form-btn" class="btn btn--link">Увійти</button>';
      modalTitle.textContent = 'Реєстрація';
      reattachToggleListener();
    } else {
      // Switch to login
      loginForm.style.display = 'block';
      registerForm.style.display = 'none';
      toggleFormText.innerHTML = 'Немає облікового запису? <button type="button" id="toggle-form-btn" class="btn btn--link">Зареєструватися</button>';
      modalTitle.textContent = 'Вхід у систему';
      reattachToggleListener();
    }
  }

  // Handle login form submission
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = loginForm.querySelector('input[name="email"]').value.trim();
    const password = loginForm.querySelector('input[name="password"]').value;
    const errorEl = document.getElementById('login-error');

    errorEl.textContent = 'Завантаження...';

    const result = await loginUser(email, password);
    if (result.success) {
      errorEl.textContent = '';
      closeModal();
      loginForm.reset();
      updateUserUI();
      // Reload page to reflect auth state
      setTimeout(() => window.location.reload(), 300);
    } else {
      errorEl.textContent = result.error;
    }
  });

  // Handle register form submission
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = registerForm.querySelector('input[name="name"]').value.trim();
    const email = registerForm.querySelector('input[name="email"]').value.trim();
    const phone = registerForm.querySelector('input[name="phone"]').value.trim();
    const password = registerForm.querySelector('input[name="password"]').value;
    const errorEl = document.getElementById('register-error');

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      errorEl.textContent = 'Невалідна email адреса';
      return;
    }

    // Validate password
    if (password.length < 8) {
      errorEl.textContent = 'Пароль повинен мати мінімум 8 символів';
      return;
    }
    if (!/[A-Z]/.test(password)) {
      errorEl.textContent = 'Пароль повинен містити принаймні одну велику літеру';
      return;
    }
    if (!/[0-9]/.test(password)) {
      errorEl.textContent = 'Пароль повинен містити принаймні одну цифру';
      return;
    }

    errorEl.textContent = 'Завантаження...';

    const result = await registerUser(name, email, phone, password);
    if (result.success) {
      errorEl.textContent = '';
      registerForm.reset();
      // Switch to login form
      registerForm.style.display = 'none';
      loginForm.style.display = 'block';
      toggleFormText.innerHTML = 'Немає облікового запису? <button type="button" id="toggle-form-btn" class="btn btn--link">Зареєструватися</button>';
      modalTitle.textContent = 'Вхід у систему';
      document.getElementById('login-error').textContent = '✅ Реєстрація успішна! Тепер увійдіть.';
      reattachToggleListener();
    } else {
      errorEl.textContent = result.error;
    }
  });
}

// =====================================================
// UI UPDATES
// =====================================================

async function updateUserUI() {
  const user = await getCurrentUser();
  const authTrigger = document.getElementById('auth-trigger-btn'); // У тебе його тепер немає в index.html
  const userInfo = document.getElementById('user-info');
  const userLink = document.getElementById('user-link');
  const logoutLink = document.getElementById('logout-link');
  const userName = document.getElementById('user-name');

  if (user) {
    // Якщо користувач увійшов
    if (authTrigger) authTrigger.style.display = 'none'; // Додана перевірка if
    if (userInfo) userInfo.style.display = 'flex';
    if (userLink) userLink.textContent = user.name || user.email;
    if (userName) userName.textContent = user.name || user.email;

    if (logoutLink) {
      logoutLink.addEventListener('click', async (e) => {
        e.preventDefault();
        await logoutUser();
        redirectTo('index.html');
      });
    }
  } else {
    // Якщо не увійшов
    if (authTrigger) authTrigger.style.display = 'block'; // Додана перевірка if
    if (userInfo) userInfo.style.display = 'none';
    if (userName) userName.textContent = 'гостю';
  }
}

// =====================================================
// INITIALIZATION
// =====================================================

async function init() {
  initAuthModal();
  updateUserUI();
}

// Run on page load
document.addEventListener('DOMContentLoaded', init);

// Also run on page visibility change (handles token refresh)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    updateUserUI();
  }
});
