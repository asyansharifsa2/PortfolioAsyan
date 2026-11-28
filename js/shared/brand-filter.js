// js/shared/brand-filter.js
// Shared Brand/Client filter bar for all 4 gallery pages (REC-04).

export function mountBrandFilterBar(containerEl, items, onFilterChange) {
  if (!containerEl || !Array.isArray(items) || items.length === 0) return;

  const brands = ['All Brands', ...new Set(items.map(i => i.brandName).filter(Boolean))];
  if (brands.length <= 2) return; // No need if only 1 brand

  let bar = document.getElementById('brand-filter-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'brand-filter-bar';
    bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-start;padding:20px 32px 0;width:100%;';
    containerEl.parentElement.insertBefore(bar, containerEl);
  }

  let activeBrand = 'All Brands';

  const render = () => {
    bar.innerHTML = '';
    brands.forEach(brand => {
      const btn = document.createElement('button');
      const isActive = brand === activeBrand;
      btn.textContent = brand;
      btn.style.cssText = `
        padding:6px 14px;border-radius:999px;font-family:'Poppins',sans-serif;font-size:12px;font-weight:600;
        cursor:pointer;border:1px solid ${isActive ? '#2563eb' : '#e2e8f0'};
        background:${isActive ? '#2563eb' : '#ffffff'};color:${isActive ? '#ffffff' : '#475569'};
        transition:all 0.2s ease;
      `;
      btn.onclick = () => {
        activeBrand = brand;
        render();
        const filtered = brand === 'All Brands' ? items : items.filter(i => i.brandName === brand);
        onFilterChange(filtered);
      };
      bar.appendChild(btn);
    });
  };

  render();
}
