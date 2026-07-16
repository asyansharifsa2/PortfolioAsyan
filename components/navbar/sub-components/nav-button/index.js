import { loadComponent } from '../../../../js/shared/utils.js';

export async function mountNavButton(container) {
  if (!container) return;

  // 1. Inject HTML
  await loadComponent(container, './components/navbar/sub-components/nav-button/nav-button.html');

  // 2. Load CSS
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/navbar/sub-components/nav-button/nav-button.css';
  document.head.appendChild(link);

  // 3. Tambahkan custom logic jika perlu
  const btn = container.querySelector('#nav-btn-contact');
  if (btn) {
    btn.addEventListener('click', () => {
      console.log('Contact me button clicked');
    });
  }
}
