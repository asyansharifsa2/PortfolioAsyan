import { loadComponent } from '../../js/shared/utils.js';

export async function mountSkills(container) {
  if (!container) return;

  // 1. Inject HTML
  await loadComponent(container, './components/skills/skills.html');

  // 2. Load CSS
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/skills/skills.css';
  document.head.appendChild(link);

  // 3. Scroll-reveal animation (lightweight IntersectionObserver)
  _setupEntranceAnim(container);
}

function _setupEntranceAnim(container) {
  const expCard  = container.querySelector('.experience-card');
  const abilCard = container.querySelector('.abilities-card');

  if (!expCard || !abilCard) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('about-enter-active');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  expCard.classList.add('about-enter-left');
  abilCard.classList.add('about-enter-right');

  observer.observe(expCard);
  observer.observe(abilCard);
}
