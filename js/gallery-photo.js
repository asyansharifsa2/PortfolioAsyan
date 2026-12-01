import { getPortfolioData, resolveMediaSrc } from './shared/store.js';
import { mountBrandFilterBar, sortItemsByBrandOrder } from './shared/brand-filter.js';
import { layoutJustifiedGrid } from './shared/justified-grid.js';

const container = document.getElementById('gallery-container');
const counterElement = document.getElementById('karya-count');
let currentLayoutItems = [];

function getMediaRatio(url, isVideo) {
  return new Promise((resolve) => {
    if (isVideo) {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.onloadedmetadata = () => resolve(v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : 16 / 9);
      v.onerror = () => resolve(16 / 9);
      v.src = url;
    } else {
      const img = new Image();
      img.onload = () => resolve(img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 4 / 3);
      img.onerror = () => resolve(null);
      img.src = url;
    }
  });
}

async function renderItems(items) {
  container.innerHTML = '';
  currentLayoutItems = [];

  const prepared = await Promise.all(
    items.map(async (item) => {
      const mediaUrl = await resolveMediaSrc(item.src);
      if (!mediaUrl) return null;
      const isVideo = item.mediaType === 'video' || /\.(mov|mp4|webm)$/i.test(item.src);
      const ratio = await getMediaRatio(mediaUrl, isVideo);
      if (!ratio) return null;
      return { item, mediaUrl, isVideo, ratio };
    })
  );

  const valid = prepared.filter(Boolean);
  valid.forEach(({ item, mediaUrl, isVideo, ratio }, i) => {
    const label = item.brandName ? `${item.title} — ${item.brandName}` : item.title;
    const caption = [item.title, item.brandName, item.year, item.description].filter(Boolean).join(' • ');

    const card = document.createElement('div');
    card.className = 'gal-item';
    card.setAttribute('data-title', label || `Photo ${i + 1}`);
    card.style.animationDelay = `${i * 0.04}s`;

    if (isVideo) {
      const vid = document.createElement('video');
      vid.src = mediaUrl;
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.preload = 'metadata';
      card.appendChild(vid);
      card.onmouseenter = () => vid.play().catch(() => {});
      card.onmouseleave = () => vid.pause();
      card.onclick = () => openMedia(mediaUrl, caption, 'video');
    } else {
      const img = document.createElement('img');
      img.src = mediaUrl;
      img.alt = item.title || 'Photography';
      img.loading = 'lazy';
      card.appendChild(img);
      card.onclick = () => openMedia(mediaUrl, caption, 'image');
    }

    container.appendChild(card);
    counterElement.textContent = `${i + 1} KARYA`;
    currentLayoutItems.push({ el: card, ratio });
  });

  layoutJustifiedGrid(container, currentLayoutItems, { targetHeight: 310, gap: 16 });
}

window.addEventListener('resize', () => {
  layoutJustifiedGrid(container, currentLayoutItems, { targetHeight: 310, gap: 16 });
});

function openMedia(src, title, type) {
  const lb = document.getElementById('lightbox');
  const img = document.getElementById('lb-img');
  const vid = document.getElementById('lb-video');

  if (type === 'video') {
    img.style.display = 'none';
    vid.style.display = 'block';
    vid.src = src;
    vid.muted = false;
    vid.volume = 1.0;
    vid.play().catch(() => {});
  } else {
    vid.style.display = 'none';
    vid.pause();
    img.style.display = 'block';
    img.src = src;
  }
  document.getElementById('lb-caption').textContent = title;
  lb.classList.add('active');
}

function closeLightbox(e) {
  if (e && e.target !== e.currentTarget) return;
  document.getElementById('lightbox').classList.remove('active');
  document.getElementById('lb-video').pause();
}

function goBackToMainContent() {
  try { sessionStorage.setItem('skipIntro', 'true'); } catch {}
  window.location.assign('./?skipIntro=true#main-content');
}

window.closeLightbox = closeLightbox;
window.goBackToMainContent = goBackToMainContent;

document.addEventListener('DOMContentLoaded', async () => {
  if (window.location.pathname.endsWith('.html')) {
    window.history.replaceState({}, document.title, './photography');
  }
  const data = await getPortfolioData();
  const companies = data?.companies || [];
  const brandOrder = data?.projects?.galleryBrandOrder || [];
  const items = sortItemsByBrandOrder(data?.projects?.photo || [], companies, brandOrder);
  mountBrandFilterBar(container, items, renderItems, companies, brandOrder);
  await renderItems(items);
});
