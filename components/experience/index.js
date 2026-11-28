// components/experience/index.js
import { loadComponent } from '../../js/shared/utils.js';
import { escapeHtml, resolveMediaSrc } from '../../js/shared/store.js';

const FALLBACK_COLORS = ['#2563eb', '#ec4899', '#10b981', '#f59e0b', '#7c3aed'];

function getInitials(name = '') {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'CO';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export async function mountExperience(container, data) {
  if (!container) return;

  await loadComponent(container, './components/experience/experience.html');

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/experience/experience.css';
  document.head.appendChild(link);

  const strip = container.querySelector('#exp-logo-strip');
  const grid = container.querySelector('#exp-cards-grid');
  if (!grid) return;

  const companies = data?.companies || [];
  if (companies.length === 0) {
    if (strip) strip.innerHTML = '';
    grid.innerHTML = `<p style="color:var(--text-muted);font-size:14px;">No company or experience entries yet. Add them in Admin CMS.</p>`;
    return;
  }

  const resolvedLogos = await Promise.all(companies.map(c => resolveMediaSrc(c.logo)));

  if (strip) {
    strip.innerHTML = companies.map((item, idx) => {
      const logoUrl = resolvedLogos[idx];
      const color = FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
      const iconHtml = logoUrl
        ? `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(item.company)}" />`
        : `<span style="background:${color};width:100%;height:100%;display:flex;align-items:center;justify-content:center;">${escapeHtml(getInitials(item.company))}</span>`;
      return `
        <div class="exp-strip-chip">
          <span class="exp-strip-icon">${iconHtml}</span>
          <span>${escapeHtml(item.company)}</span>
        </div>
      `;
    }).join('');
  }

  grid.innerHTML = companies.map((item, idx) => {
    const logoUrl = resolvedLogos[idx];
    const color = FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
    const logoHtml = logoUrl
      ? `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(item.company)} logo" loading="lazy" />`
      : `<div class="exp-logo-fallback" style="background:${color};">${escapeHtml(getInitials(item.company))}</div>`;

    return `
      <article class="exp-company-card">
        <div class="exp-card-top">
          <div class="exp-logo-box">${logoHtml}</div>
          <span class="exp-type-badge" data-type="${escapeHtml(item.type || 'Company')}">${escapeHtml(item.type || 'Company')}</span>
        </div>
        <div>
          <h3 class="exp-role">${escapeHtml(item.role)}</h3>
          <div class="exp-company-name">${escapeHtml(item.company)}</div>
          ${item.period ? `<div class="exp-period"><i class="far fa-calendar-alt"></i> ${escapeHtml(item.period)}</div>` : ''}
        </div>
        ${item.description ? `<p class="exp-desc">${escapeHtml(item.description)}</p>` : ''}
      </article>
    `;
  }).join('');
}
