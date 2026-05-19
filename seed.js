const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// =====================================================
// ПІДКЛЮЧЕННЯ ДО MONGODB
// =====================================================

async function connectDB() {
  try {
    let mongoUri;
    
    if (process.env.NODE_ENV === 'production') {
      mongoUri = process.env.MONGODB_URI;
    } else {
      mongoUri = 'mongodb://localhost:27017/cat-cafe';
    }
    
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000
    });
    console.log('✅ Підключено до MongoDB');
    return true;
  } catch (err) {
    console.error('❌ Помилка підключення:', err.message);
    return false;
  }
}

// =====================================================
// СХЕМИ
// =====================================================

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true, required: true, lowercase: true, trim: true },
  phone: String,
  password: { type: String, required: true },
  avatar: { type: String, default: '😺' },
  resetToken: { type: String, default: null },
  resetTokenExpiry: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now }
});

const reviewSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userName: String,
  text: { type: String, required: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  date: { type: Date, default: Date.now }
});

const catSchema = new mongoose.Schema({
  name: { type: String, required: true },
  breed: String,
  age: Number,
  description: String,
  color: String,
  image: String,
  createdAt: { type: Date, default: Date.now }
});

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  date: String,
  time: String,
  maxParticipants: Number,
  status: { type: String, default: 'upcoming' },
  createdAt: { type: Date, default: Date.now }
});

// =====================================================
// МОДЕЛІ
// =====================================================

const User = mongoose.model('User', userSchema);
const Review = mongoose.model('Review', reviewSchema);
const Cat = mongoose.model('Cat', catSchema);
const Event = mongoose.model('Event', eventSchema);

// =====================================================
// ДАНІ ДЛЯ SEED
// =====================================================

const seedUsers = [
  {
    name: 'Алекс Петров',
    email: 'alex@example.com',
    phone: '+380501234567',
    password: 'Password123',
    avatar: '😺'
  },
  {
    name: 'Марія Іванівна',
    email: 'maria@example.com',
    phone: '+380502345678',
    password: 'SecurePass456',
    avatar: '😻'
  },
  {
    name: 'Іван Коваленко',
    email: 'ivan@example.com',
    phone: '+380503456789',
    password: 'MyPassword789',
    avatar: '😸'
  },
  {
    name: 'Олена Кравченко',
    email: 'elena@example.com',
    phone: '+380504567890',
    password: 'Elena2026Pass',
    avatar: '😽'
  }
];

const seedCats = [
  {
    name: 'Мурка',
    breed: 'Британець',
    age: 3,
    description: 'Ласкава та спокійна кішка, дуже люблять ласки та гру з іграшками.',
    color: 'Сірий',
    image: 'https://images.unsplash.com/photo-1574158622682-e40e69881006?w=500&h=500&fit=crop'
  },
  {
    name: 'Барсик',
    breed: 'Персидська кішка',
    age: 5,
    description: 'Вальяний кіт з довгою шубкою, королює на дивані весь день.',
    color: 'Оранжевий',
    image: 'https://patrioty.org.ua/images/2023/05/19094217__17582_large.jpg'
  },
  {
    name: 'Муся',
    breed: 'Бенгальська кішка',
    age: 2,
    description: 'Енергійна та активна, обожнює стрибати та грати в мячик.',
    color: 'Мармуровий',
    image: 'https://images.unsplash.com/photo-1519052537078-e6302a4968d4?w=500&h=500&fit=crop'
  },
  {
    name: 'Рижик',
    breed: 'Мейн-кун',
    age: 4,
    description: 'Великий та дружелюбний гігант з довгою шубкою. Люблять ласки.',
    color: 'Рудий',
    image: 'https://images.unsplash.com/photo-1574144611937-0df059b5ef3e?w=500&h=500&fit=crop'
  },
  {
    name: 'Снігурочка',
    breed: 'Сиамська кішка',
    age: 3,
    description: 'Розумна кішка з голубим очима, дуже розмовляє та спілкується.',
    color: 'Кремовий',
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTI0GH9NxaVe4RVmhhsY11WWhcsYA8go1hwyA&s'
  },
  {
    name: 'Тушка',
    breed: 'Турецька ангора',
    age: 2,
    description: 'Нежна та ласкава кішечка, обожнює сидіти на руках.',
    color: 'Білий',
    image: 'https://images.unsplash.com/photo-1595433707802-6b2626ef1c91?w=500&h=500&fit=crop'
  }
];

const seedEvents = [
  {
    title: 'Кішачий чай',
    description: 'Приємна зустріч з котами на чаю. Вільне спілкування та гра з домашніми улюбленцями. Включено гарячі напої та закуски.',
    date: '2026-05-25',
    time: '14:00',
    maxParticipants: 20,
    status: 'upcoming'
  },
  {
    title: 'Фотосесія з котами',
    description: 'Професійна фотосесія з нашими чудовими котами. Памʼять на все життя! Фотографії будуть надані.',
    date: '2026-05-30',
    time: '15:00',
    maxParticipants: 15,
    status: 'upcoming'
  },
  {
    title: 'Майстер-клас: Догляд за котами',
    description: 'Дізнаєтесь як правильно доглядати за котами, поради по харчуванню, здоров\'ю та навчанню.',
    date: '2026-06-01',
    time: '11:00',
    maxParticipants: 25,
    status: 'upcoming'
  },
  {
    title: 'Вечір гри та розваг',
    description: 'Вечір со забавами, іграми та розвагами разом з нашими котами. Включено легкі закуски та напої.',
    date: '2026-06-05',
    time: '18:00',
    maxParticipants: 30,
    status: 'upcoming'
  },
  {
    title: 'Котячий лаунж',
    description: 'Релакс-вечір зі спокійною музикою, чаєм та котами. Ідеально для відпочинку від буденних турбот.',
    date: '2026-06-10',
    time: '19:00',
    maxParticipants: 18,
    status: 'upcoming'
  }
];

// =====================================================
// ФУНКЦІЯ SEED
// =====================================================

async function seedDatabase() {
  try {
    console.log('\n🌱 Розпочинаємо заповнення БД...\n');

    // Очищуємо старі дані
    await User.deleteMany({});
    await Review.deleteMany({});
    await Cat.deleteMany({});
    await Event.deleteMany({});
    console.log('🗑️  Видалені всі старі дані');

    // Додаємо користувачів
    const usersWithHashedPasswords = await Promise.all(
      seedUsers.map(async (user) => ({
        ...user,
        password: await bcrypt.hash(user.password, 10)
      }))
    );

    const createdUsers = await User.insertMany(usersWithHashedPasswords);
    console.log(`✅ Додано ${createdUsers.length} користувачів`);

    // Додаємо котів
    const createdCats = await Cat.insertMany(seedCats);
    console.log(`✅ Додано ${createdCats.length} котів`);

    // Додаємо подій
    const createdEvents = await Event.insertMany(seedEvents);
    console.log(`✅ Додано ${createdEvents.length} подій`);

    // Додаємо відгуки
    const reviews = [
      {
        userId: createdUsers[0]._id,
        userName: createdUsers[0].name,
        text: 'Чудовий кіт-кафе! Котики дуже ласкаві та дружелюбні. Буду приходити ще!',
        rating: 5,
        date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
      },
      {
        userId: createdUsers[1]._id,
        userName: createdUsers[1].name,
        text: 'Приємне місце для відпочинку. Атмосфера дуже затишна. Рекомендую друзям!',
        rating: 5,
        date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
      },
      {
        userId: createdUsers[2]._id,
        userName: createdUsers[2].name,
        text: 'Дуже сподобалося. Котики такі милі! Персонал привітний та допоміжний.',
        rating: 4,
        date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
      },
      {
        userId: createdUsers[3]._id,
        userName: createdUsers[3].name,
        text: 'Відповідає всім очікуванням. Чистота, затишок, приємні котики. 10/10!',
        rating: 5,
        date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
      },
      {
        userId: createdUsers[0]._id,
        userName: createdUsers[0].name,
        text: 'Брав участь у фотосесії - супер! Фото вийшли класні з красивими котами.',
        rating: 5,
        date: new Date()
      }
    ];

    const createdReviews = await Review.insertMany(reviews);
    console.log(`✅ Додано ${createdReviews.length} відгуків`);

    console.log('\n✨ БД успішно заповнена!\n');

    // Виводимо дані для входу
    console.log('📝 ДАНІ ДЛЯ ТЕСТУВАННЯ (Login Credentials):');
    console.log('═'.repeat(50));
    seedUsers.forEach((user, index) => {
      console.log(`\n👤 Користувач ${index + 1}:`);
      console.log(`   Email:    ${user.email}`);
      console.log(`   Пароль:   ${user.password}`);
      console.log(`   Ім\'я:     ${user.name}`);
    });
    console.log('\n' + '═'.repeat(50));
    console.log('\n📊 СТАТИСТИКА БД:');
    console.log(`   👥 Користувачів: ${createdUsers.length}`);
    console.log(`   🐱 Котів: ${createdCats.length}`);
    console.log(`   📅 Подій: ${createdEvents.length}`);
    console.log(`   ⭐ Відгуків: ${createdReviews.length}\n`);

  } catch (err) {
    console.error('❌ Помилка при заповненні БД:', err);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Підключення до MongoDB закрито');
    process.exit(0);
  }
}

// =====================================================
// ЗАПУСК
// =====================================================

connectDB().then(async (connected) => {
  if (connected) {
    await seedDatabase();
  } else {
    console.error('❌ Не вдалось підключитись до БД');
    process.exit(1);
  }
});
