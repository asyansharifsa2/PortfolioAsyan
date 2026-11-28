import { getPortfolioData, resolveMediaSrc } from './shared/store.js';

const container = document.getElementById('gallery-container');

async function loadWebProjects() {
  const data = await getPortfolioData();
  const projectFiles = data?.projects?.code || [];

  for (let i = 0; i < projectFiles.length; i++) {
    const p = projectFiles[i];
    const imgSrc = await resolveMediaSrc(p.src);

    const card = document.createElement('div');
    card.className = 'gal-item';
    card.setAttribute('data-title', p.title);
    card.style.animationDelay = `${i * 0.1}s`;
    card.style.width = '360px';

    const img = document.createElement('img');
    img.src = imgSrc;
    img.alt = p.title;
    card.appendChild(img);

    if (p.stack || p.description) {
      const meta = document.createElement('div');
      meta.style.cssText = 'padding:12px 14px;background:#fff;border-top:2px solid #111;text-align:left;';
      if (p.stack) {
        const stackEl = document.createElement('div');
        stackEl.style.cssText = 'font-size:11px;font-weight:800;color:#2563eb;margin-bottom:4px;text-transform:uppercase;letter-spacing:0.5px;';
        stackEl.textContent = p.stack;
        meta.appendChild(stackEl);
      }
      if (p.description) {
        const descEl = document.createElement('div');
        descEl.style.cssText = 'font-size:12px;color:#4b5563;line-height:1.45;';
        descEl.textContent = p.description;
        meta.appendChild(descEl);
      }
      card.appendChild(meta);
    }

    if (p.url) {
      card.onclick = () => window.open(p.url, '_blank', 'noopener,noreferrer');
    }

    container.appendChild(card);
  }
}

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
