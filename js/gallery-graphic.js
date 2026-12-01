import { getPortfolioData, resolveMediaSrc } from './shared/store.js';
import { mountBrandFilterBar } from './shared/brand-filter.js';

const container = document.getElementById('gallery-container');
const counterElement = document.getElementById('karya-count');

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
  let validCount = 0;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const imgUrl = await resolveMediaSrc(item.src);
    if (!imgUrl) continue;

    const size = await getImageSize(imgUrl);
    if (size) {
      validCount++;
      counterElement.textContent = `${validCount} KARYA`;

      const card = document.createElement('div');
      card.className = 'gal-item';
      const label = item.brandName ? `${item.title} — ${item.brandName}` : item.title;
      card.setAttribute('data-title', label || `Design ${i + 1}`);

      const baseHeight = 260;
      const aspectRatio = size.width / size.height;

      card.style.height = `${baseHeight}px`;
      card.style.width = `${Math.round(baseHeight * aspectRatio)}px`;
      card.style.flexGrow = aspectRatio;
      card.style.animationDelay = `${i * 0.03}s`;

      const imgElement = document.createElement('img');
      imgElement.src = imgUrl;
      imgElement.alt = item.title || 'Graphic Design';
      imgElement.loading = 'lazy';
      const scale = (item.imageScale || 100) / 100;
      if (item.fitMode === 'contain' || scale !== 1) {
        imgElement.style.objectFit = item.fitMode === 'contain' ? 'contain' : 'cover';
        imgElement.style.background = item.fitMode === 'contain' ? '#ffffff' : '';
      }
      if (scale !== 1) {
        imgElement.style.setProperty('--img-scale', String(scale));
      }

      const caption = [item.title, item.brandName, item.year, item.description].filter(Boolean).join(' • ');
      card.onclick = () => openImg(imgUrl, caption);
      card.appendChild(imgElement);
      container.appendChild(card);
    }
  }
}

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
  const items = data?.projects?.graphic || [];
  mountBrandFilterBar(container, items, renderItems);
  await renderItems(items);
});
