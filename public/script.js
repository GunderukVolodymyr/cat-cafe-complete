const STORAGE_KEY_USERS = 'catCafeUsers';
const STORAGE_KEY_CURRENT = 'catCafeCurrentUser';
const STORAGE_KEY_REVIEWS = 'catCafeReviews';

function loadUsers() {
  const raw = localStorage.getItem(STORAGE_KEY_USERS);
  return raw ? JSON.parse(raw) : [];
}

function saveUsers(users) {
  localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
}

function loadReviews() {
  const raw = localStorage.getItem(STORAGE_KEY_REVIEWS);
  return raw ? JSON.parse(raw) : [];
}

function saveReviews(reviews) {
  localStorage.setItem(STORAGE_KEY_REVIEWS, JSON.stringify(reviews));
}

function getCurrentUserEmail() {
  return sessionStorage.getItem(STORAGE_KEY_CURRENT);
}

function setCurrentUserEmail(email) {
  sessionStorage.setItem(STORAGE_KEY_CURRENT, email);
}

function clearCurrentUser() {
  sessionStorage.removeItem(STORAGE_KEY_CURRENT);
}

function getPageName() {
  return window.location.pathname.split('/').pop().toLowerCase();
}

function showAlert(message) {
  window.alert(message);
}

function findUserByEmail(email) {
  const users = loadUsers();
  return users.find((user) => user.email.toLowerCase() === email.toLowerCase());
}

function redirectTo(path) {
  window.location.href = path;
}

function initSampleReviews() {
  const reviews = loadReviews();
  if (reviews.length > 0) return;
  const sampleReviews = [
    {
      name: 'Ірина',
      text: 'Чудовий заклад! Коти милі, а атмосфера дуже тепла.',
      rating: 5,
      date: '18.10.2024'
    },
    {
      name: 'Андрій',
      text: 'Смачно, але місць іноді замало. В цілому класне місце.',
      rating: 4,
      date: '16.10.2024'
    },
    {
      name: 'Олена',
      text: 'Мені сподобалось, але можна зробити більше десертів.',
      rating: 3,
      date: '14.10.2024'
    }
  ];
  saveReviews(sampleReviews);
}

function renderUserLink(user) {
  const userLink = document.getElementById('user-link');
  if (!userLink) return;
  if (user) {
    userLink.textContent = user.name || user.email;
    userLink.href = 'profile.html';
  } else {
    userLink.textContent = 'Профіль';
    userLink.href = 'profile.html';
  }
}

function initLoginPage() {
  const loginForm = document.getElementById('login-form');
  if (!loginForm) return;

  if (getCurrentUserEmail()) {
    redirectTo('home.html');
    return;
  }

  loginForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const user = findUserByEmail(email);

    if (!user) {
      showAlert('Користувача з такою поштою не знайдено.');
      return;
    }

    if (user.password !== password) {
      showAlert('Пароль неправильний. Спробуйте ще раз.');
      return;
    }

    setCurrentUserEmail(user.email);
    redirectTo('home.html');
  });
}

function initRegisterPage() {
  const registerForm = document.getElementById('register-form');
  if (!registerForm) return;

  if (getCurrentUserEmail()) {
    redirectTo('home.html');
    return;
  }

  registerForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const phone = document.getElementById('register-phone').value.trim();
    const password = document.getElementById('register-password').value;

    if (!name || !email || !phone || !password) {
      showAlert('Будь ласка, заповніть всі поля.');
      return;
    }

    const users = loadUsers();
    const existing = users.find((user) => user.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      showAlert('Користувач з такою поштою вже існує. Використайте іншу пошту.');
      return;
    }

    users.push({ name, email, phone, password });
    saveUsers(users);
    showAlert('Реєстрація пройшла успішно. Тепер увійдіть.');
    redirectTo('index.html');
  });
}

function initGlobalUser() {
  const currentUserEmail = getCurrentUserEmail();
  const user = currentUserEmail ? findUserByEmail(currentUserEmail) : null;
  renderUserLink(user);

  const userNameHeader = document.getElementById('user-name');
  if (userNameHeader && user) {
    userNameHeader.textContent = user.name;
  }
}

function initProtectedPage() {
  const page = getPageName();
  const protectedPages = ['home.html', 'about.html', 'events.html', 'reviews.html', 'cats.html', 'menu.html', 'profile.html'];
  if (!protectedPages.includes(page)) return;

  if (!getCurrentUserEmail()) {
    redirectTo('index.html');
    return;
  }
}

function renderReviews() {
  const reviewsList = document.getElementById('reviews-list');
  if (!reviewsList) return;

  const reviews = loadReviews();
  if (reviews.length === 0) {
    reviewsList.innerHTML = '<p class="reviews-empty">Немає відгуків. Станьте першим!</p>';
    return;
  }

  reviewsList.innerHTML = reviews
    .map((review) => {
      const stars = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);
      return `
        <div class="review-item">
          <div class="review-item__header">
            <span class="review-item__name">${review.name}</span>
            <span class="review-item__rating">${stars}</span>
          </div>
          <p class="review-item__text">${review.text}</p>
          <div class="review-item__date">${review.date}</div>
        </div>
      `;
    })
    .join('');
}

function initReviewsPage() {
  const reviewsSection = document.querySelector('.reviews-screen');
  if (!reviewsSection) return;

  initSampleReviews();
  renderReviews();

  const reviewForm = document.getElementById('review-form');
  const reviewUserName = document.getElementById('review-user-name');
  const reviewDate = document.getElementById('review-date');
  const currentUserEmail = getCurrentUserEmail();
  const currentUser = currentUserEmail ? findUserByEmail(currentUserEmail) : null;

  if (reviewUserName && currentUser) {
    reviewUserName.textContent = currentUser.name;
  }
  if (reviewDate) {
    const today = new Date();
    const dateString = `${String(today.getDate()).padStart(2, '0')}.${String(today.getMonth() + 1).padStart(2, '0')}.${today.getFullYear()}`;
    reviewDate.textContent = `Дата: ${dateString}`;
  }

  if (!reviewForm) return;

  reviewForm.addEventListener('submit', (event) => {
    event.preventDefault();

    if (!currentUser) {
      showAlert('Будь ласка, увійдіть, щоб залишити відгук.');
      redirectTo('index.html');
      return;
    }

    const text = document.getElementById('review-text').value.trim();
    const rating = Number(document.getElementById('review-rating').value);

    if (!text) {
      showAlert('Напишіть, будь ласка, текст відгуку.');
      return;
    }

    const reviews = loadReviews();
    const today = new Date();
    const dateString = `${String(today.getDate()).padStart(2, '0')}.${String(today.getMonth() + 1).padStart(2, '0')}.${today.getFullYear()}`;

    reviews.unshift({
      name: currentUser.name,
      text,
      rating,
      date: dateString
    });

    saveReviews(reviews);
    renderReviews();
    reviewForm.reset();
    showAlert('Ваш відгук додано. Дякуємо!');
  });
}

function initProfilePage() {
  const profileSection = document.querySelector('.profile-screen');
  if (!profileSection) return;

  const currentUserEmail = getCurrentUserEmail();
  const user = currentUserEmail ? findUserByEmail(currentUserEmail) : null;
  if (!user) {
    redirectTo('index.html');
    return;
  }

  const nameElement = document.getElementById('profile-name');
  const phoneElement = document.getElementById('profile-phone');
  const emailElement = document.getElementById('profile-email');
  const passwordElement = document.getElementById('profile-password');

  if (nameElement) nameElement.textContent = user.name;
  if (phoneElement) phoneElement.textContent = user.phone;
  if (emailElement) emailElement.textContent = user.email;
  if (passwordElement) passwordElement.textContent = '*'.repeat(user.password.length);
}

function initLogoutLinks() {
  const logoutLinks = document.querySelectorAll('.logout-link');
  logoutLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      clearCurrentUser();
      redirectTo('index.html');
    });
  });
}

initLoginPage();
initRegisterPage();
initProtectedPage();
initGlobalUser();
initReviewsPage();
initProfilePage();
initLogoutLinks();
