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

function getRelatedProjects(projectsObj = {}, company) {
  const categories = [
    { key: 'graphic', label: 'Graphic Design', route: './graphic-design' },
    { key: 'video',   label: 'Video & Motion', route: './video-motion' },
    { key: 'photo',   label: 'Photography',    route: './photography' },
    { key: 'code',    label: 'Code & Vibe',    route: './web-projects' }
  ];
  const subIds = new Set((company.subProjects || []).map(sp => sp.id));
  const matched = [];
  categories.forEach(cat => {
    const list = projectsObj[cat.key] || [];
    list.forEach(item => {
      if (
        (item.brandId && item.brandId === company.id) ||
        (item.brandName && item.brandName.toLowerCase() === company.company.toLowerCase()) ||
        (item.subProjectId && subIds.has(item.subProjectId))
      ) {
        matched.push({ ...item, catLabel: cat.label, route: cat.route, catKey: cat.key });
      }
    });
  });
  return matched;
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
  const modal = container.querySelector('#exp-modal');
  const modalBody = container.querySelector('#exp-modal-body');
  const modalBgPerson = container.querySelector('#exp-modal-bg-person');
  const modalClose = container.querySelector('#exp-modal-close');
  if (modal && modal.parentElement !== document.body) {
    document.body.appendChild(modal);
  }
  if (!grid) return;

  const companies = data?.companies || [];
  if (companies.length === 0) {
    if (strip) strip.innerHTML = '';
    grid.innerHTML = `<p style="color:var(--text-muted);font-size:14px;">No company or experience entries yet. Add them in Studio Admin.</p>`;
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
        <div class="exp-strip-chip" data-exp-idx="${idx}" style="cursor:pointer;">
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
    const related = getRelatedProjects(data?.projects, item);
    const subCount = (item.subProjects || []).length;
    const countParts = [];
    if (subCount > 0) countParts.push(`${subCount} ${subCount === 1 ? 'Sub-Project' : 'Sub-Projects'}`);
    countParts.push(`${related.length} ${related.length === 1 ? 'Work' : 'Works'}`);
    const shortSummary = item.summary || item.description || '';

    return `
      <article class="exp-company-card" data-exp-idx="${idx}" tabindex="0" role="button">
        <div class="exp-card-top">
          <div class="exp-logo-box">${logoHtml}</div>
          <span class="exp-type-badge" data-type="${escapeHtml(item.type || 'Company')}">${escapeHtml(item.type || 'Company')}</span>
        </div>
        <div>
          <h3 class="exp-role">${escapeHtml(item.company)}</h3>
          <div class="exp-company-name">${escapeHtml(item.role)}</div>
          ${item.period ? `<div class="exp-period"><i class="far fa-calendar-alt"></i> ${escapeHtml(item.period)}</div>` : ''}
        </div>
        ${shortSummary ? `<p class="exp-desc">${escapeHtml(shortSummary)}</p>` : ''}
        <div class="exp-card-footer">
          <span>View Details ↗</span>
          <span class="exp-card-counts">${countParts.join(' • ')}</span>
        </div>
      </article>
    `;
  }).join('');

  const openModal = async (idx) => {
    const item = companies[idx];
    if (!item || !modal || !modalBody) return;

    const logoUrl = resolvedLogos[idx];
    const color = FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
    const logoHtml = logoUrl
      ? `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(item.company)}" />`
      : `<div class="exp-logo-fallback" style="background:${color};">${escapeHtml(getInitials(item.company))}</div>`;

    const related = getRelatedProjects(data?.projects, item).slice(0, 8);
    const resolvedProjSrcs = await Promise.all(related.map(r => resolveMediaSrc(r.src)));
    const photos = item.photos || [];
    const resolvedPhotos = await Promise.all(photos.map(p => resolveMediaSrc(p)));

    if (modalBgPerson) {
      const bgPersonSrc = item.bgPhoto ? await resolveMediaSrc(item.bgPhoto) : '';
      if (bgPersonSrc) {
        modalBgPerson.src = bgPersonSrc;
        modalBgPerson.style.display = 'block';
        modalBgPerson.style.setProperty('--exp-bg-opacity', String((item.bgPhotoOpacity ?? 30) / 100));
      } else {
        modalBgPerson.style.display = 'none';
        modalBgPerson.src = '';
      }
    }

    const highlightsHtml = Array.isArray(item.highlights) && item.highlights.length
      ? item.highlights.map(h => `<span class="exp-meta-pill">${escapeHtml(h)}</span>`).join('')
      : '';

    const soc = item.socials || {};
    const socialLinks = [
      soc.website   ? `<a href="${escapeHtml(soc.website)}" target="_blank" rel="noopener noreferrer" class="exp-social-pill web"><i class="fas fa-globe"></i> Website</a>` : '',
      soc.instagram ? `<a href="${escapeHtml(soc.instagram)}" target="_blank" rel="noopener noreferrer" class="exp-social-pill ig"><i class="fab fa-instagram"></i> Instagram</a>` : '',
      soc.tiktok    ? `<a href="${escapeHtml(soc.tiktok)}" target="_blank" rel="noopener noreferrer" class="exp-social-pill tt"><i class="fab fa-tiktok"></i> TikTok</a>` : '',
      soc.youtube   ? `<a href="${escapeHtml(soc.youtube)}" target="_blank" rel="noopener noreferrer" class="exp-social-pill yt"><i class="fab fa-youtube"></i> YouTube</a>` : ''
    ].filter(Boolean).join('');
    const socialsHtml = socialLinks ? `<div class="exp-modal-socials">${socialLinks}</div>` : '';

    const photosHtml = resolvedPhotos.filter(Boolean).length
      ? `
        <div class="exp-modal-section-title">Experience Photos</div>
        <div class="exp-modal-photos-grid">
          ${resolvedPhotos.filter(Boolean).map(src => `<img class="exp-modal-photo" src="${escapeHtml(src)}" alt="${escapeHtml(item.company)} photo" loading="lazy" />`).join('')}
        </div>
      `
      : '';

    const subProjs = item.subProjects || [];
    const resolvedSubCovers = await Promise.all(subProjs.map(sp => resolveMediaSrc(sp.cover)));
    const allRelated = getRelatedProjects(data?.projects, item);
    const subProjectsHtml = subProjs.length
      ? `
        <div class="exp-modal-section-title">Projects &amp; Initiatives (${subProjs.length})</div>
        <div class="exp-subproj-grid">
          ${subProjs.map((sp, sIdx) => {
            const subWorksCount = allRelated.filter(r => r.subProjectId === sp.id).length;
            return `
            <div class="exp-subproj-card">
              ${resolvedSubCovers[sIdx] ? `<img class="exp-subproj-cover" src="${escapeHtml(resolvedSubCovers[sIdx])}" alt="${escapeHtml(sp.title)}" loading="lazy" />` : ''}
              <div class="exp-subproj-head">
                <span class="exp-subproj-title">${escapeHtml(sp.title)}</span>
                ${sp.year ? `<span class="exp-subproj-year">${escapeHtml(sp.year)}</span>` : ''}
              </div>
              ${sp.role ? `<div class="exp-subproj-role">${escapeHtml(sp.role)}</div>` : ''}
              ${sp.description ? `<p class="exp-subproj-desc">${escapeHtml(sp.description)}</p>` : ''}
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:auto;">
                ${subWorksCount > 0 ? `<button type="button" class="exp-subproj-filter-btn" data-sub-filter="${escapeHtml(sp.id)}" style="border:none;background:#eff6ff;color:#2563eb;font-size:11px;font-weight:700;padding:4px 9px;border-radius:999px;cursor:pointer;">${subWorksCount} Works ▾</button>` : '<span></span>'}
                ${sp.link ? `<a href="${escapeHtml(sp.link)}" target="_blank" rel="noopener noreferrer" class="exp-subproj-link">Open ↗</a>` : ''}
              </div>
            </div>
          `;
          }).join('')}
        </div>
      `
      : '';

    const collageHtml = related.length
      ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div class="exp-modal-section-title" id="exp-collage-heading">Related Projects Collage (${related.length})</div>
          <button type="button" id="exp-collage-reset" style="display:none;border:1px solid #cbd5e1;background:#fff;color:#334155;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;cursor:pointer;">Show All Works</button>
        </div>
        <div class="exp-collage-grid">
          ${related.map((proj, pIdx) => {
            const pSrc = resolvedProjSrcs[pIdx];
            const isVid = proj.catKey === 'video' || proj.mediaType === 'video' || /\.(mp4|mov|webm)$/i.test(proj.src || '');
            let mediaTag = '';
            if (proj.type === 'youtube' && proj.youtubeId) {
              mediaTag = `<img src="https://img.youtube.com/vi/${escapeHtml(proj.youtubeId)}/hqdefault.jpg" alt="${escapeHtml(proj.title)}" loading="lazy" />`;
            } else if (isVid && pSrc) {
              mediaTag = `<video src="${escapeHtml(pSrc)}" muted playsinline preload="metadata"></video>`;
            } else if (pSrc) {
              mediaTag = `<img src="${escapeHtml(pSrc)}" alt="${escapeHtml(proj.title)}" loading="lazy" />`;
            }
            return `
              <a href="${escapeHtml(proj.route)}" class="exp-collage-item" data-sub-id="${escapeHtml(proj.subProjectId || '')}" title="${escapeHtml(proj.title)}">
                ${mediaTag}
                <div class="exp-collage-label">${escapeHtml(proj.title)}</div>
              </a>
            `;
          }).join('')}
        </div>
      `
      : '';

    modalBody.innerHTML = `
      <div class="exp-modal-head">
        <div class="exp-logo-box">${logoHtml}</div>
        <div>
          <h3 id="exp-modal-title" class="exp-role" style="font-size:21px;">${escapeHtml(item.company)}</h3>
          <div class="exp-company-name">${escapeHtml(item.role)}</div>
        </div>
      </div>

      <div class="exp-modal-meta-row">
        <span class="exp-type-badge" data-type="${escapeHtml(item.type || 'Company')}">${escapeHtml(item.type || 'Company')}</span>
        ${item.period ? `<span class="exp-meta-pill"><i class="far fa-calendar-alt"></i> ${escapeHtml(item.period)}</span>` : ''}
        ${item.location ? `<span class="exp-meta-pill"><i class="fas fa-map-marker-alt"></i> ${escapeHtml(item.location)}</span>` : ''}
        ${highlightsHtml}
      </div>

      ${socialsHtml}

      <div class="exp-modal-section-title">About This Experience</div>
      <p class="exp-desc" style="font-size:14.5px;">${escapeHtml(item.description || item.summary || '')}</p>

      ${photosHtml}
      ${subProjectsHtml}
      ${collageHtml}
    `;

    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('exp-modal-open');
    document.body.classList.add('exp-modal-open');

    // Sub-project collage filter handlers
    const resetBtn = modalBody.querySelector('#exp-collage-reset');
    const collageHeading = modalBody.querySelector('#exp-collage-heading');
    const collageItems = modalBody.querySelectorAll('.exp-collage-item');
    modalBody.querySelectorAll('[data-sub-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        const subId = btn.dataset.subFilter;
        let shown = 0;
        collageItems.forEach(el => {
          const match = el.dataset.subId === subId;
          el.style.display = match ? 'block' : 'none';
          if (match) shown++;
        });
        if (collageHeading) collageHeading.textContent = `Filtered Works (${shown})`;
        if (resetBtn) resetBtn.style.display = 'inline-block';
      });
    });
    resetBtn?.addEventListener('click', () => {
      collageItems.forEach(el => { el.style.display = 'block'; });
      if (collageHeading) collageHeading.textContent = `Related Projects Collage (${collageItems.length})`;
      resetBtn.style.display = 'none';
    });
  };

  const closeModal = () => {
    if (!modal) return;
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('exp-modal-open');
    document.body.classList.remove('exp-modal-open');
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal?.classList.contains('active')) {
      closeModal();
    }
  });

  container.querySelectorAll('[data-exp-idx]').forEach(el => {
    const idx = Number(el.dataset.expIdx);
    el.addEventListener('click', () => openModal(idx));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openModal(idx);
      }
    });
  });

  modalClose?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
}
