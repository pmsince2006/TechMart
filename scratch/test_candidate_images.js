const https = require('https');

const candidateImages = [
  // Electronics
  { name: 'OLED Monitor', url: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80' },
  { name: 'Smartphone', url: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80' },
  { name: 'Earbuds', url: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80' },
  { name: 'Laptop', url: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80' },
  { name: 'Wireless Charger', url: 'https://images.unsplash.com/photo-1622445262464-84b1456045b6?auto=format&fit=crop&w=800&q=80' },
  
  // Home & Kitchen
  { name: 'Dutch Oven', url: 'https://images.unsplash.com/photo-1584990347449-397446556102?auto=format&fit=crop&w=800&q=80' },
  { name: 'Dinner Set', url: 'https://images.unsplash.com/photo-1615865417491-9941019fbc00?auto=format&fit=crop&w=800&q=80' },
  { name: 'Floating Shelf', url: 'https://images.unsplash.com/photo-1532323544230-7191fd51bc1b?auto=format&fit=crop&w=800&q=80' },
  { name: 'Coffee Kettle', url: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80' },
  { name: 'Floor Lamp', url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80' },
  { name: 'Storage Basket', url: 'https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=800&q=80' },
  { name: 'Espresso Cups', url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80' },
  { name: 'Chef Knife', url: 'https://images.unsplash.com/photo-1593618998160-e34014e67546?auto=format&fit=crop&w=800&q=80' },

  // Personal & Beauty Care
  { name: 'Facial Serum', url: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80' },
  { name: 'Hair Dryer', url: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80' },
  { name: 'Barrier Cream', url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80' },
  { name: 'Beard Brush', url: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=800&q=80' },
  { name: 'Sunscreen', url: 'https://images.unsplash.com/photo-1556228722-d0b77b7f32f3?auto=format&fit=crop&w=800&q=80' },
  { name: 'Hair Oil', url: 'https://images.unsplash.com/photo-1608248597359-3a33efaa3f4e?auto=format&fit=crop&w=800&q=80' },
  { name: 'Gua Sha', url: 'https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?auto=format&fit=crop&w=800&q=80' },
  { name: 'Flosser', url: 'https://images.unsplash.com/photo-1559599101-f09722fb4948?auto=format&fit=crop&w=800&q=80' },

  // Replacement for denim cloth-7
  { name: 'Denim Jeans (cloth-7 replacement)', url: 'https://images.unsplash.com/photo-1542272454315-4c01d7abdf4a?auto=format&fit=crop&w=800&q=80' }
];

let pending = candidateImages.length;
candidateImages.forEach(img => {
  https.get(img.url, res => {
    console.log(res.statusCode === 200 ? '✓' : '✗', res.statusCode, img.name);
    res.resume();
    if (--pending === 0) console.log('All checked!');
  }).on('error', err => {
    console.log('✗ ERROR', img.name, err.message);
    if (--pending === 0) console.log('All checked!');
  });
});
