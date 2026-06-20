let products = [];
let keepImages = [];

async function loadProducts() {
  const tbody = document.getElementById('productsTableBody');
  try {
    products = await adminGet('/products');
    if (!products.length) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--color-ink-soft);">No products yet. Click "Add Product" to create your first one.</td></tr>`;
      return;
    }
    tbody.innerHTML = products.map(p => `
      <tr>
        <td><img src="${(p.images && p.images[0]) || ''}" alt=""></td>
        <td>${p.name}<div style="font-size:0.72rem;color:var(--color-ink-soft);">/product/${p.slug}</div></td>
        <td style="text-transform:capitalize;">${p.category.replace('-', ' ')}</td>
        <td>${formatPrice(p.discount_price || p.price)}${p.discount_price ? `<div style="font-size:0.72rem;text-decoration:line-through;color:var(--color-ink-soft);">${formatPrice(p.price)}</div>` : ''}</td>
        <td>
          <input type="number" value="${p.stock}" min="0" style="width:64px;padding:6px 8px;border:1px solid var(--color-line);border-radius:2px;" data-stock-id="${p.id}">
        </td>
        <td><span class="pill ${p.is_visible ? 'approved' : 'hidden'}">${p.is_visible ? 'Visible' : 'Hidden'}</span></td>
        <td class="admin-actions">
          <button class="btn btn-outline btn-sm" data-edit="${p.id}">Edit</button>
          <button class="btn btn-outline btn-sm" data-toggle="${p.id}">${p.is_visible ? 'Hide' : 'Show'}</button>
          <button class="btn btn-outline btn-sm" data-delete="${p.id}" style="color:var(--color-error);border-color:var(--color-error);">Delete</button>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-stock-id]').forEach(input => {
      input.addEventListener('change', async () => {
        try {
          await adminSend(`/products/${input.dataset.stockId}/stock`, 'PATCH', { stock: Number(input.value) });
          adminToast('Stock updated');
        } catch (err) { adminToast(err.message); }
      });
    });
    tbody.querySelectorAll('[data-edit]').forEach(btn => btn.addEventListener('click', () => openModal(btn.dataset.edit)));
    tbody.querySelectorAll('[data-toggle]').forEach(btn => btn.addEventListener('click', async () => {
      const p = products.find(x => x.id == btn.dataset.toggle);
      try {
        await adminSend(`/products/${p.id}/visibility`, 'PATCH', { is_visible: !p.is_visible });
        adminToast(p.is_visible ? 'Product hidden' : 'Product visible');
        loadProducts();
      } catch (err) { adminToast(err.message); }
    }));
    tbody.querySelectorAll('[data-delete]').forEach(btn => btn.addEventListener('click', async () => {
      if (!confirm('Delete this product permanently?')) return;
      try {
        await adminSend(`/products/${btn.dataset.delete}`, 'DELETE');
        adminToast('Product deleted');
        loadProducts();
      } catch (err) { adminToast(err.message); }
    }));
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--color-error);">${err.message}</td></tr>`;
  }
}

function openModal(id) {
  const form = document.getElementById('productForm');
  form.reset();
  keepImages = [];
  document.getElementById('existingThumbs').innerHTML = '';
  document.getElementById('productFormMsg').textContent = '';

  if (id) {
    const p = products.find(x => x.id == id);
    document.getElementById('modalTitle').textContent = 'Edit Product';
    document.getElementById('productId').value = p.id;
    form.name.value = p.name;
    form.description.value = p.description || '';
    form.price.value = p.price;
    form.discount_price.value = p.discount_price || '';
    form.stock.value = p.stock;
    form.category.value = p.category;
    form.sizes.value = p.sizes || '';
    form.is_featured.checked = !!p.is_featured;
    form.is_visible.checked = !!p.is_visible;
    keepImages = [...(p.images || [])];
    renderExistingThumbs();
  } else {
    document.getElementById('modalTitle').textContent = 'Add Product';
    document.getElementById('productId').value = '';
  }
  document.getElementById('productModalBackdrop').classList.add('open');
}

function renderExistingThumbs() {
  document.getElementById('existingThumbs').innerHTML = keepImages.map((img, i) => `
    <div class="thumb-wrap">
      <img src="${img}">
      <button type="button" class="thumb-remove" data-remove-idx="${i}">&times;</button>
    </div>
  `).join('');
  document.querySelectorAll('[data-remove-idx]').forEach(btn => {
    btn.addEventListener('click', () => {
      keepImages.splice(Number(btn.dataset.removeIdx), 1);
      renderExistingThumbs();
    });
  });
}

function closeModal() { document.getElementById('productModalBackdrop').classList.remove('open'); }

document.getElementById('newProductBtn').addEventListener('click', () => openModal(null));
document.getElementById('cancelModalBtn').addEventListener('click', closeModal);
document.getElementById('productModalBackdrop').addEventListener('click', (e) => { if (e.target.id === 'productModalBackdrop') closeModal(); });

document.getElementById('productForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const id = document.getElementById('productId').value;
  const msgEl = document.getElementById('productFormMsg');

  const fd = new FormData();
  fd.append('name', form.name.value);
  fd.append('description', form.description.value);
  fd.append('price', form.price.value);
  fd.append('discount_price', form.discount_price.value);
  fd.append('stock', form.stock.value);
  fd.append('category', form.category.value);
  fd.append('sizes', form.sizes.value);
  fd.append('is_featured', form.is_featured.checked ? '1' : '0');
  fd.append('is_visible', form.is_visible.checked ? '1' : '0');
  if (id) fd.append('keep_images', JSON.stringify(keepImages));
  Array.from(document.getElementById('imagesInput').files).forEach(file => fd.append('images', file));

  try {
    if (id) await adminSend(`/products/${id}`, 'PUT', fd, true);
    else await adminSend('/products', 'POST', fd, true);
    adminToast('Product saved');
    closeModal();
    loadProducts();
  } catch (err) {
    msgEl.textContent = err.message;
    msgEl.className = 'form-msg error';
  }
});

document.getElementById('csvImportInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const fd = new FormData();
  fd.append('file', file);
  try {
    const result = await adminSend('/products/import/csv', 'POST', fd, true);
    adminToast(result.message);
    loadProducts();
  } catch (err) {
    adminToast(err.message);
  }
  e.target.value = '';
});

(async function () {
  await initAdminShell('/admin/products.html');
  loadProducts();
})();
