/* ====================================================
   PRIME LAYER STORE — shared frontend logic
   Loaded on every public page.
   ==================================================== */

const API_BASE = '/api';
const WHATSAPP_NUMBER = '923001234567'; // matches .env WHATSAPP_NUMBER default

// ---------------- API helper ----------------
async function apiGet(path) {
  const res = await fetch(API_BASE + path);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Request failed');
  return res.json();
}
async function apiPost(path, body) {
  const res = await fetch(API_BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// ---------------- Currency ----------------
function formatPrice(n) {
  return 'Rs ' + Number(n).toLocaleString('en-PK', { maximumFractionDigits: 0 });
}

// ---------------- Toast ----------------
function showToast(message) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 2600);
}

// ---------------- Cart (localStorage) ----------------
const CART_KEY = 'pls_cart';

function getCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
  catch { return []; }
}
function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount();
}
function addToCart(item) {
  // item: { product_id, slug, name, image, price, size, qty }
  const cart = getCart();
  const existing = cart.find(c => c.product_id === item.product_id && c.size === item.size);
  if (existing) existing.qty += item.qty;
  else cart.push(item);
  saveCart(cart);
  showToast(`${item.name} added to bag`);
}
function removeFromCart(product_id, size) {
  const cart = getCart().filter(c => !(c.product_id === product_id && c.size === size));
  saveCart(cart);
}
function updateCartQty(product_id, size, qty) {
  const cart = getCart();
  const item = cart.find(c => c.product_id === product_id && c.size === size);
  if (item) item.qty = Math.max(1, qty);
  saveCart(cart);
}
function cartTotal() {
  return getCart().reduce((sum, c) => sum + c.price * c.qty, 0);
}
function updateCartCount() {
  const el = document.querySelector('.cart-count');
  if (!el) return;
  const count = getCart().reduce((sum, c) => sum + c.qty, 0);
  el.textContent = count;
  el.style.display = count > 0 ? 'flex' : 'none';
}

// ---------------- Header / Footer (injected so every page stays in sync) ----------------
function renderHeader() {
  const mount = document.getElementById('site-header');
  if (!mount) return;
  mount.innerHTML = `
    <header class="site-header">
      <div class="header-inner">
        <a href="/" class="logo">Prime <span>Layer</span></a>
        <nav>
          <ul class="nav-links">
            <li><a href="/category.html?cat=men">Men</a></li>
            <li><a href="/category.html?cat=women">Women</a></li>
            <li><a href="/category.html?cat=new-arrivals">New Arrivals</a></li>
            <li><a href="/category.html">All Products</a></li>
          </ul>
        </nav>
        <div class="header-actions">
          <form class="search-bar" action="/category.html" method="get">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
            <input type="text" name="search" placeholder="Search products...">
          </form>
          <a href="/cart.html" class="icon-btn" aria-label="Cart">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 6h15l-1.5 9h-12z"/><path d="M6 6 5 2H2"/><circle cx="9.5" cy="20" r="1"/><circle cx="17.5" cy="20" r="1"/></svg>
            <span class="cart-count">0</span>
          </a>
          <button class="mobile-toggle" id="mobileToggle" aria-label="Open menu"><span></span><span></span><span></span></button>
        </div>
      </div>
    </header>
    <div class="drawer-backdrop" id="drawerBackdrop"></div>
    <div class="mobile-drawer" id="mobileDrawer">
      <button class="drawer-close" id="drawerClose" aria-label="Close menu">&times;</button>
      <ul>
        <li><a href="/category.html?cat=men">Men</a></li>
        <li><a href="/category.html?cat=women">Women</a></li>
        <li><a href="/category.html?cat=new-arrivals">New Arrivals</a></li>
        <li><a href="/category.html">All Products</a></li>
        <li><a href="/cart.html">Cart</a></li>
      </ul>
    </div>
  `;

  const toggle = document.getElementById('mobileToggle');
  const drawer = document.getElementById('mobileDrawer');
  const backdrop = document.getElementById('drawerBackdrop');
  const close = document.getElementById('drawerClose');
  const open = () => { drawer.classList.add('open'); backdrop.classList.add('open'); };
  const shut = () => { drawer.classList.remove('open'); backdrop.classList.remove('open'); };
  toggle?.addEventListener('click', open);
  close?.addEventListener('click', shut);
  backdrop?.addEventListener('click', shut);

  updateCartCount();
}

function renderFooter() {
  const mount = document.getElementById('site-footer');
  if (!mount) return;
  mount.innerHTML = `
    <footer class="site-footer">
      <div class="footer-inner">
        <div>
          <div class="footer-logo">Prime Layer</div>
          <p>Considered clothing for everyday layering — built on quality fabric, clean lines, and pieces that last beyond a season.</p>
        </div>
        <div>
          <h4>Shop</h4>
          <ul>
            <li><a href="/category.html?cat=men">Men</a></li>
            <li><a href="/category.html?cat=women">Women</a></li>
            <li><a href="/category.html?cat=new-arrivals">New Arrivals</a></li>
          </ul>
        </div>
        <div>
          <h4>Store</h4>
          <ul>
            <li><a href="/cart.html">Your Bag</a></li>
            <li><a href="/admin/login.html">Admin Login</a></li>
          </ul>
        </div>
        <div>
          <h4>Get in touch</h4>
          <p>Order or ask a question directly on WhatsApp — fastest way to reach us.</p>
          <p><a href="https://wa.me/${WHATSAPP_NUMBER}" target="_blank" rel="noopener">+${WHATSAPP_NUMBER}</a></p>
        </div>
      </div>
      <div class="footer-bottom">
        <span>&copy; ${new Date().getFullYear()} Prime Layer Store. All rights reserved.</span>
        <span>Built with care.</span>
      </div>
    </footer>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  renderHeader();
  renderFooter();
});
