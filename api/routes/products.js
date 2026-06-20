const express = require('express');
const router = express.Router();
const db = require('../database/adapter');

// GET /api/products?category=men&search=shirt&featured=1
router.get('/', async (req, res) => {
  try {
    const { category, search, featured } = req.query;
    const products = await db.getProducts({
      category: category || undefined,
      search: search || undefined,
      visibleOnly: true,
      featuredOnly: featured === '1'
    });
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load products.' });
  }
});

// GET /api/products/:slug
router.get('/:slug', async (req, res) => {
  try {
    const product = await db.getProductBySlug(req.params.slug);
    if (!product || !product.is_visible) return res.status(404).json({ error: 'Product not found.' });
    res.json(product);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load product.' });
  }
});

// GET /api/products/:slug/related
router.get('/:slug/related', async (req, res) => {
  try {
    const product = await db.getProductBySlug(req.params.slug);
    if (!product) return res.json([]);
    const all = await db.getProducts({ category: product.category, visibleOnly: true });
    res.json(all.filter(p => p.slug !== product.slug).slice(0, 4));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load related products.' });
  }
});

module.exports = router;
