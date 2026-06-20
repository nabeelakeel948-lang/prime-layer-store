// ====================================================
// MYSQL ADAPTER — used when DATA_MODE=database
// Requires schema.sql to have been run and .env DB_* vars set.
// ====================================================
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'prime_layer_store',
  waitForConnections: true,
  connectionLimit: 10
});

function rowToProduct(row) {
  return { ...row, images: row.images ? JSON.parse(row.images) : [] };
}

// ---------------- PRODUCTS ----------------
async function getProducts({ category, search, visibleOnly = true, featuredOnly = false } = {}) {
  let sql = 'SELECT * FROM products WHERE 1=1';
  const params = [];
  if (visibleOnly) sql += ' AND is_visible = 1';
  if (featuredOnly) sql += ' AND is_featured = 1';
  if (category) { sql += ' AND category = ?'; params.push(category); }
  if (search) { sql += ' AND (name LIKE ? OR description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
  sql += ' ORDER BY id DESC';
  const [rows] = await pool.query(sql, params);
  return rows.map(rowToProduct);
}

async function getProductBySlug(slug) {
  const [rows] = await pool.query('SELECT * FROM products WHERE slug = ?', [slug]);
  return rows[0] ? rowToProduct(rows[0]) : null;
}

async function getProductById(id) {
  const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
  return rows[0] ? rowToProduct(rows[0]) : null;
}

async function createProduct(data) {
  const [result] = await pool.query(
    `INSERT INTO products (name, slug, description, price, discount_price, stock, category, sizes, images, is_visible, is_featured)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [data.name, data.slug, data.description || '', data.price, data.discount_price || null, data.stock || 0,
     data.category, data.sizes || '', JSON.stringify(data.images || []), data.is_visible !== undefined ? Number(data.is_visible) : 1,
     data.is_featured ? 1 : 0]
  );
  return getProductById(result.insertId);
}

async function updateProduct(id, data) {
  const fields = [];
  const params = [];
  const map = { name: 'name', slug: 'slug', description: 'description', price: 'price', discount_price: 'discount_price',
                stock: 'stock', category: 'category', sizes: 'sizes', is_visible: 'is_visible', is_featured: 'is_featured' };
  for (const key in map) {
    if (data[key] !== undefined) { fields.push(`${map[key]} = ?`); params.push(data[key]); }
  }
  if (data.images !== undefined) { fields.push('images = ?'); params.push(JSON.stringify(data.images)); }
  if (!fields.length) return getProductById(id);
  params.push(id);
  await pool.query(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`, params);
  return getProductById(id);
}

async function deleteProduct(id) {
  await pool.query('DELETE FROM products WHERE id = ?', [id]);
  return true;
}

async function decreaseStock(id, qty) {
  await pool.query('UPDATE products SET stock = GREATEST(0, stock - ?) WHERE id = ?', [qty, id]);
  return getProductById(id);
}

// ---------------- REVIEWS ----------------
async function getReviewsByProduct(productId, approvedOnly = true) {
  let sql = 'SELECT * FROM reviews WHERE product_id = ?';
  if (approvedOnly) sql += ' AND is_approved = 1';
  sql += ' ORDER BY id DESC';
  const [rows] = await pool.query(sql, [productId]);
  return rows;
}

async function getAllReviews() {
  const [rows] = await pool.query(
    `SELECT reviews.*, products.name AS product_name, products.slug AS product_slug
     FROM reviews JOIN products ON reviews.product_id = products.id ORDER BY reviews.id DESC`
  );
  return rows;
}

async function addReview(data) {
  const [result] = await pool.query(
    'INSERT INTO reviews (product_id, name, rating, comment, is_approved) VALUES (?,?,?,?,0)',
    [data.product_id, data.name, data.rating, data.comment || '']
  );
  const [rows] = await pool.query('SELECT * FROM reviews WHERE id = ?', [result.insertId]);
  return rows[0];
}

async function approveReview(id) {
  await pool.query('UPDATE reviews SET is_approved = 1 WHERE id = ?', [id]);
  const [rows] = await pool.query('SELECT * FROM reviews WHERE id = ?', [id]);
  return rows[0];
}

async function deleteReview(id) {
  await pool.query('DELETE FROM reviews WHERE id = ?', [id]);
  return true;
}

// ---------------- ORDERS ----------------
async function createOrder(data) {
  const [result] = await pool.query(
    `INSERT INTO orders (customer_name, phone, address, city, notes, items, subtotal, payment_method)
     VALUES (?,?,?,?,?,?,?,?)`,
    [data.customer_name, data.phone, data.address, data.city || '', data.notes || '',
     JSON.stringify(data.items), data.subtotal, data.payment_method || 'cod']
  );
  const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [result.insertId]);
  return rows[0];
}

async function getOrders() {
  const [rows] = await pool.query('SELECT * FROM orders ORDER BY id DESC');
  return rows;
}

async function updateOrderStatus(id, status) {
  await pool.query('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
  const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
  return rows[0];
}

// ---------------- ADMIN ----------------
async function getAdminByUsername(username) {
  const [rows] = await pool.query('SELECT * FROM admin WHERE username = ?', [username]);
  return rows[0] || null;
}

async function ensureAdminSeed(username, password, email) {
  const existing = await getAdminByUsername(username);
  if (existing) return;
  const password_hash = await bcrypt.hash(password, 10);
  await pool.query('INSERT INTO admin (username, password_hash, email) VALUES (?,?,?)', [username, password_hash, email]);
}

module.exports = {
  pool,
  getProducts, getProductBySlug, getProductById, createProduct, updateProduct, deleteProduct, decreaseStock,
  getReviewsByProduct, getAllReviews, addReview, approveReview, deleteReview,
  createOrder, getOrders, updateOrderStatus,
  getAdminByUsername, ensureAdminSeed
};
