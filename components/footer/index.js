import { loadComponent } from '../../js/shared/utils.js';

export async function mountFooter(container) {
  if (!container) return;

  // 1. Inject HTML
  await loadComponent(container, './components/footer/footer.html');

  // 2. Load CSS
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/footer/footer.css';
  document.head.appendChild(link);
}
 