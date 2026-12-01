// js/shared/brand-filter.js
// Brand Filter Bar + Sub-Project Folder View (so selecting a Brand shows neat project folders first).

export function getEffectiveBrandOrderKeys(companies = [], galleryBrandOrder = []) {
  const validIds = new Set(companies.map(c => c.id));
  const seen = new Set();
  const ordered = [];

  (Array.isArray(galleryBrandOrder) ? galleryBrandOrder : []).forEach(key => {
    if ((key === '__personal__' || validIds.has(key)) && !seen.has(key)) {
      seen.add(key);
      ordered.push(key);
    }
  });

  companies.forEach(c => {
    if (c.id && !seen.has(c.id)) {
      seen.add(c.id);
      ordered.push(c.id);
    }
  });

  if (!seen.has('__personal__')) {
    ordered.push('__personal__');
  }

  return ordered;
}

export function sortItemsByBrandOrder(items = [], companies = [], galleryBrandOrder = []) {
  if (!Array.isArray(items) || !items.length) return [];
  const effectiveKeys = getEffectiveBrandOrderKeys(companies, galleryBrandOrder);
  const keyRank = new Map(effectiveKeys.map((k, idx) => [k, idx]));
  const idToName = new Map(companies.map(c => [c.id, c.company]));
  const nameToId = new Map(companies.map(c => [(c.company || '').trim().toLowerCase(), c.id]));

  const getRank = (item) => {
    if (item.brandId && keyRank.has(item.brandId)) {
      if (idToName.has(item.brandId)) item.brandName = idToName.get(item.brandId);
      return keyRank.get(item.brandId);
    }
    const nm = (item.brandName || '').trim().toLowerCase();
    if (nm && nm !== 'personal' && nameToId.has(nm)) {
      const matchedId = nameToId.get(nm);
      return keyRank.has(matchedId) ? keyRank.get(matchedId) : effectiveKeys.length;
    }
    return keyRank.has('__personal__') ? keyRank.get('__personal__') : effectiveKeys.length;
  };

  return items
    .map((item, idx) => ({ item, idx, rank: getRank(item) }))
    .sort((a, b) => (a.rank - b.rank) || (a.idx - b.idx))
    .map(entry => entry.item);
}

export function getOrderedBrandsForItems(items = [], companies = [], galleryBrandOrder = []) {
  const idToName = new Map(companies.map(c => [c.id, c.company]));

  // Sync each item's displayed brand name with the latest name from Experience/Companies
  items.forEach(item => {
    if (item.brandId && idToName.has(item.brandId)) {
      item.brandName = idToName.get(item.brandId);
    }
  });

  const presentNames = new Set(items.map(i => i.brandName || 'Personal').filter(Boolean));
  const effectiveKeys = getEffectiveBrandOrderKeys(companies, galleryBrandOrder);
  const orderedNames = effectiveKeys
    .map(k => (k === '__personal__' ? 'Personal' : idToName.get(k)))
    .filter(name => name && presentNames.has(name));

  const remaining = [...presentNames].filter(name => !orderedNames.includes(name));
  return ['All Brands', ...new Set([...orderedNames, ...remaining])];
}

export function mountBrandFilterBar(containerEl, items, onFilterChange, companies = [], galleryBrandOrder = []) {
  if (!containerEl || !Array.isArray(items) || items.length === 0) return;

  const brands = getOrderedBrandsForItems(items, companies, galleryBrandOrder);
  if (brands.length <= 2) return;

  let bar = document.getElementById('brand-filter-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'brand-filter-bar';
    bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-start;padding:20px 32px 0;width:100%;';
    containerEl.parentElement.insertBefore(bar, containerEl);
  }

  let folderWrap = document.getElementById('gal-folder-wrap');
  if (!folderWrap) {
    folderWrap = document.createElement('div');
    folderWrap.id = 'gal-folder-wrap';
    containerEl.parentElement.insertBefore(folderWrap, containerEl);
  }

  let activeBrand = 'All Brands';
  let activeFolder = null;

  const openBrand = (brand) => {
    activeBrand = brand;
    activeFolder = null;
    renderBar();

    if (brand === 'All Brands') {
      folderWrap.innerHTML = '';
      containerEl.classList.remove('is-hidden-for-folders');
      onFilterChange(items);
      return;
    }

    const brandItems = items.filter(i => i.brandName === brand);
    const hasSubProjects = brandItems.some(i => i.subProjectName);

    if (!hasSubProjects) {
      folderWrap.innerHTML = '';
      containerEl.classList.remove('is-hidden-for-folders');
      onFilterChange(brandItems);
      return;
    }

    renderFolders(brand, brandItems);
  };

  const renderFolders = (brand, brandItems) => {
    const groups = new Map();
    brandItems.forEach(item => {
      const key = item.subProjectName || 'General / Other';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    });

    containerEl.innerHTML = '';
    containerEl.classList.add('is-hidden-for-folders');
    const counter = document.getElementById('karya-count');
    if (counter) counter.textContent = `${groups.size} PROJECT`;

    folderWrap.innerHTML = `<div class="gal-folder-grid" id="gal-folder-grid"></div>`;
    const grid = folderWrap.querySelector('#gal-folder-grid');

    groups.forEach((groupItems, folderName) => {
      const card = document.createElement('div');
      card.className = 'gal-folder-card';
      card.innerHTML = `
        <div class="gal-folder-top">
          <div class="gal-folder-icon">📁</div>
          <span class="gal-folder-count">${groupItems.length} Karya</span>
        </div>
        <div>
          <div class="gal-folder-title">${folderName}</div>
          <div class="gal-folder-sub">${brand}</div>
        </div>
      `;
      card.onclick = () => {
        activeFolder = folderName;
        folderWrap.innerHTML = `
          <div class="gal-folder-breadcrumb">
            <button type="button" class="gal-folder-back-btn" id="gal-folder-back">← Back to ${brand} Folders</button>
            <span style="font-size:13px;font-weight:700;color:#0f172a;">📁 ${folderName}</span>
          </div>
        `;
        folderWrap.querySelector('#gal-folder-back').onclick = () => renderFolders(brand, brandItems);
        containerEl.classList.remove('is-hidden-for-folders');
        onFilterChange(groupItems);
      };
      grid.appendChild(card);
    });
  };

  const renderBar = () => {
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
      btn.onclick = () => openBrand(brand);
      bar.appendChild(btn);
    });
  };

  renderBar();
}
