const mongoose = require('mongoose');
require('dotenv').config();

async function verifyImageUrls() {
  try {
    let mongoUri = 'mongodb://localhost:27017/cat-cafe';
    
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000
    });
    
    const db = mongoose.connection.db;
    const catsCollection = db.collection('cats');
    const cats = await catsCollection.find({}).toArray();
    
    console.log('====================================');
    console.log('VERIFICATION: ALL CATS WITH IMAGE URLS');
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
      console.log('✅ БАРСИК FOUND:');
      console.log('====================================');
      console.log('Name: ' + barsyk.name);
      console.log('Image URL: ' + (barsyk.image ? barsyk.image : 'UNDEFINED'));
      console.log('');
    } else {
      console.log('❌ БАРСИК NOT FOUND');
    }
    
    // Check for Снігурочка
    const snigurotchka = cats.find(c => c.name === 'Снігурочка');
    if (snigurotchka) {
      console.log('====================================');
      console.log('✅ СНІГУРОЧКА FOUND:');
      console.log('====================================');
      console.log('Name: ' + snigurotchka.name);
      console.log('Image URL: ' + (snigurotchka.image ? snigurotchka.image : 'UNDEFINED'));
      console.log('');
    } else {
      console.log('❌ СНІГУРОЧКА NOT FOUND');
    }
    
    // Verify both have image URLs
    if (barsyk && barsyk.image && snigurotchka && snigurotchka.image) {
      console.log('✅ SUCCESS: Both cats have image URLs saved!');
    } else {
      console.log('❌ INCOMPLETE: One or both cats missing image URLs');
    }
    
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

verifyImageUrls();
