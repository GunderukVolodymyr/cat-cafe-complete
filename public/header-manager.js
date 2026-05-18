/**
 * Update ALL page headers dynamically
 * Run this once when page loads to sync auth status across all pages
 */

function createHeaderHTML(isLoggedIn = false, userName = 'гостю') {
  if (isLoggedIn) {
    return `
      <header class="topbar topbar--small">
        <nav class="topbar__nav">
          <a class="topbar__link" href="index.html">Головна</a>
          <a class="topbar__link" href="about.html">Про нас</a>
          <a class="topbar__link" href="events.html">Події</a>
          <a class="topbar__link" href="reviews.html">Відгуки</a>
          <a class="topbar__link" href="cats.html">Котики</a>
          <a class="topbar__link" href="menu.html">Меню</a>
          <a class="topbar__link" href="drinks.html">Напої</a>
        </nav>
        <div class="topbar__profile">
          <span id="user-info">
            <a id="user-link" class="topbar__profile-link" href="profile.html">${userName}</a>
            <a id="logout-link" class="topbar__link" href="#">Вийти</a>
          </span>
        </div>
      </header>
    `;
  } else {
    return `
      <header class="topbar topbar--small">
        <nav class="topbar__nav">
          <a class="topbar__link" href="index.html">Головна</a>
          <a class="topbar__link" href="about.html">Про нас</a>
          <a class="topbar__link" href="events.html">События</a>
          <a class="topbar__link" href="reviews.html">Відгуки</a>
          <a class="topbar__link" href="cats.html">Котики</a>
          <a class="topbar__link" href="menu.html">Меню</a>
          <a class="topbar__link" href="drinks.html">Напої</a>
        </nav>
        <div class="topbar__profile">
          <a id="auth-trigger-btn" class="topbar__link topbar__link--primary" href="login.html">Вхід</a>
        </div>
      </header>
    `;
  }
}

// Add this to script.js updateHeader function to dynamically replace header
function replacePageHeader(user) {
  const existingHeader = document.querySelector('.screen > header, main + header, header.topbar');
  if (!existingHeader) return; // No header to replace

  const newHeaderHTML = createHeaderHTML(!!user, user?.name || user?.email || 'гостю');
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = newHeaderHTML;
  const newHeader = tempDiv.querySelector('header');

  existingHeader.replaceWith(newHeader);

  // Re-attach logout listener to new header
  if (user) {
    const logoutLink = document.getElementById('logout-link');
    if (logoutLink) {
      logoutLink.addEventListener('click', (e) => {
        e.preventDefault();
        logoutUser();
      });
    }
  }
}
