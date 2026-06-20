require('dotenv').config();
const express = require('express');
const session = require('express-session');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const productRoutes = require('./routes/products');
const reviewRoutes = require('./routes/reviews');
const orderRoutes = require('./routes/orders');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 4000;
app.set('trust proxy', 1);

// ---------------- Core middleware ----------------
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 8, // 8 hours
    secure: process.env.NODE_ENV === 'production' // requires HTTPS in production
  }
  // NOTE: default MemoryStore is fine for local/dev use only.
  // For production with multiple server instances, plug in a persistent
  // session store (e.g. connect-mysql2-session, already in package.json).
}));

// ---------------- Static files ----------------
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ---------------- API routes ----------------
app.use('/api/products', productRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', (req, res) => res.json({ ok: true, dataMode: process.env.DATA_MODE || 'json' }));

// ---------------- Pretty product URLs ----------------
// /product/black-shirt -> serves the product.html shell; client JS reads the
// slug from the URL path and fetches /api/products/black-shirt
app.get('/product/:slug', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'product.html'));
});

// ---------------- Admin panel (static; routes are protected by the
// API session check + client-side redirect in admin JS) ----------------
app.get('/admin', (req, res) => {
  res.redirect('/admin/login.html');
});

// ---------------- 404 fallback ----------------
app.use((req, res) => {
  if (req.path.startsWith('/api')) return res.status(404).json({ error: 'Not found.' });
  res.status(404).sendFile(path.join(__dirname, '..', 'public', '404.html'));
});

// ---------------- Error handler ----------------
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Server error.' });
});

app.listen(PORT, () => {
  console.log(`\n  Prime Layer Store API running → http://localhost:${PORT}`);
  console.log(`  Data mode: ${process.env.DATA_MODE || 'json'}`);
  console.log(`  Admin login: http://localhost:${PORT}/admin/login.html\n`);
});
