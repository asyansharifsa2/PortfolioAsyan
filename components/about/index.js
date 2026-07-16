import { loadComponent } from '../../js/shared/utils.js';

export async function mountAbout(container) {
  if (!container) return;

  // 1. Inject HTML
  await loadComponent(container, './components/about/about.html');

  // 2. Load CSS
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/about/about.css';
  document.head.appendChild(link);

  // 3. Light CSS-based entrance (no GSAP needed for perf)
  _setupEntranceAnim(container);
}

function _setupEntranceAnim(container) {
  const photoCol = container.querySelector('.about-photo-col');
  const bioCol   = container.querySelector('.about-bio-col');

  if (!photoCol || !bioCol) return;

  // Use IntersectionObserver for smooth entrance — no layout thrash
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
