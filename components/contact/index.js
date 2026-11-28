// components/contact/index.js
import { loadComponent } from '../../js/shared/utils.js';
import { escapeHtml } from '../../js/shared/store.js';
import { mountContactForm } from './sub-components/contact-form/index.js';

export async function mountContact(container, data) {
  if (!container) return;

  await loadComponent(container, './components/contact/contact.html');

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/contact/contact.css';
  document.head.appendChild(link);

  const contact = data?.contact || {};
  const badgeEl = container.querySelector('#contact-badge');
  const headEl  = container.querySelector('#contact-headline');
  const descEl  = container.querySelector('#contact-desc');
  const emailEl = container.querySelector('#contact-email');
  const locEl   = container.querySelector('#contact-location');
  const socEl   = container.querySelector('#contact-socials');

  if (badgeEl && contact.badge) badgeEl.textContent = contact.badge;
  if (headEl && contact.headline) headEl.textContent = contact.headline;
  if (descEl && contact.description) descEl.textContent = contact.description;
  if (emailEl && contact.email) emailEl.textContent = contact.email;
  if (locEl && contact.location) locEl.textContent = contact.location;

  if (socEl && Array.isArray(contact.socials)) {
    socEl.innerHTML = contact.socials.map(s => `
      <a href="${escapeHtml(s.url)}"
         target="_blank"
         rel="noopener noreferrer"
         aria-label="${escapeHtml(s.platform)}"
         title="${escapeHtml(s.platform)}"
         class="social-icon-btn ${escapeHtml(s.colorClass || 'black-bg')}">
        <i class="${escapeHtml(s.icon)}"></i>
      </a>
    `).join('');
  }

  const formContainer = container.querySelector('#contact-form-container');
  if (formContainer) {
    await mountContactForm(formContainer, contact);
  }
}
