import { getPortfolioData, resolveMediaSrc } from './shared/store.js';
import { layoutJustifiedGrid } from './shared/justified-grid.js';

const container = document.getElementById('gallery-container');
const counterElement = document.getElementById('karya-count');
const filterTabs = document.getElementById('filter-tabs');
const emptyState = document.getElementById('empty-state');
let currentLayoutItems = [];

function getVideoRatio(url) {
  return new Promise((resolve) => {
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.onloadedmetadata = () => resolve(v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : 16 / 9);
    v.onerror = () => resolve(16 / 9);
    v.src = url;
  });
}

const DEFAULT_CATEGORIES = [
  'Motion Graphics & Animation',
  'Brand Content & Segments',
  'Long-Form Edits',
  'Reels & Short-Form',
  'AI Edit (AI-Assisted & Generative Workflows)'
];

let CATEGORIES = ['All', ...DEFAULT_CATEGORIES];

let activeCategory = 'All';
let activeBrand = 'All Brands';
let allVideos = [];

function renderFilterTabs() {
  filterTabs.innerHTML = '';

  // 1. Focus on Brands as primary pills (matching Graphic & Photo galleries)
  const brands = ['All Brands', ...new Set(allVideos.map(v => v.brandName).filter(Boolean))];
  brands.forEach(brand => {
    const btn = document.createElement('button');
    btn.className = 'filter-btn' + (brand === activeBrand ? ' active' : '');
    btn.textContent = brand;
    btn.onclick = () => {
      activeBrand = brand;
      renderFilterTabs();
      renderGallery();
    };
    filterTabs.appendChild(btn);
  });

  // 2. Editing Style / Category as a clean dropdown pill on the far right
  const cats = CATEGORIES.filter(c => c !== 'All');
  if (cats.length > 0) {
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'filter-btn' + (activeCategory !== 'All' ? ' active' : '');
    trigger.style.marginLeft = 'auto';
    trigger.innerHTML = `${activeCategory === 'All' ? 'Style: All' : activeCategory} <span style="margin-left:4px;font-size:10px;">▾</span>`;

    let menu = document.getElementById('video-cat-menu');
    if (!menu) {
      menu = document.createElement('div');
      menu.id = 'video-cat-menu';
      menu.style.cssText = 'position:fixed;display:none;min-width:240px;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:6px;box-shadow:0 12px 28px rgba(15,23,42,0.12);z-index:500;';
      document.body.appendChild(menu);
    }

    const closeMenu = () => { menu.style.display = 'none'; };

    trigger.onclick = (e) => {
      e.stopPropagation();
      if (menu.style.display === 'block') {
        closeMenu();
        return;
      }
      const rect = trigger.getBoundingClientRect();
      menu.style.top = `${rect.bottom + 8}px`;
      menu.style.left = `${Math.min(rect.left, window.innerWidth - 260)}px`;
      menu.innerHTML = '';
      CATEGORIES.forEach(cat => {
        const opt = document.createElement('button');
        opt.type = 'button';
        const selected = cat === activeCategory;
        opt.textContent = cat === 'All' ? 'All Styles' : cat;
        opt.style.cssText = `
          display:block;width:100%;text-align:left;padding:8px 12px;border:none;border-radius:10px;
          font-family:'Poppins',sans-serif;font-size:12px;font-weight:${selected ? '700' : '500'};
          background:${selected ? '#eff6ff' : 'transparent'};color:${selected ? '#2563eb' : '#334155'};
          cursor:pointer;transition:background 0.15s ease;
        `;
        opt.onmouseenter = () => { if (!selected) opt.style.background = '#f8fafc'; };
        opt.onmouseleave = () => { if (!selected) opt.style.background = 'transparent'; };
        opt.onclick = () => {
          activeCategory = cat;
          closeMenu();
          renderFilterTabs();
          renderGallery();
        };
        menu.appendChild(opt);
      });
      menu.style.display = 'block';
      setTimeout(() => document.addEventListener('click', closeMenu, { once: true }), 0);
    };

    filterTabs.appendChild(trigger);
  }
}

async function renderGallery() {
  const filtered = allVideos.filter(item => {
    const catOk = activeCategory === 'All' || item.category === activeCategory;
    const brandOk = activeBrand === 'All Brands' || item.brandName === activeBrand;
    return catOk && brandOk;
  });

  container.innerHTML = '';
  currentLayoutItems = [];
  counterElement.textContent = `${filtered.length} KARYA`;

  if (!filtered.length) {
    emptyState.classList.add('active');
    return;
  }

  emptyState.classList.remove('active');

  const prepared = await Promise.all(
    filtered.map(async (item) => {
      if (item.type === 'youtube' && item.youtubeId) {
        return { item, vidUrl: null, ratio: 16 / 9 };
      }
      const vidUrl = await resolveMediaSrc(item.src);
      const ratio = vidUrl ? await getVideoRatio(vidUrl) : 16 / 9;
      return { item, vidUrl, ratio };
    })
  );

  prepared.forEach(({ item, vidUrl, ratio }, index) => {
    const card = document.createElement('div');
    card.className = 'gal-item';
    const label = item.brandName ? `${item.title} — ${item.brandName}` : item.title;
    const caption = [item.title, item.brandName, item.year, item.description].filter(Boolean).join(' • ');
    card.setAttribute('data-title', label);
    card.style.animationDelay = `${index * 0.05}s`;

    if (item.type === 'youtube' && item.youtubeId) {
      const imgElement = document.createElement('img');
      imgElement.src = `https://img.youtube.com/vi/${item.youtubeId}/maxresdefault.jpg`;
      imgElement.alt = item.title;

      const playIcon = document.createElement('div');
      playIcon.className = 'play-icon yt-icon';

      card.onclick = () => openYouTube(item.youtubeId, caption);
      card.appendChild(imgElement);
      card.appendChild(playIcon);
    } else {
      const vidElement = document.createElement('video');
      vidElement.src = vidUrl;
      vidElement.muted = true;
      vidElement.loop = true;
      vidElement.playsInline = true;
      vidElement.preload = 'metadata';

      vidElement.addEventListener('loadedmetadata', () => {
        if (vidElement.duration && !isNaN(vidElement.duration)) {
          vidElement.currentTime = vidElement.duration * 0.4;
        }
      });

      card.onmouseenter = () => vidElement.play().catch(() => {});
      card.onmouseleave = () => {
        vidElement.pause();
        if (vidElement.duration && !isNaN(vidElement.duration)) {
          vidElement.currentTime = vidElement.duration * 0.4;
        }
      };

      card.onclick = () => openLocalVideo(vidUrl, caption);

      const playIcon = document.createElement('div');
      playIcon.className = 'play-icon';

      card.appendChild(vidElement);
      card.appendChild(playIcon);
    }

    container.appendChild(card);
    currentLayoutItems.push({ el: card, ratio });
  });

  layoutJustifiedGrid(container, currentLayoutItems, { targetHeight: 310, gap: 16 });
}

window.addEventListener('resize', () => {
  layoutJustifiedGrid(container, currentLayoutItems, { targetHeight: 310, gap: 16 });
});

function openLocalVideo(src, title) {
  const lb = document.getElementById('lightbox');
  const video = document.getElementById('lb-video');
  const iframe = document.getElementById('lb-iframe');

  iframe.style.display = 'none';
  video.pause();
  video.currentTime = 0;
  video.setAttribute('playsinline', '');
  video.muted = false;
  video.volume = 1.0;
  video.src = src;
  video.style.display = 'block';

  document.getElementById('lb-caption').textContent = title;
  lb.classList.add('active');
  video.load();
  setTimeout(() => video.play().catch(() => {}), 100);
}

function openYouTube(id, title) {
  const lb = document.getElementById('lightbox');
  const video = document.getElementById('lb-video');
  const iframe = document.getElementById('lb-iframe');

  video.style.display = 'none';
  video.pause();
  iframe.src = `https://www.youtube.com/embed/${id}?autoplay=1`;
  iframe.style.display = 'block';

  document.getElementById('lb-caption').textContent = title;
  lb.classList.add('active');
}

function closeLightbox(e) {
  if (e && e.target !== e.currentTarget) return;
  const lb = document.getElementById('lightbox');
  const video = document.getElementById('lb-video');
  const iframe = document.getElementById('lb-iframe');

  lb.classList.remove('active');
  video.pause();
  video.src = '';
  iframe.src = '';
}

function goBackToMainContent() {
  try { sessionStorage.setItem('skipIntro', 'true'); } catch {}
  window.location.assign('./?skipIntro=true#main-content');
}

window.closeLightbox = closeLightbox;
window.goBackToMainContent = goBackToMainContent;

document.addEventListener('DOMContentLoaded', async () => {
  if (window.location.pathname.endsWith('.html')) {
    window.history.replaceState({}, document.title, './video-motion');
  }
  const data = await getPortfolioData();
  allVideos = data?.projects?.video || [];
  const customCats = Array.isArray(data?.projects?.videoCategories) && data.projects.videoCategories.length
    ? data.projects.videoCategories
    : DEFAULT_CATEGORIES;
  CATEGORIES = ['All', ...new Set(customCats)];
  renderFilterTabs();
  renderGallery();
});
