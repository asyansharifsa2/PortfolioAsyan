// components/footer/index.js
import { loadComponent } from '../../js/shared/utils.js';

export async function mountFooter(container, data) {
  if (!container) return;

  await loadComponent(container, './components/footer/footer.html');

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/footer/footer.css';
  document.head.appendChild(link);

  const copyEl = container.querySelector('#footer-copyright');
  if (copyEl && data?.site?.copyright) {
    copyEl.textContent = data.site.copyright;
  }
}
