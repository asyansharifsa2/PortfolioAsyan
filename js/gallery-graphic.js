import { getPortfolioData, resolveMediaSrc } from './shared/store.js';
import { mountBrandFilterBar, sortItemsByBrandOrder } from './shared/brand-filter.js';
import { layoutJustifiedGrid } from './shared/justified-grid.js';

const container = document.getElementById('gallery-container');
const counterElement = document.getElementById('karya-count');
let currentLayoutItems = [];

function getImageSize(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function renderItems(items) {
  container.innerHTML = '';
  currentLayoutItems = [];
  let validCount = 0;

  const resolvedList = await Promise.all(
    items.map(async (item) => {
      const imgUrl = await resolveMediaSrc(item.src);
      if (!imgUrl) return null;
      const size = await getImageSize(imgUrl);
      if (!size) return null;
      return { item, imgUrl, size };
    })
  );

  const valid = resolvedList.filter(Boolean);
  valid.forEach(({ item, imgUrl, size }, i) => {
    validCount++;
    counterElement.textContent = `${validCount} KARYA`;

    const aspectRatio = size.width / size.height;
    const card = document.createElement('div');
    card.className = 'gal-item';
    const label = item.brandName ? `${item.title} — ${item.brandName}` : item.title;
    card.setAttribute('data-title', label || `Design ${i + 1}`);
    card.style.animationDelay = `${i * 0.03}s`;

    const imgElement = document.createElement('img');
    imgElement.src = imgUrl;
    imgElement.alt = item.title || 'Graphic Design';
    imgElement.loading = 'lazy';
    const scale = (item.imageScale || 100) / 100;
    if (item.fitMode === 'contain' || scale !== 1) {
      imgElement.style.objectFit = 'contain';
      imgElement.style.background = '#ffffff';
    }
    if (scale !== 1) {
      imgElement.style.setProperty('--img-scale', String(scale));
    }

    const caption = [item.title, item.brandName, item.year, item.description].filter(Boolean).join(' • ');
    card.onclick = () => openImg(imgUrl, caption);
    card.appendChild(imgElement);
    container.appendChild(card);

    currentLayoutItems.push({ el: card, ratio: aspectRatio });
  });

  layoutJustifiedGrid(container, currentLayoutItems, { targetHeight: 310, gap: 16 });
}

window.addEventListener('resize', () => {
  layoutJustifiedGrid(container, currentLayoutItems, { targetHeight: 310, gap: 16 });
});

function openImg(src, title) {
  const lb = document.getElementById('lightbox');
  const img = document.getElementById('lb-img');
  img.src = src;
  img.style.display = 'block';
  document.getElementById('lb-caption').textContent = title;
  lb.classList.add('active');
}

function closeLightbox(e) {
  if (e && e.target !== e.currentTarget) return;
  document.getElementById('lightbox').classList.remove('active');
}

function goBackToMainContent() {
  try { sessionStorage.setItem('skipIntro', 'true'); } catch {}
  window.location.assign('./?skipIntro=true#main-content');
}

window.closeLightbox = closeLightbox;
window.goBackToMainContent = goBackToMainContent;

document.addEventListener('DOMContentLoaded', async () => {
  if (window.location.pathname.endsWith('.html')) {
    window.history.replaceState({}, document.title, './graphic-design');
  }
  const data = await getPortfolioData();
  const companies = data?.companies || [];
  const brandOrder = data?.projects?.galleryBrandOrder || [];
  const items = sortItemsByBrandOrder(data?.projects?.graphic || [], companies, brandOrder);
  mountBrandFilterBar(container, items, renderItems, companies, brandOrder);
  await renderItems(items);
});
