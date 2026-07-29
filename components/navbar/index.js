// components/navbar/index.js
import { loadComponent } from '../../js/shared/utils.js';

export async function mountNavbar(container) {
  if (!container) return;

  // 1. Inject HTML ke container
  await loadComponent(container, './components/navbar/navbar.html');

  // 2. Load CSS untuk Navbar
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/navbar/navbar.css';
  document.head.appendChild(link);

  // 3. Hapus slot kosong yang tidak dipakai (jika ada)
  const emptySlot = container.querySelector('#nav-btn-container');
  if (emptySlot) emptySlot.remove();

  // 4. Setup interaksi
  _setupMobileToggle(container);
  _setupSmoothScroll(container);
  _setupGSAP(container);

  const navbar = container.querySelector('#navbar');
  if (navbar) {
    _setupTopStretch(navbar);
  }
}

function _setupTopStretch(navbar) {
  if (!navbar || typeof gsap === 'undefined') return;

  let lastScrollY = window.scrollY;
  let isStretched = false;

  window.addEventListener('scroll', () => {
    const currentScrollY = window.scrollY;

    if (currentScrollY > 0 && lastScrollY === 0 && !isStretched) {
      isStretched = true;
      gsap.to(navbar, {
        scaleY: 1.15,
        scaleX: 1.03,
        transformOrigin: "top center",
        duration: 0.25,
        ease: "power2.out",
        onComplete: () => {
          gsap.to(navbar, {
            scaleY: 1,
            scaleX: 1,
            duration: 0.8,
            ease: "elastic.out(1.1, 0.45)",
            onComplete: () => {
              isStretched = false;
            }
          });
        }
      });
    } else if (currentScrollY === 0) {
      isStretched = false;
    }
    lastScrollY = currentScrollY;
  }, { passive: true });
}

function _setupMobileToggle(container) {
  const toggle = container.querySelector('#menu-toggle-btn');
  const navLinks = container.querySelector('#nav-links');
  
  if (!toggle || !navLinks) return;

  toggle.addEventListener('click', () => {
    const isActive = navLinks.classList.toggle('mobile-active');
    
    const lines = toggle.querySelectorAll('.line');
    if (isActive) {
      lines[0].style.transform = 'translateY(4.5px) rotate(45deg)';
      lines[1].style.transform = 'translateY(-4.5px) rotate(-45deg)';
    } else {
      lines[0].style.transform = 'none';
      lines[1].style.transform = 'none';
    }
  });
}

function _setupSmoothScroll(container) {
  const links = container.querySelectorAll('.nav-link');
  links.forEach(link => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('href');
      if (targetId && targetId.startsWith('#')) {
        e.preventDefault();
        const targetSection = document.querySelector(targetId);
        if (targetSection) {
          targetSection.scrollIntoView({ behavior: 'smooth' });
          // Close mobile menu on click
          const navLinks = container.querySelector('#nav-links');
          if (navLinks) navLinks.classList.remove('mobile-active');
          const lines = container.querySelectorAll('.line');
          lines.forEach(l => l.style.transform = 'none');
        }
      }
    });
  });
}

function _setupGSAP(container) {
  const navbar = container.querySelector('#navbar');
  if (navbar && typeof gsap !== 'undefined') {
    gsap.from(navbar, {
      y: -80,
      opacity: 0,
      duration: 0.6,
      ease: 'power3.out'
    });
  }
}
