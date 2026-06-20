// ====================================================
// JSON ADAPTER — zero-setup local storage.
// Used automatically when DATA_MODE=json (the default).
// Good for local development/demo without installing MySQL.
// Swap to DATA_MODE=database or DATA_MODE=sheets for production.
// ====================================================
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_FILE = path.join(__dirname, '..', 'database', 'data.json');

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    const initial = { products: [], reviews: [], orders: [], admin: [], users: [], nextId: { products: 1, reviews: 1, orders: 1, admin: 1, users: 1 } };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
}

function writeDB(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function nextId(db, table) {
  const id = db.nextId[table] || 1;
  db.nextId[table] = id + 1;
  return id;
}

// ---------------- PRODUCTS ----------------
async function getProducts({ category, search, visibleOnly = true, featuredOnly = false } = {}) {
  const db = readDB();
  let list = db.products;
  if (visibleOnly) list = list.filter(p => p.is_visible);
  if (category) list = list.filter(p => p.category === category);
  if (featuredOnly) list = list.filter(p => p.is_featured);
  if (search) {
    const q = search.toLowerCase();
    list = list.filter(p => p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q));
  }
  return list.slice().sort((a, b) => b.id - a.id);
}

async function getProductBySlug(slug) {
  const db = readDB();
  return db.products.find(p => p.slug === slug) || null;
}

async function getProductById(id) {
  const db = readDB();
  return db.products.find(p => p.id === Number(id)) || null;
}

async function createProduct(data) {
  const db = readDB();
  const product = {
    id: nextId(db, 'products'),
    name: data.name,
    slug: data.slug,
    description: data.description || '',
    price: Number(data.price),
    discount_price: data.discount_price ? Number(data.discount_price) : null,
    stock: Number(data.stock) || 0,
    category: data.category,
    sizes: data.sizes || '',
    images: data.images || [],
    is_visible: data.is_visible !== undefined ? Number(data.is_visible) : 1,
    is_featured: data.is_featured ? 1 : 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  db.products.push(product);
  writeDB(db);
  return product;
}

async function updateProduct(id, data) {
  const db = readDB();
  const idx = db.products.findIndex(p => p.id === Number(id));
  if (idx === -1) return null;
  db.products[idx] = { ...db.products[idx], ...data, updated_at: new Date().toISOString() };
  writeDB(db);
  return db.products[idx];
}

async function deleteProduct(id) {
  const db = readDB();
  const before = db.products.length;
  db.products = db.products.filter(p => p.id !== Number(id));
  writeDB(db);
  return db.products.length < before;
}

async function decreaseStock(id, qty) {
  const db = readDB();
  const idx = db.products.findIndex(p => p.id === Number(id));
  if (idx === -1) return null;
  db.products[idx].stock = Math.max(0, db.products[idx].stock - qty);
  writeDB(db);
  return db.products[idx];
}

// ---------------- REVIEWS ----------------
async function getReviewsByProduct(productId, approvedOnly = true) {
  const db = readDB();
  let list = db.reviews.filter(r => r.product_id === Number(productId));
  if (approvedOnly) list = list.filter(r => r.is_approved);
  return list.slice().sort((a, b) => b.id - a.id);
}

async function getAllReviews() {
  const db = readDB();
  return db.reviews.slice().sort((a, b) => b.id - a.id);
}

async function addReview(data) {
  const db = readDB();
  const review = {
    id: nextId(db, 'reviews'),
    product_id: Number(data.product_id),
    name: data.name,
    rating: Number(data.rating),
    comment: data.comment || '',
    is_approved: 0,
    created_at: new Date().toISOString()
  };
  db.reviews.push(review);
  writeDB(db);
  return review;
}

async function approveReview(id) {
  const db = readDB();
  const idx = db.reviews.findIndex(r => r.id === Number(id));
  if (idx === -1) return null;
  db.reviews[idx].is_approved = 1;
  writeDB(db);
  return db.reviews[idx];
}

async function deleteReview(id) {
  const db = readDB();
  db.reviews = db.reviews.filter(r => r.id !== Number(id));
  writeDB(db);
  return true;
}

// ---------------- ORDERS ----------------
async function createOrder(data) {
  const db = readDB();
  const order = {
    id: nextId(db, 'orders'),
    customer_name: data.customer_name,
    phone: data.phone,
    address: data.address,
    city: data.city || '',
    notes: data.notes || '',
    items: data.items,
    subtotal: Number(data.subtotal),
    status: 'pending',
    payment_method: data.payment_method || 'cod',
    created_at: new Date().toISOString()
  };
  db.orders.push(order);
  writeDB(db);
  return order;
}

async function getOrders() {
  const db = readDB();
  return db.orders.slice().sort((a, b) => b.id - a.id);
}

async function updateOrderStatus(id, status) {
  const db = readDB();
  const idx = db.orders.findIndex(o => o.id === Number(id));
  if (idx === -1) return null;
  db.orders[idx].status = status;
  writeDB(db);
  return db.orders[idx];
}

// ---------------- ADMIN ----------------
async function getAdminByUsername(username) {
  const db = readDB();
  return db.admin.find(a => a.username === username) || null;
}

async function ensureAdminSeed(username, password, email) {
  const db = readDB();
  if (db.admin.find(a => a.username === username)) return;
  const password_hash = await bcrypt.hash(password, 10);
  db.admin.push({ id: nextId(db, 'admin'), username, password_hash, email, created_at: new Date().toISOString() });
  writeDB(db);
}

module.exports = {
  getProducts, getProductBySlug, getProductById, createProduct, updateProduct, deleteProduct, decreaseStock,
  getReviewsByProduct, getAllReviews, addReview, approveReview, deleteReview,
  createOrder, getOrders, updateOrderStatus,
  getAdminByUsername, ensureAdminSeed
};
