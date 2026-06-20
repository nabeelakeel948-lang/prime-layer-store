(function () {
  const slug = location.pathname.split('/').filter(Boolean).pop();
  let product = null;
  let selectedSize = null;
  let qty = 1;

  async function init() {
    try {
      product = await apiGet(`/products/${slug}`);
      renderProduct();
      loadReviews();
      loadRelated();
    } catch (err) {
      document.getElementById('productRoot').innerHTML = `<div class="empty-state"><h3>Product not found</h3><p>${err.message}</p><a href="/category.html" class="btn" style="margin-top:16px;">Back to Shop</a></div>`;
    }
  }

  function renderProduct() {
    document.title = `${product.name} — Prime Layer Store`;
    document.getElementById('crumbName').textContent = product.name;

    const hasDiscount = product.discount_price && Number(product.discount_price) < Number(product.price);
    const images = product.images && product.images.length ? product.images : ['https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800'];
    const sizes = (product.sizes || '').split(',').map(s => s.trim()).filter(Boolean);
    const inStock = Number(product.stock) > 0;
    const lowStock = inStock && Number(product.stock) <= 5;

    document.getElementById('productRoot').innerHTML = `
      <div class="product-page fade-in">
        <div>
          <div class="gallery-main"><img id="mainImage" src="${images[0]}" alt="${product.name}"></div>
          ${images.length > 1 ? `<div class="gallery-thumbs">${images.map((img, i) => `<img src="${img}" class="${i === 0 ? 'active' : ''}" data-idx="${i}">`).join('')}</div>` : ''}
        </div>
        <div class="product-detail">
          <span class="eyebrow">${product.category.replace('-', ' ')}</span>
          <h1>${product.name}</h1>
          <div class="price-row">
            <span class="price current">${formatPrice(hasDiscount ? product.discount_price : product.price)}</span>
            ${hasDiscount ? `<span class="price was">${formatPrice(product.price)}</span>` : ''}
          </div>
          <div class="stock-status">
            <span class="stock-dot ${!inStock ? 'out' : lowStock ? 'low' : ''}"></span>
            ${!inStock ? 'Out of stock' : lowStock ? `Only ${product.stock} left in stock` : 'In stock'}
          </div>
          <p class="product-desc">${product.description || ''}</p>

          ${sizes.length ? `
          <div class="size-select">
            <label>Size</label>
            <div class="size-options" id="sizeOptions">
              ${sizes.map(s => `<span class="size-chip" data-size="${s}">${s}</span>`).join('')}
            </div>
          </div>` : ''}

          <div class="qty-select">
            <label style="margin-bottom:0;">Qty</label>
            <div class="qty-control">
              <button id="qtyMinus" type="button">&minus;</button>
              <input type="text" id="qtyInput" value="1" readonly>
              <button id="qtyPlus" type="button">+</button>
            </div>
          </div>

          <div class="product-actions">
            <button class="btn btn-block" id="addToCartBtn" ${!inStock ? 'disabled' : ''}>${inStock ? 'Add to Bag' : 'Out of Stock'}</button>
            <a class="btn btn-whatsapp btn-block" id="whatsappBtn" target="_blank" rel="noopener">Order on WhatsApp</a>
          </div>

          <div class="trust-row">
            <span>&#10003; Cash on delivery available</span>
            <span>&#10003; Easy size exchange</span>
          </div>
        </div>
      </div>

      <section class="section" id="reviewsSection">
        <div class="section-heading"><h2>Customer Reviews</h2></div>
        <div class="reviews-summary" id="reviewsSummary"></div>
        <div id="reviewsList"></div>

        <div class="review-form">
          <h3>Write a review</h3>
          <form id="reviewForm">
            <div class="form-row">
              <label>Your name</label>
              <input type="text" name="name" required maxlength="120">
            </div>
            <div class="form-row">
              <label>Rating</label>
              <div class="star-input" id="starInput">${[1,2,3,4,5].map(i => `<svg data-star="${i}" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#6E5036" stroke-width="1.4"><polygon points="12 2 15 9 22 9 16.5 14 18.5 21 12 17 5.5 21 7.5 14 2 9 9 9"/></svg>`).join('')}</div>
              <input type="hidden" name="rating" id="ratingInput" value="0">
            </div>
            <div class="form-row">
              <label>Comment</label>
              <textarea name="comment" maxlength="1000" placeholder="Share your thoughts on fit, fabric, and quality..."></textarea>
            </div>
            <button class="btn" type="submit">Submit Review</button>
            <div class="form-msg" id="reviewMsg"></div>
          </form>
        </div>
      </section>
    `;

    // gallery thumbs
    document.querySelectorAll('.gallery-thumbs img').forEach(thumb => {
      thumb.addEventListener('click', () => {
        document.getElementById('mainImage').src = images[thumb.dataset.idx];
        document.querySelectorAll('.gallery-thumbs img').forEach(t => t.classList.remove('active'));
        thumb.classList.add('active');
      });
    });

    // size selection
    if (sizes.length) {
      document.querySelectorAll('.size-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          document.querySelectorAll('.size-chip').forEach(c => c.classList.remove('selected'));
          chip.classList.add('selected');
          selectedSize = chip.dataset.size;
        });
      });
    }

    // qty controls
    const qtyInput = document.getElementById('qtyInput');
    document.getElementById('qtyMinus').addEventListener('click', () => { qty = Math.max(1, qty - 1); qtyInput.value = qty; });
    document.getElementById('qtyPlus').addEventListener('click', () => { qty = Math.min(Number(product.stock) || 1, qty + 1); qtyInput.value = qty; });

    // add to cart
    document.getElementById('addToCartBtn')?.addEventListener('click', () => {
      if (sizes.length && !selectedSize) { showToast('Please select a size'); return; }
      addToCart({
        product_id: product.id, slug: product.slug, name: product.name,
        image: images[0], price: hasDiscount ? Number(product.discount_price) : Number(product.price),
        size: selectedSize || '-', qty
      });
    });

    // WhatsApp order button
    const waMsg = encodeURIComponent(`Hi! I'd like to order:\n${product.name}${selectedSize ? ` (Size: ${selectedSize})` : ''} x${qty}\nPrice: ${formatPrice(hasDiscount ? product.discount_price : product.price)}\nLink: ${location.href}`);
    const waBtn = document.getElementById('whatsappBtn');
    function updateWaLink() {
      const msg = encodeURIComponent(`Hi! I'd like to order:\n${product.name}${selectedSize ? ` (Size: ${selectedSize})` : ''} x${qty}\nPrice: ${formatPrice(hasDiscount ? product.discount_price : product.price)}\nLink: ${location.href}`);
      waBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`;
    }
    updateWaLink();
    document.querySelectorAll('.size-chip, #qtyPlus, #qtyMinus').forEach(el => el.addEventListener('click', updateWaLink));

    // review form
    document.querySelectorAll('#starInput svg').forEach(star => {
      star.addEventListener('click', () => {
        const val = Number(star.dataset.star);
        document.getElementById('ratingInput').value = val;
        document.querySelectorAll('#starInput svg').forEach(s => {
          s.setAttribute('fill', Number(s.dataset.star) <= val ? '#6E5036' : 'none');
        });
      });
    });

    document.getElementById('reviewForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const rating = Number(document.getElementById('ratingInput').value);
      const msgEl = document.getElementById('reviewMsg');
      if (!rating) { msgEl.textContent = 'Please select a star rating.'; msgEl.className = 'form-msg error'; return; }
      try {
        const result = await apiPost('/reviews', {
          product_id: product.id,
          name: form.name.value,
          rating,
          comment: form.comment.value
        });
        msgEl.textContent = result.message;
        msgEl.className = 'form-msg success';
        form.reset();
        document.getElementById('ratingInput').value = 0;
        document.querySelectorAll('#starInput svg').forEach(s => s.setAttribute('fill', 'none'));
      } catch (err) {
        msgEl.textContent = err.message;
        msgEl.className = 'form-msg error';
      }
    });
  }

  async function loadReviews() {
    try {
      const reviews = await apiGet(`/reviews/${product.id}`);
      const summaryEl = document.getElementById('reviewsSummary');
      const listEl = document.getElementById('reviewsList');
      if (!reviews.length) {
        summaryEl.innerHTML = `<span style="color:var(--color-ink-soft);font-size:0.9rem;">No reviews yet — be the first to share your thoughts.</span>`;
        listEl.innerHTML = '';
        return;
      }
      const avg = (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1);
      summaryEl.innerHTML = `<div style="display:flex;align-items:center;gap:8px;">${renderStars(Math.round(avg), 20)}</div><strong>${avg}</strong> <span style="color:var(--color-ink-soft);font-size:0.88rem;">(${reviews.length} review${reviews.length > 1 ? 's' : ''})</span>`;
      listEl.innerHTML = reviews.map(r => `
        <div class="review-card">
          <div class="review-head">
            <span class="review-name">${r.name}</span>
            <span class="review-date">${new Date(r.created_at).toLocaleDateString()}</span>
          </div>
          <div style="display:flex;gap:2px;margin-bottom:8px;">${renderStars(r.rating, 14)}</div>
          <p class="review-comment">${r.comment || ''}</p>
        </div>
      `).join('');
    } catch (err) { /* fail silently, reviews are non-critical */ }
  }

  async function loadRelated() {
    try {
      const related = await apiGet(`/products/${product.slug}/related`);
      if (!related.length) return;
      document.getElementById('relatedSection').style.display = '';
      document.getElementById('relatedGrid').innerHTML = related.map(productCardHTML).join('');
    } catch (err) { /* non-critical */ }
  }

  init();
})();
