(function () {
  const params = new URLSearchParams(location.search);
  const cat = params.get('cat') || '';
  const search = params.get('search') || '';

  const titles = { men: 'Men', women: 'Women', 'new-arrivals': 'New Arrivals', '': 'All Products' };
  document.getElementById('catTitle').textContent = search ? `Results for "${search}"` : titles[cat] || 'All Products';
  document.getElementById('pageTitle').textContent = `${titles[cat] || 'Shop'} — Prime Layer Store`;

  document.querySelectorAll('.filter-chip').forEach(chip => {
    const chipCat = chip.dataset.cat;
    chip.href = chipCat ? `/category.html?cat=${chipCat}` : '/category.html';
    if (chipCat === cat) chip.classList.add('active');
  });

  async function load() {
    const grid = document.getElementById('productGrid');
    grid.innerHTML = Array(8).fill(productCardSkeleton()).join('');
    try {
      const qs = new URLSearchParams();
      if (cat) qs.set('category', cat);
      if (search) qs.set('search', search);
      const products = await apiGet(`/products?${qs.toString()}`);
      if (!products.length) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><h3>No products found</h3><p>Try a different category or search term.</p></div>`;
        return;
      }
      grid.innerHTML = products.map(productCardHTML).join('');
    } catch (err) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><h3>Couldn't load products</h3><p>${err.message}</p></div>`;
    }
  }

  load();
})();
