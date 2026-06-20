const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');
const { stringify } = require('csv-stringify/sync');

const db = require('../database/adapter');
const { requireAdmin } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { generateSlug } = require('../utils/slug');

// All routes below require an authenticated admin session
router.use(requireAdmin);

// ---------------- PRODUCTS ----------------

// GET /api/admin/products  (includes hidden products, unlike public route)
router.get('/products', async (req, res) => {
  try {
    const products = await db.getProducts({ visibleOnly: false });
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load products.' });
  }
});

// POST /api/admin/products  (multipart/form-data, field name "images", up to 6)
router.post('/products', upload.array('images', 6), async (req, res) => {
  try {
    const { name, description, price, discount_price, stock, category, sizes, is_visible, is_featured } = req.body;
    if (!name || !price || !category) return res.status(400).json({ error: 'Name, price and category are required.' });

    let slug = generateSlug(name);
    const existing = await db.getProductBySlug(slug);
    if (existing) slug = generateSlug(name, true);

    const images = (req.files || []).map(f => `/uploads/products/${f.filename}`);

    const product = await db.createProduct({
      name, description, price, discount_price: discount_price || null, stock: stock || 0,
      category, sizes, images, slug,
      is_visible: is_visible !== undefined ? is_visible : 1,
      is_featured: is_featured === 'true' || is_featured === '1'
    });
    res.status(201).json(product);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Failed to create product.' });
  }
});

// PUT /api/admin/products/:id  (multipart/form-data, optional new images appended)
router.put('/products/:id', upload.array('images', 6), async (req, res) => {
  try {
    const existing = await db.getProductById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Product not found.' });

    const { name, description, price, discount_price, stock, category, sizes, is_visible, is_featured, keep_images } = req.body;

    let images = existing.images || [];
    if (keep_images !== undefined) {
      // keep_images sent as JSON string array of image paths the admin chose to keep
      try { images = JSON.parse(keep_images); } catch { /* ignore */ }
    }
    const newImages = (req.files || []).map(f => `/uploads/products/${f.filename}`);
    images = [...images, ...newImages];

    let slug = existing.slug;
    if (name && name !== existing.name) {
      slug = generateSlug(name);
      const clash = await db.getProductBySlug(slug);
      if (clash && clash.id !== existing.id) slug = generateSlug(name, true);
    }

    const updated = await db.updateProduct(req.params.id, {
      name: name ?? existing.name,
      slug,
      description: description ?? existing.description,
      price: price ?? existing.price,
      discount_price: discount_price === '' ? null : (discount_price ?? existing.discount_price),
      stock: stock ?? existing.stock,
      category: category ?? existing.category,
      sizes: sizes ?? existing.sizes,
      images,
      is_visible: is_visible !== undefined ? (is_visible === 'true' || is_visible === '1' || is_visible === 1 ? 1 : 0) : existing.is_visible,
      is_featured: is_featured !== undefined ? (is_featured === 'true' || is_featured === '1' ? 1 : 0) : existing.is_featured
    });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update product.' });
  }
});

// PATCH /api/admin/products/:id/stock  -> { stock }
router.patch('/products/:id/stock', async (req, res) => {
  try {
    const { stock } = req.body;
    const updated = await db.updateProduct(req.params.id, { stock: Number(stock) });
    if (!updated) return res.status(404).json({ error: 'Product not found.' });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update stock.' });
  }
});

// PATCH /api/admin/products/:id/visibility -> { is_visible }
router.patch('/products/:id/visibility', async (req, res) => {
  try {
    const updated = await db.updateProduct(req.params.id, { is_visible: req.body.is_visible ? 1 : 0 });
    if (!updated) return res.status(404).json({ error: 'Product not found.' });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update visibility.' });
  }
});

// DELETE /api/admin/products/:id
router.delete('/products/:id', async (req, res) => {
  try {
    await db.deleteProduct(req.params.id);
    res.json({ message: 'Product deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete product.' });
  }
});

// ---------------- ORDERS ----------------

// GET /api/admin/orders
router.get('/orders', async (req, res) => {
  try {
    res.json(await db.getOrders());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load orders.' });
  }
});

// PATCH /api/admin/orders/:id/status -> { status }
router.patch('/orders/:id/status', async (req, res) => {
  try {
    const valid = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
    if (!valid.includes(req.body.status)) return res.status(400).json({ error: 'Invalid status.' });
    const order = await db.updateOrderStatus(req.params.id, req.body.status);
    res.json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update order.' });
  }
});

// ---------------- REVIEWS ----------------

// GET /api/admin/reviews  (all reviews, approved + pending)
router.get('/reviews', async (req, res) => {
  try {
    res.json(await db.getAllReviews());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load reviews.' });
  }
});

// PATCH /api/admin/reviews/:id/approve
router.patch('/reviews/:id/approve', async (req, res) => {
  try {
    res.json(await db.approveReview(req.params.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to approve review.' });
  }
});

// DELETE /api/admin/reviews/:id
router.delete('/reviews/:id', async (req, res) => {
  try {
    await db.deleteReview(req.params.id);
    res.json({ message: 'Review deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete review.' });
  }
});

// ---------------- CSV IMPORT / EXPORT (Excel compatible) ----------------

// GET /api/admin/products/export/csv
router.get('/products/export/csv', async (req, res) => {
  try {
    const products = await db.getProducts({ visibleOnly: false });
    const rows = products.map(p => ({
      id: p.id, name: p.name, slug: p.slug, description: p.description, price: p.price,
      discount_price: p.discount_price || '', stock: p.stock, category: p.category,
      sizes: p.sizes || '', images: (p.images || []).join(','), is_visible: p.is_visible, is_featured: p.is_featured
    }));
    const csv = stringify(rows, { header: true });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="products-export.csv"');
    res.send(csv);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to export products.' });
  }
});

// POST /api/admin/products/import/csv  (multipart/form-data, field "file")
router.post('/products/import/csv', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'CSV file is required (field name "file").' });
    const content = fs.readFileSync(req.file.path, 'utf-8');
    const records = parse(content, { columns: true, skip_empty_lines: true, trim: true });

    let created = 0, updated = 0;
    for (const r of records) {
      const data = {
        name: r.name, description: r.description || '', price: Number(r.price) || 0,
        discount_price: r.discount_price ? Number(r.discount_price) : null,
        stock: Number(r.stock) || 0, category: r.category || 'new-arrivals',
        sizes: r.sizes || '', images: r.images ? r.images.split(',').map(s => s.trim()) : []
      };
      const existing = r.slug ? await db.getProductBySlug(r.slug) : null;
      if (existing) {
        await db.updateProduct(existing.id, data);
        updated++;
      } else {
        data.slug = r.slug || generateSlug(r.name, true);
        await db.createProduct(data);
        created++;
      }
    }
    fs.unlinkSync(req.file.path); // clean up temp upload
    res.json({ message: `Import complete: ${created} created, ${updated} updated.` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to import CSV. Check the file format.' });
  }
});

module.exports = router;
