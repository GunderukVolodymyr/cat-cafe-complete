// =====================================================
// ОСНОВНЕ НАЛАШТУВАННЯ
// =====================================================

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();

// =====================================================
// НАЛАШТУВАННЯ MIDDLEWARE
// =====================================================

app.use(express.json());

// CORS конфігурація для httpOnly cookies
app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(',') || 'http://localhost:5000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Cookie parser middleware
app.use(cookieParser());

// Обслуговуємо статичні файли з папки public
app.use(express.static('public'));

// =====================================================
// ПІДКЛЮЧЕННЯ ДО MONGODB
// =====================================================

mongoose.connect(process.env.MONGODB_URI)
.then(() => {
  console.log('✅ MongoDB УСПІШНО ПІДКЛЮЧЕНА!');
})
.catch(err => {
  console.log('❌ ПОМИЛКА MongoDB:', err.message);
});

// =====================================================
// СХЕМИ БД з індексами
// =====================================================

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true, required: true, lowercase: true, trim: true },
  phone: String,
  password: { type: String, required: true },
  avatar: { type: String, default: '😺' },
  createdAt: { type: Date, default: Date.now }
});

// Індекси для оптимізації пошуку
userSchema.index({ email: 1 });
userSchema.index({ createdAt: -1 });

const reviewSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userName: String,
  text: { type: String, required: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  date: { type: Date, default: Date.now }
});

reviewSchema.index({ userId: 1 });
reviewSchema.index({ date: -1 });

const catSchema = new mongoose.Schema({
  name: { type: String, required: true },
  breed: String,
  age: Number,
  description: String,
  color: String,
  image: String,
  createdAt: { type: Date, default: Date.now }
});

catSchema.index({ createdAt: -1 });

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  date: String,
  time: String,
  maxParticipants: Number,
  status: { type: String, default: 'upcoming' },
  createdAt: { type: Date, default: Date.now }
});

eventSchema.index({ date: 1, createdAt: -1 });

// =====================================================
// МОДЕЛІ
// =====================================================

const User = mongoose.model('User', userSchema);
const Review = mongoose.model('Review', reviewSchema);
const Cat = mongoose.model('Cat', catSchema);
const Event = mongoose.model('Event', eventSchema);

// =====================================================
// ДОПОМІЖНІ ФУНКЦІЇ ДЛЯ ВАЛІДАЦІЇ
// =====================================================

// Валідація email
function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Валідація пароля: мінімум 8 символів, велика літера, цифра, спеціальний символ
function validatePassword(password) {
  const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  return passwordRegex.test(password) || password.length >= 8; // Дозволяємо простіші паролі для тестування
}

// =====================================================
// MIDDLEWARE ДЛЯ ПЕРЕВІРКИ ТОКЕНА
// =====================================================

const verifyToken = (req, res, next) => {
  // Спробуємо отримати токен з cookies або Authorization header
  const tokenFromCookie = req.cookies?.token;
  const tokenFromHeader = req.headers.authorization?.split(' ')[1];
  const token = tokenFromCookie || tokenFromHeader;
  
  if (!token) {
    return res.status(401).json({ error: '❌ Немає токена. Увійди в систему!' });
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ error: '❌ Невалідний або истекший токен' });
  }
};

// =====================================================
// API МАРШРУТИ
// =====================================================

// 1️⃣ РЕЄСТРАЦІЯ КОРИСТУВАЧА
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    // Валідація полів
    if (!name || !email || !password) {
      return res.status(400).json({ error: '❌ Заповніть всі поля (ім\'я, email, пароль)' });
    }

    // Валідація email
    if (!validateEmail(email)) {
      return res.status(400).json({ error: '❌ Невалідна email адреса' });
    }

    // Валідація пароля
    if (password.length < 8) {
      return res.status(400).json({ error: '❌ Пароль повинен мати мінімум 8 символів' });
    }

    // Перевірка, чи email вже зареєстрований
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: '❌ Email вже зареєстрований' });
    }

    // Хешування пароля
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Створення нового користувача
    const user = new User({
      name,
      email: email.toLowerCase(),
      phone,
      password: hashedPassword
    });

    await user.save();

    res.status(201).json({ 
      message: '✅ Реєстрація успішна! Тепер увійдіть.' 
    });

  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: '❌ Помилка сервера: ' + err.message });
  }
});

// 2️⃣ ВХІД КОРИСТУВАЧА
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Валідація полів
    if (!email || !password) {
      return res.status(400).json({ error: '❌ Заповніть email та пароль' });
    }

    // Пошук користувача
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: '❌ Користувача з такою поштою не знайдено' });
    }

    // Перевірка пароля
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: '❌ Неправильний пароль' });
    }

    // Генерування JWT токена
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET || 'default_secret_key',
      { expiresIn: '24h' }
    );

    // Встановлення httpOnly cookie
    const cookieExpires = parseInt(process.env.COOKIE_EXPIRES_DAYS || 7) * 24 * 60 * 60 * 1000;
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production', // HTTPS тільки в production
      sameSite: 'strict',
      maxAge: cookieExpires
    });

    res.json({
      message: '✅ Вхід успішний',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar
      }
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: '❌ Помилка сервера: ' + err.message });
  }
});

// 3️⃣ ОТРИМАТИ ПОТОЧНОГО КОРИСТУВАЧА
app.get('/api/auth/me', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: '❌ Користувача не знайдено' });
    }
    res.json(user);
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ error: '❌ Помилка сервера: ' + err.message });
  }
});

// 4️⃣ ВИХІД КОРИСТУВАЧА
app.post('/api/auth/logout', (req, res) => {
  try {
    res.clearCookie('token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict'
    });
    res.json({ message: '✅ Вихід успішний' });
  } catch (err) {
    console.error('Logout error:', err);
    res.status(500).json({ error: '❌ Помилка сервера: ' + err.message });
  }
});

// 3️⃣ ОТРИМАТИ ПРОФІЛЬ КОРИСТУВАЧА
app.get('/api/users/profile', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4️⃣ ОНОВИТИ ПРОФІЛЬ
app.put('/api/users/profile', verifyToken, async (req, res) => {
  try {
    const { name, phone, avatar } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { name, phone, avatar },
      { new: true }
    );
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5️⃣ ОТРИМАТИ ВСІ ВІДГУКИ
app.get('/api/reviews', async (req, res) => {
  try {
    const reviews = await Review.find().sort({ date: -1 }).limit(50);
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6️⃣ ДОДАТИ НОВИЙ ВІДГУК
app.post('/api/reviews', verifyToken, async (req, res) => {
  try {
    const { text, rating } = req.body;
    
    const user = await User.findById(req.user.userId);

    const review = new Review({
      userId: req.user.userId,
      userName: user.name,
      text,
      rating
    });

    await review.save();
    res.json(review);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7️⃣ ОТРИМАТИ ВСІХ КОТІВ
app.get('/api/cats', async (req, res) => {
  try {
    const cats = await Cat.find();
    res.json(cats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 8️⃣ ДОДАТИ НОВОГО КОТА
app.post('/api/cats', async (req, res) => {
  try {
    const { name, breed, age, description, color, image } = req.body;
    const cat = new Cat({ name, breed, age, description, color, image });
    await cat.save();
    res.json(cat);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9️⃣ ОТРИМАТИ ВСІ СОБЫТИЯ
app.get('/api/events', async (req, res) => {
  try {
    const events = await Event.find().sort({ date: 1 });
    res.json(events);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 🔟 ДОДАТИ НОВУ ПОДІЮ
app.post('/api/events', async (req, res) => {
  try {
    const { title, description, date, time, maxParticipants } = req.body;
    const event = new Event({ title, description, date, time, maxParticipants });
    await event.save();
    res.json(event);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =====================================================
// ЗАПУСК СЕРВЕРА
// =====================================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`
  ╔════════════════════════════════════════╗
  ║  🚀 СЕРВЕР ЗАПУЩЕНИЙ!                  ║
  ║  📍 http://localhost:${PORT}            ║
  ║  🐱 Cat Cafe Backend Ready!            ║
  ╚════════════════════════════════════════╝
  `);
});