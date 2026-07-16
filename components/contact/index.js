import { loadComponent } from '../../js/shared/utils.js';
import { mountContactForm } from './sub-components/contact-form/index.js';

export async function mountContact(container) {
  if (!container) return;

  // 1. Inject HTML
  await loadComponent(container, './components/contact/contact.html');

  // 2. Load CSS
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/contact/contact.css';
  document.head.appendChild(link);

  // 3. Mount Sub-Components (Contact Form)
  const formContainer = container.querySelector('#contact-form-container');
  if (formContainer) {
    await mountContactForm(formContainer);
  }

  // 4. Setup Animations
function _setupGSAP(container) {
  const contactCard = container.querySelector('.contact-container-card');
  
  if (typeof gsap !== 'undefined') {
    // 1. TAMBAHKAN BARIS INI UNTUK MENCEGAH ERROR
    if (typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
    }

    gsap.from(contactCard, {
      y: 100,
      opacity: 0,
      duration: 1,
      ease: 'bounce.out',
      scrollTrigger: {
        trigger: '.contact-section', // Bisa juga menggunakan container.querySelector('.contact-section') agar lebih akurat
        start: 'top 80%'
      }
    });
  }
}
}
