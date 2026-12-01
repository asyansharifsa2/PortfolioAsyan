// js/shared/motion.js
// High-craft 60fps GSAP animations: Hero stagger, ScrollTrigger reveals, 3D micro-tilt, & noodle draw.

let _motionInitialized = false;

export function initScrollChoreography() {
  if (_motionInitialized) return;
  _motionInitialized = true;
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  _setupScrollProgressAndNavbar();

  if (!prefersReduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    _setupCursorHoverStates();
    _setupMagneticButtons();
    _setupCardMicroTilt();
  }

  if (prefersReduced) return;

  if (typeof gsap !== 'undefined') {
    // 1. Hero Above-the-Fold Stagger Entrance
    _setupHeroEntrance();

    if (typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);

      // 2. Section Headers: soft blur-to-sharp ease-out
      const headers = gsap.utils.toArray(
        '.exp-section-header, .srv-section-header, .pp-section-header, .proj-section-header, .contact-container-card'
      );
      headers.forEach(el => {
        gsap.fromTo(
          el,
          { y: 32, opacity: 0, filter: 'blur(6px)' },
          {
            y: 0,
            opacity: 1,
            filter: 'blur(0px)',
            duration: 0.9,
            ease: 'power3.out',
            clearProps: 'transform,opacity,filter',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              once: true
            }
          }
        );
      });

      // 3. Staggered Card Groups (GPU transform + opacity, zero lag)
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
          { y: 38, opacity: 0, scale: 0.96 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.85,
            stagger: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: els[0].parentElement,
              start: 'top 86%',
              once: true
            }
          }
        );
      });

      _setupImpactCounters();
      _setupNoodleLineDraw();

      ScrollTrigger.refresh();
    }
  }
}

function _setupHeroEntrance() {
  const heroItems = gsap.utils.toArray(
    '.about-top-meta, .about-me-heading, .about-headline, .about-bio-text, .about-role-pill, .about-cta-btn, .sw-icon-wrapper'
  );
  if (heroItems.length) {
    gsap.fromTo(
      heroItems,
      { y: 20, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.75,
        stagger: 0.055,
        ease: 'power3.out',
        clearProps: 'transform,opacity'
      }
    );
  }

  const photoFrame = document.querySelector('.about-image-wrapper');
  if (photoFrame) {
    gsap.fromTo(
      photoFrame,
      { scale: 0.93, opacity: 0, y: 24 },
      { scale: 1, opacity: 1, y: 0, duration: 0.95, ease: 'power3.out', clearProps: 'transform,opacity' }
    );
  }
}

function _setupCardMicroTilt() {
  const cards = document.querySelectorAll('.exp-company-card, .srv-card, .bento-photo-card, .proj-cat-card, .impact-card');
  cards.forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      const rotX = (-y * 5).toFixed(2);
      const rotY = (x * 5).toFixed(2);
      card.style.transform = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-4px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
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
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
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
        scrub: 1.0
      }
    });
  });
}
