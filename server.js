// =====================================================
// ОСНОВНЕ НАЛАШТУВАННЯ
// =====================================================

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();

// =====================================================
// НАЛАШТУВАННЯ MIDDLEWARE
// =====================================================

app.use(express.json());
app.use(cors());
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
// СХЕМИ БД
// =====================================================

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true, required: true },
  phone: String,
  password: { type: String, required: true },
  avatar: { type: String, default: '😺' },
  createdAt: { type: Date, default: Date.now }
});

const reviewSchema = new mongoose.Schema({
  userId: mongoose.Schema.Types.ObjectId,
  userName: String,
  text: String,
  rating: Number,
  date: { type: Date, default: Date.now }
});

const catSchema = new mongoose.Schema({
  name: String,
  breed: String,
  age: Number,
  description: String,
  color: String,
  image: String,
  createdAt: { type: Date, default: Date.now }
});

const eventSchema = new mongoose.Schema({
  title: String,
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
// ДОПОМІЖНА ФУНКЦІЯ ДЛЯ ПЕРЕВІРКИ ТОКЕНА
// =====================================================

const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Немає токена. Увійди в систему!' });
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Невалідний токен' });
  }
};

// =====================================================
// API МАРШРУТИ
// =====================================================

// 1️⃣ РЕЄСТРАЦІЯ КОРИСТУВАЧА
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: '❌ Заповніть всі поля' });
    }

    if (password.length < 6) {
      return res.status(400).json({ 
        error: '❌ Пароль мінімум 6 символів' 
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ 
        error: '❌ Email вже зареєстрований' 
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name,
      email,
      phone,
      password: hashedPassword
    });

    await user.save();

    res.json({ message: '✅ Реєстрація успішна! Тепер увійдіть.' });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2️⃣ ВХІД КОРИСТУВАЧА
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ 
        error: '❌ Користувача не знайдено' 
      });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ 
        error: '❌ Неправильний пароль' 
      });
    }

    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar
      }
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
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