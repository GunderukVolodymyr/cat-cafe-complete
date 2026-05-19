const mongoose = require('mongoose');
require('dotenv').config();

async function verifyData() {
  try {
    let mongoUri = 'mongodb://localhost:27017/cat-cafe';
    
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000
    });
    
    const db = mongoose.connection.db;
    const catsCollection = db.collection('cats');
    const cats = await catsCollection.find({}).toArray();
    
    console.log('CATS WITH IMAGE URLs:');
    console.log('==========================');
    console.log('');
    cats.forEach((cat, index) => {
      console.log('Cat ' + (index + 1) + ': ' + cat.name);
      console.log('Image: ' + (cat.image ? cat.image : 'UNDEFINED'));
      console.log('');
    });
    
    console.log('Total cats in database: ' + cats.length);
    console.log('');
    
    // Check specifically for Мурка
    const murka = cats.find(c => c.name === 'Мурка');
    if (murka) {
      console.log('МУРКА DETAILED INFO:');
      console.log('Name: ' + murka.name);
      console.log('Image URL: ' + (murka.image ? murka.image : 'UNDEFINED'));
    }
    
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

verifyData();
