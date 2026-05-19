// Update cats with image URLs
const mongoose = require('mongoose');

const cats = [
  {
    query: { name: 'Мурчик' },
    update: { image: 'https://images.unsplash.com/photo-1574158622682-e40e69881006?w=400&h=300&fit=crop' }
  },
  {
    query: { name: 'Матроска' },
    update: { image: 'https://images.unsplash.com/photo-1519052537078-e6302a4968d4?w=400&h=300&fit=crop' }
  },
  {
    query: { name: 'Барсик' },
    update: { image: 'https://images.unsplash.com/photo-1508099776214-8aeb7271a30e?w=400&h=300&fit=crop' }
  },
  {
    query: { name: 'Вася' },
    update: { image: 'https://images.unsplash.com/photo-1529778873920-4da0926926dd?w=400&h=300&fit=crop' }
  },
  {
    query: { name: 'Снігуля' },
    update: { image: 'https://images.unsplash.com/photo-1511133820869-4496d0f4d4a0?w=400&h=300&fit=crop' }
  },
  {
    query: { name: 'Рижик' },
    update: { image: 'https://images.unsplash.com/photo-1555685812-4b943f1cb0eb?w=400&h=300&fit=crop' }
  },
  {
    query: { name: 'Чорний' },
    update: { image: 'https://images.unsplash.com/photo-1542652694-40abdbaa38e8?w=400&h=300&fit=crop' }
  }
];

async function updateCats() {
  try {
    await mongoose.connect('mongodb://localhost:27017/cat-cafe');
    const Cat = mongoose.model('Cat', new mongoose.Schema({}, { strict: false }));
    
    console.log('📸 Adding image URLs to cats...\n');
    
    for (const { query, update } of cats) {
      await Cat.updateOne(query, { $set: update });
      console.log(`✅ Updated: ${query.name}`);
    }
    
    console.log('\n✅ All cats updated with images!');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

updateCats();
