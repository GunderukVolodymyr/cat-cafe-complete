// Test API endpoints
const http = require('http');

let cookies = ''; // Store cookies for authenticated requests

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
      // Collect Set-Cookie headers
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

async function test() {
  console.log('🧪 Testing API Endpoints...\n');

  // 1. Register user
  console.log('1️⃣ Registering user...');
  const regRes = await makeRequest('POST', '/api/auth/register', {
    name: 'Admin User',
    email: 'admin@test.com',
    phone: '+380501234567',
    password: 'Admin123456'
  });
  console.log(`Status: ${regRes.status}`);
  console.log(`Response: ${regRes.body}\n`);

  // 2. Login user
  console.log('2️⃣ Logging in user...');
  const loginRes = await makeRequest('POST', '/api/auth/login', {
    email: 'admin@test.com',
    password: 'Admin123456'
  });
  console.log(`Status: ${loginRes.status}`);
  console.log(`Response: ${loginRes.body}`);
  console.log(`✅ Cookies captured: ${cookies.substring(0, 20)}...\n`);
  
  // 3. Add a cat (WITH AUTH)
  console.log('3️⃣ Adding a cat...');
  const catRes = await makeRequest('POST', '/api/cats', {
    name: 'Мурчик',
    breed: 'Британський кіт',
    age: 3,
    description: 'Веселий та грайливий кіт',
    color: 'Білий',
    image: '😺'
  }, true);
  console.log(`Status: ${catRes.status}`);
  console.log(`Response: ${catRes.body}\n`);

  // 4. Get all cats
  console.log('4️⃣ Getting all cats...');
  const catsRes = await makeRequest('GET', '/api/cats');
  console.log(`Status: ${catsRes.status}`);
  const cats = JSON.parse(catsRes.body);
  console.log(`Found ${cats.length} cats`);
  if (cats.length > 0) console.log(`First cat: ${cats[0].name} (${cats[0].breed})\n`);

  // 5. Add another cat
  console.log('5️⃣ Adding another cat...');
  const cat2Res = await makeRequest('POST', '/api/cats', {
    name: 'Матроска',
    breed: 'Персидська кішка',
    age: 2,
    description: 'Спокійна та лагідна',
    color: 'Сіра',
    image: '😸'
  }, true);
  console.log(`Status: ${cat2Res.status}`);
  console.log(`Response: ${cat2Res.body}\n`);

  // 6. Get all cats again
  console.log('6️⃣ Getting all cats (updated)...');
  const catsRes2 = await makeRequest('GET', '/api/cats');
  const cats2 = JSON.parse(catsRes2.body);
  console.log(`Found ${cats2.length} cats (was ${cats.length})\n`);

  // 7. Add an event
  console.log('7️⃣ Adding an event...');
  const eventRes = await makeRequest('POST', '/api/events', {
    title: 'День котиків',
    description: 'Святкування дня котиків в нашому кафе',
    date: '2026-06-15',
    time: '14:00',
    maxParticipants: 50
  }, true);
  console.log(`Status: ${eventRes.status}`);
  console.log(`Response: ${eventRes.body}\n`);

  // 8. Get all events
  console.log('8️⃣ Getting all events...');
  const eventsRes = await makeRequest('GET', '/api/events');
  const events = JSON.parse(eventsRes.body);
  console.log(`Found ${events.length} events\n`);

  // 9. Add a review
  console.log('9️⃣ Adding a review...');
  const reviewRes = await makeRequest('POST', '/api/reviews', {
    text: 'Чудове місце для котяток! Дуже рекомендую!',
    rating: 5
  }, true);
  console.log(`Status: ${reviewRes.status}`);
  console.log(`Response: ${reviewRes.body}\n`);

  // 10. Get all reviews
  console.log('🔟 Getting all reviews...');
  const reviewsRes = await makeRequest('GET', '/api/reviews');
  const reviews = JSON.parse(reviewsRes.body);
  console.log(`Found ${reviews.length} reviews\n`);

  // 11. Get user profile
  console.log('1️⃣1️⃣ Getting user profile...');
  const profileRes = await makeRequest('GET', '/api/users/profile', null, true);
  console.log(`Status: ${profileRes.status}`);
  console.log(`Response: ${profileRes.body}\n`);

  console.log('✅ All tests completed!');
  console.log('📊 Summary:');
  console.log(`   ✅ Users created: 1`);
  console.log(`   ✅ Cats added: ${cats2.length}`);
  console.log(`   ✅ Events added: ${events.length}`);
  console.log(`   ✅ Reviews added: ${reviews.length}`);
}

test().catch(console.error);
