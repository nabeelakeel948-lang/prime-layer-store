(async function loadFeatured() {
  const grid = document.getElementById('featuredGrid');
  if (!grid) return;
  grid.innerHTML = Array(4).fill(productCardSkeleton()).join('');
  try {
    const products = await apiGet('/products?featured=1');
    if (!products.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><h3>No featured products yet</h3><p>Check back soon, or browse the full collection.</p></div>`;
      return;
    }
    grid.innerHTML = products.slice(0, 8).map(productCardHTML).join('');
  } catch (err) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><h3>Couldn't load products</h3><p>${err.message}</p></div>`;
  }
})();
