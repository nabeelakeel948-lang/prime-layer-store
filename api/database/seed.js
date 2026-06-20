// Run with: npm run seed
require('dotenv').config();
const db = require('../database/adapter');
const { generateSlug } = require('../utils/slug');

const sampleProducts = [
  {
    name: 'Oversized Black Shirt', category: 'men', price: 3499, discount_price: 2799, stock: 24,
    sizes: 'S,M,L,XL', description: 'A boxy, oversized shirt cut from heavyweight cotton poplin. Dropped shoulders, single chest pocket, and a relaxed silhouette built for everyday layering.',
    images: ['https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?w=800', 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800'],
    is_featured: true
  },
  {
    name: 'Classic Denim Jeans', category: 'men', price: 4999, discount_price: null, stock: 18,
    sizes: '30,32,34,36', description: 'Straight-leg jeans in rigid mid-weight denim, finished with a subtle stonewash and signature back-pocket stitching.',
    images: ['https://images.unsplash.com/photo-1542272604-787c3835535d?w=800'],
    is_featured: true
  },
  {
    name: 'Tailored Wool Coat', category: 'women', price: 12999, discount_price: 9999, stock: 9,
    sizes: 'XS,S,M,L', description: 'A double-breasted coat in brushed wool blend. Structured shoulders, horn-effect buttons, and a fully lined interior for cold-weather layering.',
    images: ['https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=800', 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800'],
    is_featured: true
  },
  {
    name: 'Silk Slip Dress', category: 'women', price: 8999, discount_price: null, stock: 12,
    sizes: 'XS,S,M,L', description: 'Bias-cut slip dress in 100% mulberry silk. Adjustable straps, a fluid drape, and a finish that moves with you.',
    images: ['https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800'],
    is_featured: false
  },
  {
    name: 'Ribbed Knit Sweater', category: 'new-arrivals', price: 5499, discount_price: 4399, stock: 30,
    sizes: 'S,M,L,XL', description: 'Fine-gauge ribbed knit in a relaxed crew silhouette. Soft-touch yarn with just enough stretch for all-day wear.',
    images: ['https://images.unsplash.com/photo-1576871337622-98d48d1cf531?w=800'],
    is_featured: true
  },
  {
    name: 'Cargo Utility Pants', category: 'new-arrivals', price: 5999, discount_price: null, stock: 15,
    sizes: '28,30,32,34,36', description: 'Six-pocket cargo pants in washed cotton twill, tapered through the leg with an adjustable waist tab.',
    images: ['https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=800'],
    is_featured: false
  }
];

(async () => {
  try {
    const username = process.env.ADMIN_USERNAME || 'admin';
    const password = process.env.ADMIN_PASSWORD || 'ChangeMe123!';
    const email = process.env.ADMIN_EMAIL || 'admin@primelayerstore.com';

    await db.ensureAdminSeed(username, password, email);
    console.log(`✔ Admin ready -> username: "${username}"  (password from .env)`);

    const existingProducts = await db.getProducts({ visibleOnly: false });
    if (existingProducts.length === 0) {
      for (const p of sampleProducts) {
        await db.createProduct({ ...p, slug: generateSlug(p.name) });
      }
      console.log(`✔ Seeded ${sampleProducts.length} sample products.`);
    } else {
      console.log('• Products already exist — skipping product seed.');
    }

    console.log('\nSeed complete. Start the server with: npm run dev');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
})();
