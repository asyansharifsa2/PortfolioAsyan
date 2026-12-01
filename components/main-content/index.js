// components/main-content/index.js
import { loadComponent }          from '../../js/shared/utils.js';
import { getPortfolioData }       from '../../js/shared/store.js';
import { initScrollChoreography } from '../../js/shared/motion.js';
import { mountNavbar }            from '../navbar/index.js';
import { mountAbout }             from '../about/index.js';
import { mountExperience }        from '../experience/index.js';
import { mountServices }          from '../services/index.js';
import { mountPersonal }          from '../personal/index.js';
import { mountProjects }          from '../projects/index.js';
import { mountContact }           from '../contact/index.js';
import { mountFooter }            from '../footer/index.js';

export async function mountMainContent(container) {
  if (!container) return;

  const data = await getPortfolioData();
  if (data?.site?.title) {
    document.title = data.site.title;
  }

  await loadComponent(container, './components/main-content/main-content.html');

  const navbarSlot     = document.getElementById('navbar-slot');
  const aboutSlot      = document.getElementById('about-slot');
  const experienceSlot = document.getElementById('experience-slot');
  const servicesSlot   = document.getElementById('services-slot');
  const personalSlot   = document.getElementById('personal-slot');
  const projectsSlot   = document.getElementById('projects-slot');
  const contactSlot    = document.getElementById('contact-slot');
  const footerSlot     = document.getElementById('footer-slot');

  await Promise.all([
    mountNavbar(navbarSlot, data),
    mountAbout(aboutSlot, data),
    mountExperience(experienceSlot, data),
    mountServices(servicesSlot, data),
    mountPersonal(personalSlot, data),
    mountProjects(projectsSlot, data),
    mountContact(contactSlot, data),
    mountFooter(footerSlot, data)
  ]);

  // Only start animations once #main-content is actually visible (otherwise PortoTitle triggers it on intro exit)
  if (!container.classList.contains('hidden')) {
    setTimeout(() => initScrollChoreography(), 80);
  }
}
