function renderSummary() {
  const cart = getCart();
  document.getElementById('orderLines').innerHTML = cart.map(item => `
    <div class="order-line">
      <span>${item.name} (${item.size}) x${item.qty}</span>
      <span>${formatPrice(item.price * item.qty)}</span>
    </div>
  `).join('');
  document.getElementById('orderTotal').textContent = formatPrice(cartTotal());
}

document.addEventListener('DOMContentLoaded', () => {
  const cart = getCart();
  if (!cart.length) {
    document.getElementById('checkoutForm').innerHTML = `<div class="empty-state"><h3>Your bag is empty</h3><p>Add something before checking out.</p><a href="/category.html" class="btn" style="margin-top:18px;">Start Shopping</a></div>`;
  }
  renderSummary();

  document.getElementById('checkoutForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const msgEl = document.getElementById('checkoutMsg');
    const cart = getCart();
    if (!cart.length) return;

    const payload = {
      customer_name: form.customer_name.value,
      phone: form.phone.value,
      address: form.address.value,
      city: form.city.value,
      notes: form.notes.value,
      payment_method: form.payment_method.value,
      items: cart.map(c => ({ product_id: c.product_id, size: c.size, qty: c.qty }))
    };

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Placing order...';

    try {
      const result = await apiPost('/orders', payload);
      localStorage.removeItem('pls_cart');
      form.innerHTML = `<div class="empty-state">
        <h3>Order placed! &#10003;</h3>
        <p>Order #${result.order.id} — we'll contact you on ${payload.phone} to confirm delivery.</p>
        <a href="/category.html" class="btn" style="margin-top:18px;">Continue Shopping</a>
        <a href="https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hi! I just placed order #' + result.order.id + ' on Prime Layer Store.')}" target="_blank" class="btn btn-whatsapp" style="margin-top:10px;">Confirm on WhatsApp</a>
      </div>`;
    } catch (err) {
      msgEl.textContent = err.message;
      msgEl.className = 'form-msg error';
      submitBtn.disabled = false;
      submitBtn.textContent = 'Place Order';
    }
  });
});
