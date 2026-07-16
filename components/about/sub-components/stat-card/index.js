import { loadComponent } from '../../../../js/shared/utils.js';

export async function mountStatCards(container) {
  if (!container) return;

  // 1. Inject HTML
  await loadComponent(container, './components/about/sub-components/stat-card/stat-card.html');

  // 2. Load CSS
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/about/sub-components/stat-card/stat-card.css';
  document.head.appendChild(link);
}
