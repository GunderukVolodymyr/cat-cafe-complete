const mongoose = require('mongoose');
require('dotenv').config();

async function verifyAllCats() {
  try {
    let mongoUri = 'mongodb://localhost:27017/cat-cafe';
    
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000
    });
    
    const db = mongoose.connection.db;
    const catsCollection = db.collection('cats');
    const cats = await catsCollection.find({}).toArray();
    
    console.log('====================================');
    console.log('ALL 6 CATS WITH IMAGE URLS');
    console.log('====================================');
    console.log('');
    
    cats.forEach((cat, index) => {
      console.log('Cat ' + (index + 1) + ': ' + cat.name);
      console.log('Image URL: ' + (cat.image ? cat.image : 'UNDEFINED'));
      console.log('---');
    });
    
    console.log('');
    console.log('Total cats in database: ' + cats.length);
    console.log('');
    
    // Check for Барсик
    const barsyk = cats.find(c => c.name === 'Барсик');
    if (barsyk) {
      console.log('====================================');
      console.log('БАРСИК DETAILED INFO:');
      console.log('====================================');
      console.log('Name: ' + barsyk.name);
      console.log('Image URL: ' + (barsyk.image ? barsyk.image : 'UNDEFINED'));
      console.log('');
    }
    
    // Check for Снігурочка
    const snihurotchka = cats.find(c => c.name === 'Снігурочка');
    if (snihurotchka) {
      console.log('====================================');
      console.log('СНІГУРОЧКА DETAILED INFO:');
      console.log('====================================');
      console.log('Name: ' + snihurotchka.name);
      console.log('Image URL: ' + (snihurotchka.image ? snihurotchka.image : 'UNDEFINED'));
      console.log('');
    }
    
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

verifyAllCats();
