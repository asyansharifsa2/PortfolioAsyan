import { getPortfolioData, resolveMediaSrc } from './shared/store.js';
import { layoutJustifiedGrid } from './shared/justified-grid.js';
import { sortItemsByBrandOrder } from './shared/brand-filter.js';

const container = document.getElementById('gallery-container');
let currentLayoutItems = [];

function getImageRatio(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 16 / 10);
    img.onerror = () => resolve(16 / 10);
    img.src = url;
  });
}

async function loadWebProjects() {
  const data = await getPortfolioData();
  const projectFiles = sortItemsByBrandOrder(data?.projects?.code || [], data?.companies || [], data?.projects?.galleryBrandOrder || []);
  container.innerHTML = '';
  currentLayoutItems = [];

  const prepared = await Promise.all(
    projectFiles.map(async (p) => {
      const imgSrc = await resolveMediaSrc(p.src);
      const ratio = imgSrc ? await getImageRatio(imgSrc) : 16 / 10;
      return { p, imgSrc, ratio };
    })
  );

  prepared.forEach(({ p, imgSrc, ratio }, i) => {
    const card = document.createElement('div');
    card.className = 'gal-item';
    const label = p.stack ? `${p.title} — ${p.stack}` : p.title;
    card.setAttribute('data-title', label);
    card.style.animationDelay = `${i * 0.1}s`;

    const img = document.createElement('img');
    img.src = imgSrc;
    img.alt = p.title;
    card.appendChild(img);

    if (p.url) {
      card.onclick = () => window.open(p.url, '_blank', 'noopener,noreferrer');
    }

    container.appendChild(card);
    currentLayoutItems.push({ el: card, ratio });
  });

  layoutJustifiedGrid(container, currentLayoutItems, { targetHeight: 310, gap: 16 });
}

window.addEventListener('resize', () => {
  layoutJustifiedGrid(container, currentLayoutItems, { targetHeight: 310, gap: 16 });
});

function goBackToMainContent() {
  try { sessionStorage.setItem('skipIntro', 'true'); } catch {}
  window.location.assign('./?skipIntro=true#main-content');
}

window.goBackToMainContent = goBackToMainContent;

document.addEventListener('DOMContentLoaded', async () => {
  if (window.location.pathname.endsWith('.html')) {
    window.history.replaceState({}, document.title, './web-projects');
  }
  await loadWebProjects();
});
