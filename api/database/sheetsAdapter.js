// ====================================================
// GOOGLE SHEETS ADAPTER — used when DATA_MODE=sheets
// Products are read from / synced to a Google Sheet.
// Reviews, orders and admin login still use the local JSON
// store (a spreadsheet is not a good fit for those), so this
// adapter delegates those calls to jsonAdapter.
//
// Sheet column headers required (row 1), in this exact order:
// id | name | slug | description | price | discount_price | stock | category | sizes | images | is_visible | is_featured
// - images: comma-separated URLs or local paths
// - sizes: comma-separated e.g. S,M,L,XL
// ====================================================
const { GoogleSpreadsheet } = require('google-spreadsheet');
const { JWT } = require('google-auth-library');
const jsonAdapter = require('./jsonAdapter');

let cachedDoc = null;
let cachedSheet = null;

async function getSheet() {
  if (cachedSheet) return cachedSheet;
  const jwt = new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets']
  });
  cachedDoc = new GoogleSpreadsheet(process.env.GOOGLE_SHEET_ID, jwt);
  await cachedDoc.loadInfo();
  cachedSheet = cachedDoc.sheetsByIndex[0];
  return cachedSheet;
}

function rowToProduct(row) {
  return {
    id: Number(row.get('id')),
    name: row.get('name'),
    slug: row.get('slug'),
    description: row.get('description') || '',
    price: Number(row.get('price')),
    discount_price: row.get('discount_price') ? Number(row.get('discount_price')) : null,
    stock: Number(row.get('stock')) || 0,
    category: row.get('category'),
    sizes: row.get('sizes') || '',
    images: (row.get('images') || '').split(',').map(s => s.trim()).filter(Boolean),
    is_visible: Number(row.get('is_visible')) !== 0,
    is_featured: Number(row.get('is_featured')) === 1,
    _row: row // keep reference for updates
  };
}

async function getProducts({ category, search, visibleOnly = true, featuredOnly = false } = {}) {
  const sheet = await getSheet();
  const rows = await sheet.getRows();
  let list = rows.map(rowToProduct);
  if (visibleOnly) list = list.filter(p => p.is_visible);
  if (featuredOnly) list = list.filter(p => p.is_featured);
  if (category) list = list.filter(p => p.category === category);
  if (search) {
    const q = search.toLowerCase();
    list = list.filter(p => p.name.toLowerCase().includes(q));
  }
  return list.map(({ _row, ...p }) => p);
}

async function getProductBySlug(slug) {
  const sheet = await getSheet();
  const rows = await sheet.getRows();
  const row = rows.find(r => r.get('slug') === slug);
  if (!row) return null;
  const { _row, ...p } = rowToProduct(row);
  return p;
}

async function getProductById(id) {
  const sheet = await getSheet();
  const rows = await sheet.getRows();
  const row = rows.find(r => Number(r.get('id')) === Number(id));
  if (!row) return null;
  const { _row, ...p } = rowToProduct(row);
  return p;
}

async function createProduct(data) {
  const sheet = await getSheet();
  const rows = await sheet.getRows();
  const nextId = rows.length ? Math.max(...rows.map(r => Number(r.get('id')) || 0)) + 1 : 1;
  await sheet.addRow({
    id: nextId, name: data.name, slug: data.slug, description: data.description || '',
    price: data.price, discount_price: data.discount_price || '', stock: data.stock || 0,
    category: data.category, sizes: data.sizes || '', images: (data.images || []).join(','),
    is_visible: data.is_visible !== undefined ? Number(data.is_visible) : 1, is_featured: data.is_featured ? 1 : 0
  });
  return getProductById(nextId);
}

async function updateProduct(id, data) {
  const sheet = await getSheet();
  const rows = await sheet.getRows();
  const row = rows.find(r => Number(r.get('id')) === Number(id));
  if (!row) return null;
  const map = { name: 'name', slug: 'slug', description: 'description', price: 'price', discount_price: 'discount_price',
                stock: 'stock', category: 'category', sizes: 'sizes', is_visible: 'is_visible', is_featured: 'is_featured' };
  for (const key in map) if (data[key] !== undefined) row.set(map[key], data[key]);
  if (data.images !== undefined) row.set('images', data.images.join(','));
  await row.save();
  return getProductById(id);
}

async function deleteProduct(id) {
  const sheet = await getSheet();
  const rows = await sheet.getRows();
  const row = rows.find(r => Number(r.get('id')) === Number(id));
  if (row) await row.delete();
  return true;
}

async function decreaseStock(id, qty) {
  const sheet = await getSheet();
  const rows = await sheet.getRows();
  const row = rows.find(r => Number(r.get('id')) === Number(id));
  if (!row) return null;
  const newStock = Math.max(0, (Number(row.get('stock')) || 0) - qty);
  row.set('stock', newStock);
  await row.save();
  return getProductById(id);
}

module.exports = {
  getProducts, getProductBySlug, getProductById, createProduct, updateProduct, deleteProduct, decreaseStock,
  // delegate non-product tables to the JSON store
  getReviewsByProduct: jsonAdapter.getReviewsByProduct,
  getAllReviews: jsonAdapter.getAllReviews,
  addReview: jsonAdapter.addReview,
  approveReview: jsonAdapter.approveReview,
  deleteReview: jsonAdapter.deleteReview,
  createOrder: jsonAdapter.createOrder,
  getOrders: jsonAdapter.getOrders,
  updateOrderStatus: jsonAdapter.updateOrderStatus,
  getAdminByUsername: jsonAdapter.getAdminByUsername,
  ensureAdminSeed: jsonAdapter.ensureAdminSeed
};
