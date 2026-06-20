function renderCart() {
  const cart = getCart();
  const itemsEl = document.getElementById('cartItems');
  const checkoutBtn = document.getElementById('checkoutBtn');

  if (!cart.length) {
    itemsEl.innerHTML = `<div class="empty-state"><h3>Your bag is empty</h3><p>Looks like you haven't added anything yet.</p><a href="/category.html" class="btn" style="margin-top:18px;">Start Shopping</a></div>`;
    checkoutBtn.classList.add('btn'); // keep style
    checkoutBtn.style.pointerEvents = 'none';
    checkoutBtn.style.opacity = '0.4';
  } else {
    checkoutBtn.style.pointerEvents = '';
    checkoutBtn.style.opacity = '';
    itemsEl.innerHTML = cart.map(item => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}">
        <div>
          <h4>${item.name}</h4>
          <div class="meta">Size: ${item.size} &middot; ${formatPrice(item.price)}</div>
          <div class="qty-control" style="width:fit-content;">
            <button type="button" data-action="minus" data-id="${item.product_id}" data-size="${item.size}">&minus;</button>
            <input type="text" value="${item.qty}" readonly>
            <button type="button" data-action="plus" data-id="${item.product_id}" data-size="${item.size}">+</button>
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-family:var(--font-mono);margin-bottom:10px;">${formatPrice(item.price * item.qty)}</div>
          <button class="cart-item-remove" data-action="remove" data-id="${item.product_id}" data-size="${item.size}">Remove</button>
        </div>
      </div>
    `).join('');
  }

  const total = cartTotal();
  document.getElementById('cartSubtotal').textContent = formatPrice(total);
  document.getElementById('cartTotal').textContent = formatPrice(total);

  itemsEl.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.id);
      const size = btn.dataset.size;
      const cart = getCart();
      const item = cart.find(c => c.product_id === id && c.size === size);
      if (btn.dataset.action === 'plus') updateCartQty(id, size, item.qty + 1);
      if (btn.dataset.action === 'minus') updateCartQty(id, size, item.qty - 1);
      if (btn.dataset.action === 'remove') removeFromCart(id, size);
      renderCart();
    });
  });
}

document.addEventListener('DOMContentLoaded', renderCart);
