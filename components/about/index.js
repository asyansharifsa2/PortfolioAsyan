// components/about/index.js
import { loadComponent } from '../../js/shared/utils.js';
import { escapeHtml, resolveMediaSrc } from '../../js/shared/store.js';

export async function mountAbout(container, data) {
  if (!container) return;

  await loadComponent(container, './components/about/about.html');

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/about/about.css';
  document.head.appendChild(link);

  const about = data?.about || {};

  const badgeEl    = container.querySelector('#about-badge');
  const locEl      = container.querySelector('#about-location-tag');
  const headingEl  = container.querySelector('#about-heading');
  const headlineEl = container.querySelector('#about-headline');
  const bioEl      = container.querySelector('#about-bio-text');
  const rolesEl    = container.querySelector('#about-role-pills');
  const photoEl    = container.querySelector('#about-profile-photo');
  const toolsRow   = container.querySelector('#about-tools-row');

  if (badgeEl && about.badge) badgeEl.textContent = about.badge;
  if (locEl && about.locationTag) {
    locEl.innerHTML = `<i class="fas fa-map-marker-alt"></i> ${escapeHtml(about.locationTag)}`;
  }
  if (headingEl && about.heading) headingEl.textContent = about.heading;
  if (headlineEl && about.headline) headlineEl.textContent = about.headline;
  if (bioEl && about.bio) bioEl.textContent = about.bio;

  if (rolesEl && Array.isArray(about.rolePills)) {
    rolesEl.innerHTML = about.rolePills.map(role => `
      <span class="about-role-pill">${escapeHtml(role)}</span>
    `).join('');
  }

  if (photoEl && about.photo) {
    const resolvedPhoto = await resolveMediaSrc(about.photo);
    if (resolvedPhoto) photoEl.src = resolvedPhoto;
    if (about.fullName) photoEl.alt = about.fullName;
  }

  if (toolsRow && Array.isArray(about.tools)) {
    const resolvedIcons = await Promise.all(about.tools.map(t => resolveMediaSrc(t.icon)));
    toolsRow.innerHTML = about.tools.map((tool, i) => `
      <div class="sw-icon-wrapper" title="${escapeHtml(tool.name)}">
        <div class="sw-icon sw-img-icon">
          <img src="${escapeHtml(resolvedIcons[i] || tool.icon)}" alt="${escapeHtml(tool.name)}" />
        </div>
      </div>
    `).join('');
  }

  _setupEntranceAnim(container);
}

function _setupEntranceAnim(container) {
  const photoCol = container.querySelector('.about-photo-col');
  const bioCol   = container.querySelector('.about-bio-col');

  if (!photoCol || !bioCol) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('about-enter-active');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  photoCol.classList.add('about-enter-left');
  bioCol.classList.add('about-enter-right');

  observer.observe(photoCol);
  observer.observe(bioCol);
}
