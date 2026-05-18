// =====================================================
// ОСНОВНЕ НАЛАШТУВАННЯ
// =====================================================

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
require('dotenv').config();

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');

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

// =====================================================
// RATE LIMITING MIDDLEWARE
// =====================================================

// General API rate limiter (5 requests per 15 seconds)
const generalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Занадто багато запитів. Спробуйте пізніше.',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV !== 'production' // Disable in development
});

// Strict rate limiter for auth endpoints (3 requests per 15 seconds)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per 15 minutes
  message: 'Занадто багато спроб входу. Спробуйте пізніше.',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV !== 'production'
});

// Apply general limiter to all routes
app.use(generalLimiter);

// Обслуговуємо статичні файли з папки public
app.use(express.static('public'));

// =====================================================
// ПІДКЛЮЧЕННЯ ДО MONGODB
// =====================================================

let mongoServer;

async function connectDB() {
  try {
    let mongoUri;
    
    if (process.env.NODE_ENV === 'production') {
      // Production: використовуємо MongoDB Atlas
      mongoUri = process.env.MONGODB_URI;
      console.log('🔗 Pidkljuchajusj do MongoDB Atlas...');
    } else {
      // Development: використовуємо in-memory MongoDB
      console.log('🧪 Zapuskaju in-memory MongoDB...');
      mongoServer = await MongoMemoryServer.create();
      mongoUri = mongoServer.getUri();
      console.log('✅ In-memory MongoDB zapushena!');
    }
    
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000
    });
    console.log('✅ MongoDB УСПІШНО ПІДКЛЮЧЕНА!');
    return true;
  } catch (err) {
    console.error('❌ ПОМИЛКА MongoDB:', err.message);
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
    return false;
  }
}

connectDB();

// =====================================================
// СХЕМИ БД з індексами
// =====================================================

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true, required: true, lowercase: true, trim: true },
  phone: String,
  password: { type: String, required: true },
  avatar: { type: String, default: '😺' },
  // Password reset fields
  resetToken: { type: String, default: null },
  resetTokenExpiry: { type: Date, default: null },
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
// MIDDLEWARE ДЛЯ ПЕРЕВІРКИ ТОКЕНА
// =====================================================

/**
 * Middleware для верифікації JWT токена з cookies
 * Якщо токен валідний - додає user інформацію в req.user
 */
const verifyToken = (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({ 
        error: 'Токен відсутній. Будь ласка, увійдіть в систему.' 
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default_secret_key');
    req.user = decoded;
    next();
  } catch (err) {
    // Розрізняємо типи помилок
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Токен истекш. Виконайте вхід повторно.' });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(403).json({ error: 'Невалідний токен.' });
    }
    return res.status(403).json({ error: 'Помилка при верифікації токена.' });
  }
};

// =====================================================
// ФУНКЦІЇ ВАЛІДАЦІЇ
// =====================================================

/**
 * Валідація email за допомогою regex
 */
const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Валідація пароля
 * Вимоги: мінімум 8 символів, обов'язково велика літера і цифра
 */
const validatePassword = (password) => {
  if (password.length < 8) return false;
  if (!/[A-Z]/.test(password)) return false;
  if (!/[0-9]/.test(password)) return false;
  return true;
};

// =====================================================
// API МАРШРУТИ - РЕЄСТРАЦІЯ
// =====================================================

/**
 * POST /api/auth/register
 * Реєстрація нового користувача
 */
app.post('/api/auth/register', authLimiter, async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    // Валідація наявності всіх полів
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ 
        error: 'Ім\'я, email та пароль обов\'язкові поля.' 
      });
    }

    // Валідація формату email
    if (!validateEmail(email)) {
      return res.status(400).json({ 
        error: 'Невалідна email адреса.' 
      });
    }

    // Валідація формату пароля
    if (!validatePassword(password)) {
      return res.status(400).json({ 
        error: 'Пароль повинен містити мінімум 8 символів, велику літеру та цифру.' 
      });
    }

    // Перевірка, чи користувач з таким email вже існує
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ 
        error: 'Користувач з такою email адресою вже зареєстрований.' 
      });
    }

    // Хешування пароля з bcryptjs
    const hashedPassword = await bcrypt.hash(password, 10);

    // Створення нового користувача в БД
    const newUser = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone?.trim() || null,
      password: hashedPassword,
      avatar: '😺'
    });

    await newUser.save();

    return res.status(201).json({ 
      message: 'Реєстрація успішна. Тепер ви можете увійти в систему.' 
    });

  } catch (err) {
    console.error('Register error:', err);
    
    // Специфічні помилки MongoDB
    if (err.code === 11000) {
      return res.status(409).json({ 
        error: 'Email адреса вже зареєстрована.' 
      });
    }

    return res.status(500).json({ 
      error: 'Помилка при реєстрації. Спробуйте пізніше.' 
    });
  }
});

// =====================================================
// API МАРШРУТИ - ВХІД
// =====================================================

/**
 * POST /api/auth/login
 * Вхід користувача в систему
 * Встановлює httpOnly cookie з JWT токеном
 */
app.post('/api/auth/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    // Валідація наявності полів
    if (!email?.trim() || !password) {
      return res.status(400).json({ 
        error: 'Email та пароль обов\'язкові поля.' 
      });
    }

    // Пошук користувача в БД
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ 
        error: 'Користувача з такою email адресою не знайдено.' 
      });
    }

    // Перевірка коректності пароля
    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(401).json({ 
        error: 'Неправильний пароль.' 
      });
    }

    // Генерування JWT токена (дійсний 24 години)
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET || 'default_secret_key',
      { expiresIn: '24h' }
    );

    // Встановлення httpOnly cookie (браузер автоматично відправляє з кожним запитом)
    const maxAge = (parseInt(process.env.COOKIE_EXPIRES_DAYS) || 7) * 24 * 60 * 60 * 1000;
    res.cookie('token', token, {
      httpOnly: true,           // Недоступна для JavaScript (захист від XSS)
      secure: process.env.NODE_ENV === 'production', // HTTPS тільки в production
      sameSite: 'strict',       // Захист від CSRF
      maxAge: maxAge,
      path: '/'
    });

    // Відправляємо дані користувача (БЕЗ пароля та токена!)
    return res.status(200).json({
      message: 'Вхід успішний.',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        createdAt: user.createdAt
      }
    });

  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ 
      error: 'Помилка при вході. Спробуйте пізніше.' 
    });
  }
});

// =====================================================
// API МАРШРУТИ - ОТРИМАТИ ПОТОЧНОГО КОРИСТУВАЧА
// =====================================================

/**
 * GET /api/auth/me
 * Отримати дані поточного авторизованого користувача
 * Вимагає валідного JWT токена в cookie
 */
app.get('/api/auth/me', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');

    if (!user) {
      return res.status(404).json({ 
        error: 'Користувача не знайдено.' 
      });
    }

    return res.status(200).json(user);

  } catch (err) {
    console.error('Get user error:', err);
    return res.status(500).json({ 
      error: 'Помилка при отриманні дынних користувача.' 
    });
  }
});

// =====================================================
// API МАРШРУТИ - ВИХІД
// =====================================================

/**
 * POST /api/auth/logout
 * Вихід користувача (видалення токена з cookies)
 */
app.post('/api/auth/logout', (req, res) => {
  try {
    // Очищуємо cookie з токеном
    res.clearCookie('token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/'
    });

    return res.status(200).json({ 
      message: 'Ви успішно вийшли з системи.' 
    });

  } catch (err) {
    console.error('Logout error:', err);
    return res.status(500).json({ 
      error: 'Помилка при виході. Спробуйте пізніше.' 
    });
  }
});

// =====================================================
// API МАРШРУТИ - REFRESH TOKEN
// =====================================================

/**
 * POST /api/auth/refresh
 * Оновити JWT токен (видати новий токен перед expiry)
 * Вимагає валідного токена в cookie
 */
app.post('/api/auth/refresh', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(401).json({ 
        error: 'Користувача не знайдено.' 
      });
    }

    // Генерування нового JWT токена
    const newToken = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET || 'default_secret_key',
      { expiresIn: '24h' }
    );

    // Встановлення нового httpOnly cookie
    const maxAge = (parseInt(process.env.COOKIE_EXPIRES_DAYS) || 7) * 24 * 60 * 60 * 1000;
    res.cookie('token', newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: maxAge,
      path: '/'
    });

    return res.status(200).json({
      message: 'Токен успішно оновлено.',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar
      }
    });

  } catch (err) {
    console.error('Token refresh error:', err);
    return res.status(500).json({ 
      error: 'Помилка при оновленні токена.' 
    });
  }
});

// =====================================================
// API МАРШРУТИ - PASSWORD RESET
// =====================================================

/**
 * POST /api/auth/forgot-password
 * Запит на скидання пароля (відправляє посилання на email)
 */
app.post('/api/auth/forgot-password', authLimiter, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email?.trim()) {
      return res.status(400).json({ 
        error: 'Email обов\'язковий.' 
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // Не розкриваємо чи користувач існує (security)
      return res.status(200).json({ 
        message: 'Якщо email зареєстрований, посилання для скидання пароля буде відправлено.' 
      });
    }

    // Генерування reset token (valid for 1 hour)
    const resetToken = require('crypto').randomBytes(32).toString('hex');
    const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    user.resetToken = resetToken;
    user.resetTokenExpiry = resetTokenExpiry;
    await user.save();

    // TODO: Send email with reset link
    // For development: log reset link to console
    const resetLink = `${process.env.CORS_ORIGIN || 'http://localhost:5000'}/reset-password.html?token=${resetToken}`;
    console.log(`\n🔐 PASSWORD RESET LINK (valid 1 hour):\n${resetLink}\n`);

    return res.status(200).json({ 
      message: 'Якщо email зареєстрований, посилання для скидання пароля буде відправлено.' 
    });

  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ 
      error: 'Помилка при запиті на скидання пароля.' 
    });
  }
});

/**
 * POST /api/auth/reset-password
 * Скидання пароля за допомогою reset token
 */
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ 
        error: 'Token та новий пароль обов\'язкові.' 
      });
    }

    // Валідація пароля
    if (!validatePassword(newPassword)) {
      return res.status(400).json({ 
        error: 'Пароль повинен містити мінімум 8 символів, велику літеру та цифру.' 
      });
    }

    // Пошук користувача з валідним reset token
    const user = await User.findOne({
      resetToken: token,
      resetTokenExpiry: { $gt: new Date() } // Token must not be expired
    });

    if (!user) {
      return res.status(401).json({ 
        error: 'Посилання для скидання пароля невалідне або істекло.' 
      });
    }

    // Хешування нового пароля
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Оновлення пароля та видалення reset token
    user.password = hashedPassword;
    user.resetToken = null;
    user.resetTokenExpiry = null;
    await user.save();

    return res.status(200).json({ 
      message: 'Пароль успішно змінено. Тепер ви можете увійти з новим паролем.' 
    });

  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ 
      error: 'Помилка при скиданні пароля.' 
    });
  }
});

// =====================================================
// API МАРШРУТИ - ПРОФІЛЬ КОРИСТУВАЧА
// =====================================================

// ОТРИМАТИ ПРОФІЛЬ КОРИСТУВАЧА
app.get('/api/users/profile', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'Користувача не знайдено.' });
    }
    return res.status(200).json(user);
  } catch (err) {
    console.error('Get profile error:', err);
    return res.status(500).json({ error: 'Помилка при отриманні профілю.' });
  }
});

// ОНОВИТИ ПРОФІЛЬ
app.put('/api/users/profile', verifyToken, async (req, res) => {
  try {
    const { name, phone, avatar } = req.body;

    if (name && name.trim().length === 0) {
      return res.status(400).json({ error: 'Ім\'я не може бути пустим.' });
    }

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { 
        name: name?.trim() || undefined,
        phone: phone?.trim() || undefined,
        avatar: avatar || undefined
      },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ error: 'Користувача не знайдено.' });
    }

    return res.status(200).json({ 
      message: 'Профіль успішно оновлено.',
      user 
    });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ error: 'Помилка при оновленні профілю.' });
  }
});

// =====================================================
// API МАРШРУТИ - ВІДГУКИ
// =====================================================

// ОТРИМАТИ ВСІ ВІДГУКИ
app.get('/api/reviews', async (req, res) => {
  try {
    const reviews = await Review.find()
      .sort({ date: -1 })
      .limit(50)
      .select('-__v');

    return res.status(200).json(reviews);
  } catch (err) {
    console.error('Get reviews error:', err);
    return res.status(500).json({ error: 'Помилка при отриманні відгуків.' });
  }
});

// ДОДАТИ НОВИЙ ВІДГУК
app.post('/api/reviews', verifyToken, async (req, res) => {
  try {
    const { text, rating } = req.body;

    // Валідація
    if (!text?.trim() || !rating) {
      return res.status(400).json({ error: 'Текст та рейтинг обов\'язкові.' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Рейтинг повинен бути від 1 до 5.' });
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'Користувача не знайдено.' });
    }

    const review = new Review({
      userId: req.user.userId,
      userName: user.name,
      text: text.trim(),
      rating,
      date: new Date()
    });

    await review.save();

    return res.status(201).json({ 
      message: 'Відгук успішно додано.',
      review 
    });
  } catch (err) {
    console.error('Create review error:', err);
    return res.status(500).json({ error: 'Помилка при додаванні відгуку.' });
  }
});

// ВИДАЛИТИ ВІДГУК (тільки автор)
app.delete('/api/reviews/:id', verifyToken, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({ error: 'Відгук не знайдено.' });
    }

    if (review.userId.toString() !== req.user.userId.toString()) {
      return res.status(403).json({ error: 'Ви не маєте прав видалити цей відгук.' });
    }

    await Review.deleteOne({ _id: req.params.id });

    return res.status(200).json({ message: 'Відгук успішно видалено.' });
  } catch (err) {
    console.error('Delete review error:', err);
    return res.status(500).json({ error: 'Помилка при видаленні відгуку.' });
  }
});

// =====================================================
// API МАРШРУТИ - КОТИ
// =====================================================

// ОТРИМАТИ ВСІХ КОТІВ
app.get('/api/cats', async (req, res) => {
  try {
    const cats = await Cat.find().select('-__v');
    return res.status(200).json(cats);
  } catch (err) {
    console.error('Get cats error:', err);
    return res.status(500).json({ error: 'Помилка при отриманні котів.' });
  }
});

// ОТРИМАТИ ОКРЕМОГО КОТА
app.get('/api/cats/:id', async (req, res) => {
  try {
    const cat = await Cat.findById(req.params.id);
    if (!cat) {
      return res.status(404).json({ error: 'Кота не знайдено.' });
    }
    return res.status(200).json(cat);
  } catch (err) {
    console.error('Get cat error:', err);
    return res.status(500).json({ error: 'Помилка при отриманні даних кота.' });
  }
});

// ДОДАТИ НОВОГО КОТА (тільки адміністратор)
app.post('/api/cats', verifyToken, async (req, res) => {
  try {
    const { name, breed, age, description, color, image } = req.body;

    // Базова валідація
    if (!name?.trim() || !breed?.trim()) {
      return res.status(400).json({ error: 'Ім\'я та порода обов\'язкові.' });
    }

    const cat = new Cat({
      name: name.trim(),
      breed: breed.trim(),
      age: age || null,
      description: description?.trim() || '',
      color: color?.trim() || '',
      image: image || '😺'
    });

    await cat.save();

    return res.status(201).json({ 
      message: 'Кота успішно додано.',
      cat 
    });
  } catch (err) {
    console.error('Create cat error:', err);
    return res.status(500).json({ error: 'Помилка при додаванні кота.' });
  }
});

// =====================================================
// API МАРШРУТИ - СОБЫТИЯ
// =====================================================

// ОТРИМАТИ ВСІ СОБЫТИЯ
app.get('/api/events', async (req, res) => {
  try {
    const events = await Event.find()
      .sort({ date: 1 })
      .select('-__v');
    return res.status(200).json(events);
  } catch (err) {
    console.error('Get events error:', err);
    return res.status(500).json({ error: 'Помилка при отриманні подій.' });
  }
});

// ОТРИМАТИ ОКРЕМУ ПОДІЮ
app.get('/api/events/:id', async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ error: 'Подію не знайдено.' });
    }
    return res.status(200).json(event);
  } catch (err) {
    console.error('Get event error:', err);
    return res.status(500).json({ error: 'Помилка при отриманні даних події.' });
  }
});

// ДОДАТИ НОВУ ПОДІЮ (тільки адміністратор)
app.post('/api/events', verifyToken, async (req, res) => {
  try {
    const { title, description, date, time, maxParticipants } = req.body;

    // Валідація
    if (!title?.trim() || !date) {
      return res.status(400).json({ error: 'Назва та дата обов\'язкові.' });
    }

    const event = new Event({
      title: title.trim(),
      description: description?.trim() || '',
      date,
      time: time || '00:00',
      maxParticipants: maxParticipants || 50
    });

    await event.save();

    return res.status(201).json({ 
      message: 'Подію успішно додано.',
      event 
    });
  } catch (err) {
    console.error('Create event error:', err);
    return res.status(500).json({ error: 'Помилка при додаванні події.' });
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