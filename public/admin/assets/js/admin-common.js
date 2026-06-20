/* ====================================================
   Admin panel shared logic.
   Every protected admin page includes this script first.
   It checks the session via /api/auth/me and redirects to
   login if not authenticated, then renders the sidebar.
   ==================================================== */

const ADMIN_API = '/api/admin';

async function adminGet(path) {
  const res = await fetch(ADMIN_API + path, { credentials: 'include' });
  if (res.status === 401) { window.location.href = '/admin/login.html'; throw new Error('Unauthorized'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
async function adminSend(path, method, body, isFormData = false) {
  const res = await fetch(ADMIN_API + path, {
    method,
    credentials: 'include',
    headers: isFormData ? {} : { 'Content-Type': 'application/json' },
    body: isFormData ? body : JSON.stringify(body)
  });
  if (res.status === 401) { window.location.href = '/admin/login.html'; throw new Error('Unauthorized'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function adminToast(message) {
  let toast = document.querySelector('.toast');
  if (!toast) { toast = document.createElement('div'); toast.className = 'toast'; document.body.appendChild(toast); }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function formatPrice(n) { return 'Rs ' + Number(n).toLocaleString('en-PK', { maximumFractionDigits: 0 }); }

const NAV_ITEMS = [
  { href: '/admin/dashboard.html', label: 'Dashboard' },
  { href: '/admin/products.html', label: 'Products' },
  { href: '/admin/orders.html', label: 'Orders' },
  { href: '/admin/reviews.html', label: 'Reviews' }
];

async function initAdminShell(activeHref, username) {
  const sidebar = document.getElementById('adminSidebar');
  if (sidebar) {
    sidebar.innerHTML = `
      <a href="/" class="logo">Prime <span>Layer</span></a>
      <nav>
        ${NAV_ITEMS.map(item => `<a href="${item.href}" class="${item.href === activeHref ? 'active' : ''}">${item.label}</a>`).join('')}
        <a href="#" id="logoutLink" style="margin-top:24px;border-top:1px solid rgba(255,255,255,0.12);padding-top:18px;">Log Out</a>
      </nav>
    `;
    document.getElementById('logoutLink').addEventListener('click', async (e) => {
      e.preventDefault();
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
      window.location.href = '/admin/login.html';
    });
  }

  // Session check
  try {
    const res = await fetch('/api/auth/me', { credentials: 'include' });
    if (!res.ok) { window.location.href = '/admin/login.html'; return; }
    const data = await res.json();
    const userEl = document.getElementById('adminUsername');
    if (userEl) userEl.textContent = data.username;
  } catch {
    window.location.href = '/admin/login.html';
  }
}
