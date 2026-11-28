// components/services/index.js
import { loadComponent } from '../../js/shared/utils.js';
import { escapeHtml } from '../../js/shared/store.js';

export async function mountServices(container, data) {
  if (!container) return;

  await loadComponent(container, './components/services/services.html');

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/services/services.css';
  document.head.appendChild(link);

  const impactEl = container.querySelector('#impact-strip');
  const gridEl = container.querySelector('#srv-cards-grid');

  const impacts = data?.impact || [];
  if (impactEl) {
    impactEl.innerHTML = impacts.map(item => `
      <div class="impact-card">
        <div class="impact-metric">${escapeHtml(item.metric)}</div>
        <div class="impact-label">${escapeHtml(item.label)}</div>
        ${item.sub ? `<div class="impact-sub">${escapeHtml(item.sub)}</div>` : ''}
      </div>
    `).join('');
  }

  const services = data?.services || [];
  if (gridEl) {
    gridEl.innerHTML = services.map(srv => `
      <article class="srv-card">
        <div class="srv-icon-box ${escapeHtml(srv.accent || 'blue')}">
          <i class="${escapeHtml(srv.icon || 'fas fa-bolt')}"></i>
        </div>
        <h3 class="srv-card-title">${escapeHtml(srv.title)}</h3>
        <p class="srv-card-desc">${escapeHtml(srv.description)}</p>
      </article>
    `).join('');
  }
}
