// components/main-content/index.js
// ============================================================
// ORKESTRATOR MAIN CONTENT
// Tugas:
//   • Load main-content.html (yang sekarang hanya berisi div kosong/slot)
//   • Memanggil mountNavbar, mountAbout, dst untuk mengisi slot tersebut
// ============================================================

import { loadComponent } from '../../js/shared/utils.js';
import { mountNavbar }   from '../navbar/index.js';
import { mountAbout }    from '../about/index.js';
import { mountSkills }   from '../skills/index.js';
import { mountProjects } from '../projects/index.js';
import { mountContact }  from '../contact/index.js';
import { mountFooter }   from '../footer/index.js';

export async function mountMainContent(container) {
  if (!container) return;

  // 1. Inject kerangka HTML (berisi slot-slot)
  await loadComponent(container, './components/main-content/main-content.html');

  // 2. Ambil referensi slot
  const navbarSlot   = document.getElementById('navbar-slot');
  const aboutSlot    = document.getElementById('about-slot');
  const skillsSlot   = document.getElementById('skills-slot');
  const projectsSlot = document.getElementById('projects-slot');
  const contactSlot  = document.getElementById('contact-slot');
  const footerSlot   = document.getElementById('footer-slot');

  // 3. Mount semua sub-komponen ke slot masing-masing
  await Promise.all([
    mountNavbar(navbarSlot),
    mountAbout(aboutSlot),
    mountSkills(skillsSlot),
    mountProjects(projectsSlot),
    mountContact(contactSlot),
    mountFooter(footerSlot)
  ]);
}
