// js/shared/motion.js
// Smooth 60fps GSAP ScrollTrigger reveals (zero scroll-hijack lag, GPU-composited).

export function initScrollChoreography() {
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Lightweight GPU Scroll Progress Bar & Navbar State
  _setupScrollProgressAndNavbar();

  // 2. Desktop Pointer Micro-Interactions
  if (!prefersReduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    _setupCursorHoverStates();
    _setupMagneticButtons();
  }

  if (prefersReduced) return;

  // 3. Deliberate, Smooth ScrollTrigger Reveals (no Lenis wheel-hijacking)
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);

    // Section headers: soft progressive blur + slow ease
    const headers = gsap.utils.toArray(
      '.exp-section-header, .srv-section-header, .pp-section-header, .proj-section-header, .contact-container-card'
    );
    headers.forEach(el => {
      gsap.fromTo(
        el,
        { y: 24, opacity: 0, filter: 'blur(6px)' },
        {
          y: 0,
          opacity: 1,
          filter: 'blur(0px)',
          duration: 1.05,
          ease: 'power2.out',
          clearProps: 'transform,opacity,filter',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true
          }
        }
      );
    });

    // Cards: GPU-only transform + opacity (zero blur-repaint lag on scroll)
    const groups = [
      '.exp-strip-chip',
      '.exp-company-card',
      '.impact-card',
      '.srv-card',
      '.bento-photo-card',
      '.proj-cat-card'
    ];

    groups.forEach(selector => {
      const els = gsap.utils.toArray(selector);
      if (!els.length) return;
      gsap.fromTo(
        els,
        { y: 28, opacity: 0, scale: 0.98 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 1.0,
          stagger: 0.13,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: els[0].parentElement,
            start: 'top 84%',
            once: true
          }
        }
      );
    });

    // 4. Impact Counters
    _setupImpactCounters();

    // 5. Scrubbed Noodle Line Draw (GPU stroke-dashoffset)
    _setupNoodleLineDraw();

    ScrollTrigger.refresh();
  }
}

function _setupScrollProgressAndNavbar() {
  let bar = document.getElementById('scroll-progress-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'scroll-progress-bar';
    document.body.appendChild(bar);
  }

  let ticking = false;
  const update = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = docHeight > 0 ? Math.min(1, scrollTop / docHeight) : 0;
    bar.style.transform = `scaleX(${ratio})`;

    const nav = document.getElementById('navbar');
    if (nav) {
      nav.classList.toggle('navbar-scrolled', scrollTop > 24);
    }
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(update);
      ticking = true;
    }
  }, { passive: true });

  update();
}

function _setupCursorHoverStates() {
  const circle = document.getElementById('Circle');
  if (!circle) return;

  const interactiveSelector = 'a, button, .proj-cat-card';
  document.addEventListener('mouseover', (e) => {
    if (e.target.closest(interactiveSelector)) {
      circle.classList.add('cursor-hover');
    }
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest(interactiveSelector)) {
      circle.classList.remove('cursor-hover');
    }
  });
}

function _setupMagneticButtons() {
  const targets = document.querySelectorAll('.about-cta-btn.primary, .btn-nav-contact, .proj-drive-btn');
  targets.forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.16;
      btn.style.transform = `translate(${dx}px, ${dy}px)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
}

function _setupImpactCounters() {
  const metrics = document.querySelectorAll('.impact-metric');
  metrics.forEach(el => {
    const raw = el.textContent.trim();
    const match = raw.match(/^(\d+)(\+?)$/);
    if (!match) return;
    const targetNum = parseInt(match[1], 10);
    const suffix = match[2] || '';
    const counter = { val: 0 };

    gsap.to(counter, {
      val: targetNum,
      duration: 1.5,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 88%',
        once: true
      },
      onUpdate: () => {
        el.textContent = `${Math.round(counter.val)}${suffix}`;
      }
    });
  });
}

function _setupNoodleLineDraw() {
  const paths = document.querySelectorAll('.noodle-path');
  paths.forEach((path) => {
    if (typeof path.getTotalLength !== 'function') return;
    const len = path.getTotalLength();
    // Skip dashed paths for dashoffset overwrite, animate subtle opacity instead
    if (path.getAttribute('stroke-dasharray')) {
      gsap.fromTo(path, { opacity: 0 }, {
        opacity: 1,
        duration: 1.4,
        ease: 'power2.out',
        scrollTrigger: { trigger: path, start: 'top 90%', once: true }
      });
      return;
    }
    path.style.strokeDasharray = `${len}`;
    path.style.strokeDashoffset = `${len}`;
    gsap.to(path, {
      strokeDashoffset: 0,
      ease: 'none',
      scrollTrigger: {
        trigger: '.content-wrapper',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.2
      }
    });
  });
}
