import { loadComponent } from '../../../../js/shared/utils.js';

export async function mountSkillCards(container) {
  if (!container) return;

  // 1. Inject HTML
  await loadComponent(container, './components/skills/sub-components/skill-card/skill-card.html');

  // 2. Load CSS
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/skills/sub-components/skill-card/skill-card.css';
  document.head.appendChild(link);
}
