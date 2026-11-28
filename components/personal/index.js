// components/personal/index.js
import { loadComponent } from '../../js/shared/utils.js';
import { escapeHtml, resolveMediaSrc } from '../../js/shared/store.js';

export async function mountPersonal(container, data) {
  if (!container) return;

  await loadComponent(container, './components/personal/personal.html');

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/personal/personal.css';
  document.head.appendChild(link);

  const grid = container.querySelector('#pp-bento-grid');
  const photos = data?.personalPhotos || [];
  if (!grid || photos.length === 0) return;

  const resolved = await Promise.all(photos.map(p => resolveMediaSrc(p.src)));

  grid.innerHTML = photos.map((p, idx) => {
    const src = resolved[idx];
    if (!src) return '';
    return `
      <div class="bento-photo-card">
        <img src="${escapeHtml(src)}" alt="${escapeHtml(p.caption || 'Asyan personal photo')}" loading="lazy" />
        <div class="bento-photo-overlay">
          <span class="bento-photo-caption">${escapeHtml(p.caption || '')}</span>
          ${p.tag ? `<span class="bento-photo-tag">${escapeHtml(p.tag)}</span>` : ''}
        </div>
      </div>
    `;
  }).join('');
}
