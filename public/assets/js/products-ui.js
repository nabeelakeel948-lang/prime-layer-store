/* Shared product card markup generator */
function productCardHTML(p) {
  const img = (p.images && p.images[0]) || 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600';
  const hasDiscount = p.discount_price && Number(p.discount_price) < Number(p.price);
  const outOfStock = Number(p.stock) <= 0;
  return `
    <a class="product-card" href="/product/${p.slug}">
      <div class="product-thumb">
        ${outOfStock ? '<span class="badge out">Sold Out</span>' : hasDiscount ? '<span class="badge sale">Sale</span>' : ''}
        <img src="${img}" alt="${p.name}" loading="lazy">
      </div>
      <div class="product-info">
        <h3>${p.name}</h3>
        <div class="price-row">
          <span class="price current">${formatPrice(hasDiscount ? p.discount_price : p.price)}</span>
          ${hasDiscount ? `<span class="price was">${formatPrice(p.price)}</span>` : ''}
        </div>
      </div>
    </a>
  `;
}

function productCardSkeleton() {
  return `<div class="product-card"><div class="product-thumb skeleton"></div><div class="skeleton" style="height:14px;width:70%;margin-bottom:8px;"></div><div class="skeleton" style="height:14px;width:40%;"></div></div>`;
}

function renderStars(rating, size = 16) {
  let html = '';
  for (let i = 1; i <= 5; i++) {
    html += `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${i <= rating ? '#6E5036' : 'none'}" stroke="#6E5036" stroke-width="1.4"><polygon points="12 2 15 9 22 9 16.5 14 18.5 21 12 17 5.5 21 7.5 14 2 9 9 9"/></svg>`;
  }
  return html;
}
