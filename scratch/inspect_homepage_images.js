const http = require('http');
const fs = require('fs');

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    }).on('error', reject);
  });
}

(async () => {
  const [products, clothing] = await Promise.all([
    get('http://localhost:3000/api/products'),
    get('http://localhost:3000/api/clothing')
  ]);

  const output = {
    hero: {
      description: 'Contemporary Minimalist Tailoring / Editorial Collection Lifestyle Image',
      component: 'Home.jsx',
      file: 'client/src/pages/Home.jsx',
      line: 244,
      url: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80',
      type: 'External URL (Hardcoded in JSX)'
    },
    categories: [
      {
        name: 'Electronics',
        component: 'Home.jsx',
        file: 'client/src/pages/Home.jsx',
        line: 22,
        url: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=800&q=80',
        itemCount: '10 ITEMS'
      },
      {
        name: 'Fashion',
        component: 'Home.jsx',
        file: 'client/src/pages/Home.jsx',
        line: 30,
        url: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=800&q=80',
        itemCount: '16 ITEMS'
      },
      {
        name: 'Home & Kitchen',
        component: 'Home.jsx',
        file: 'client/src/pages/Home.jsx',
        line: 38,
        url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
        itemCount: '10 ITEMS'
      },
      {
        name: 'Personal & Beauty Care',
        component: 'Home.jsx',
        file: 'client/src/pages/Home.jsx',
        line: 46,
        url: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80',
        itemCount: '9 ITEMS'
      }
    ],
    showcaseRows: {
      electronics: products.filter(p => p.category === 'Electronics').slice(0, 4).map(p => ({
        id: p.id,
        name: p.name,
        category: p.category,
        subcategory: p.subcategory,
        image: p.image
      })),
      clothing: clothing.slice(0, 4).map(p => ({
        id: p.id,
        name: p.name,
        department: p.department,
        type: p.type,
        image: p.image
      })),
      homeKitchen: products.filter(p => p.category === 'Home & Kitchen').slice(0, 4).map(p => ({
        id: p.id,
        name: p.name,
        category: p.category,
        subcategory: p.subcategory,
        image: p.image
      })),
      personalBeauty: products.filter(p => p.category === 'Beauty & Personal Care').slice(0, 4).map(p => ({
        id: p.id,
        name: p.name,
        category: p.category,
        subcategory: p.subcategory,
        image: p.image
      }))
    }
  };

  console.log(JSON.stringify(output, null, 2));
})();
