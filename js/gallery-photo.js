import { getPortfolioData, resolveMediaSrc } from './shared/store.js';
import { mountBrandFilterBar } from './shared/brand-filter.js';

const container = document.getElementById('gallery-container');
const counterElement = document.getElementById('karya-count');

async function renderItems(items) {
  container.innerHTML = '';
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const mediaUrl = await resolveMediaSrc(item.src);
    if (!mediaUrl) continue;

    const isVideo = item.mediaType === 'video' || /\.(mov|mp4|webm)$/i.test(item.src);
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
      img.onload = () => {
        if (img.naturalHeight > img.naturalWidth * 1.25) {
          card.classList.add('span-tall');
        } else if (img.naturalWidth > img.naturalHeight * 1.65) {
          card.classList.add('span-wide');
        }
      };
      card.appendChild(img);
      card.onclick = () => openMedia(mediaUrl, caption, 'image');
    }

    container.appendChild(card);
    counterElement.textContent = `${i + 1} KARYA`;
  }
}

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
  const items = data?.projects?.photo || [];
  mountBrandFilterBar(container, items, renderItems);
  await renderItems(items);
});
