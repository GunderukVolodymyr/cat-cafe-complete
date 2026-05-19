// Add more test data to the database
const http = require('http');

let cookies = '';

function makeRequest(method, path, data = null, sendCookies = false) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (sendCookies && cookies) {
      options.headers['Cookie'] = cookies;
    }

    const req = http.request(options, (res) => {
      if (res.headers['set-cookie']) {
        const setCookie = res.headers['set-cookie'][0].split(';')[0];
        cookies = setCookie;
      }

      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        resolve({ status: res.statusCode, body: body });
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function addMoreData() {
  console.log('📊 Adding more test data...\n');

  // Register a new user for reviews
  const newEmail = `test${Date.now()}@example.com`;
  await makeRequest('POST', '/api/auth/register', {
    name: 'Тестовий користувач',
    email: newEmail,
    phone: '+380987654321',
    password: 'TestPass123'
  });
  console.log('✅ User registered:', newEmail);
  
  // Login with new user
  await makeRequest('POST', '/api/auth/login', {
    email: newEmail,
    password: 'TestPass123'
  });
  console.log('✅ User logged in');

  // Add 5 more cats
  const catsData = [
    { name: 'Барсик', breed: 'Мейнкун', age: 2, description: 'Великий та м\'яконогий', color: 'Сірий' },
    { name: 'Вася', breed: 'Ангорська кішка', age: 1, description: 'Гарний білий кіт', color: 'Білий' },
    { name: 'Снігуля', breed: 'Сфінкс', age: 3, description: 'Гола кішка без шерсті', color: 'Коричневий' },
    { name: 'Рижик', breed: 'Рись', age: 4, description: 'Оранжева кішечка', color: 'Оранжевий' },
    { name: 'Чорний', breed: 'Бомбей', age: 2, description: 'Чорний красень', color: 'Чорний' }
  ];

  for (const cat of catsData) {
    await makeRequest('POST', '/api/cats', cat, true);
  }
  console.log('✅ Added 5 more cats');

  // Add 5 more events
  const eventsData = [
    { title: 'Кіт-концерт', description: 'Музичний вечір з котами', date: '2026-06-20', time: '19:00', maxParticipants: 30 },
    { title: 'Котячий фітнес', description: 'Гімнастика з котами', date: '2026-06-25', time: '10:00', maxParticipants: 20 },
    { title: 'Мега вечірка', description: 'Святкування дня народження кафе', date: '2026-07-01', time: '18:00', maxParticipants: 100 },
    { title: 'Лекція ветеринара', description: 'Як доглядати котів', date: '2026-07-10', time: '15:00', maxParticipants: 50 },
    { title: 'Котячий танець', description: 'Навчання танцю з котами', date: '2026-07-15', time: '17:00', maxParticipants: 25 }
  ];

  for (const event of eventsData) {
    await makeRequest('POST', '/api/events', event, true);
  }
  console.log('✅ Added 5 more events');

  // Add 5 more reviews
  const reviewsData = [
    { text: 'Просто неймовірне місце! Котики дуже дружелюбні', rating: 5 },
    { text: 'Гарна атмосфера, гарна кава', rating: 4 },
    { text: 'Мене тут обожнюють! Приходжу кожного дня', rating: 5 },
    { text: 'Непогано, але дорожувато', rating: 3 },
    { text: 'Найкраще місце в місті для котолюбів!', rating: 5 }
  ];

  for (const review of reviewsData) {
    await makeRequest('POST', '/api/reviews', review, true);
  }
  console.log('✅ Added 5 more reviews');

  console.log('\n✅ All data added successfully!');
  process.exit(0);
}

addMoreData().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
