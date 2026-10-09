// components/intro/lottie/PortoTitle.js
// ============================================================
// FACTORY MODULE — Semua logika intro Lottie terisolasi di sini:
//   • Load animasi PortoTitle.json
//   • State machine controller (intro → idle → hover → out)
//   • Hover detection + custom cursor lerp
//   • Click trigger + transisi ke main content
//   • FIX: Hitbox hanya bisa diklik saat frame minimal hover sudah tercapai
//   • FIX: Cursor tidak stuck setelah transition ke main content
//   • FIX: Hover tidak bisa di-trigger saat intro mode
//   • FIX: Klik hanya diizinkan saat hoverLoop, bukan saat hoverIn
// ============================================================

import { state  } from '../../../js/shared/state.js';
import { FRAMES } from '../../../js/shared/frames.js';

/**
 * @param {object} opts
 * @param {HTMLElement} opts.container      - #anim — container Lottie utama
 * @param {HTMLElement} opts.hitbox         - #hitbox — area klik/hover
 * @param {HTMLElement|null} opts.hint      - #hint — label petunjuk klik
 * @param {HTMLElement|null} opts.circle    - #Circle — elemen kursor kustom
 * @param {HTMLElement} opts.introSection   - #intro-section — wrapper intro
 * @param {HTMLElement} opts.mainContent    - #main-content — wrapper konten utama
 */
export function createPortoTitleModule({ container, hitbox, hint, circle, introSection, mainContent }) {

  // ─────────────────────────────────────────────────────────────
  // Internal state — tidak ada yang bocor keluar factory
  // ─────────────────────────────────────────────────────────────
  let anim             = null;
  let mouseX           = window.innerWidth  / 2;
  let mouseY           = window.innerHeight / 2;
  let circleX          = mouseX;
  let circleY          = mouseY;
  const LERP_SPEED     = 0.12;
  let rafId            = null;
  let hoveringTitle    = false;
  let hoveringInteract = false;
  let transitionCalled = false; // Guard against double-call

  // ── FIX: hitbox click diizinkan hanya saat hoverLoop ──
  // Mode yang DIIZINKAN untuk diklik:
  const CLICKABLE_MODES = new Set(['hoverLoop', 'hoverOut']);

  const INTERACTIVE_SEL = "a, button, input, textarea, select, [role='button'], .btn-flat, .social-icon-btn, .proj-cat-card, .gal-item, .menu-toggle, .sw-icon, .sw-icon-wrapper, .contact-btn, .nav[...]

  // ─────────────────────────────────────────────────────────────
  // Cursor helpers
  // ─────────────────────────────────────────────────────────────

  function _syncCircle() {
    if (!circle) return;
    if (hoveringTitle || hoveringInteract) {
      circle.classList.add('hover-interactive');
    } else {
      circle.classList.remove('hover-interactive');
    }
  }

  function _resetCursor() {
    hoveringTitle    = false;
    hoveringInteract = false;
    state.hovering   = false;
    if (circle) circle.classList.remove('hover-interactive');
  }

  // ─────────────────────────────────────────────────────────────
  // 1. Animation State Machine Controller
  // ─────────────────────────────────────────────────────────────

  function _setupController() {
    anim.addEventListener('enterFrame', () => {
      const frame = Math.floor(anim.currentFrame);

      // After click: only watch for out-end to trigger transition
      if (state.clicked) {
        if (state.mode === 'out' && frame >= FRAMES.outEnd - 1) {
          _transitionToMain();
        }
        return;
      }

      switch (state.mode) {
        case 'intro':
          if (frame >= FRAMES.introEnd) {
            state.mode = 'idle';
            anim.goToAndPlay(FRAMES.idleStart, true);
          }
          break;

        case 'idle':
          if (frame >= FRAMES.idleEnd) {
            anim.goToAndPlay(FRAMES.idleStart, true);
          }
          break;

        case 'hoverIn':
          if (frame >= FRAMES.hoverInEnd) {
            if (state.hovering) {
              state.mode = 'hoverLoop';
              anim.setDirection(1);
              anim.goToAndPlay(FRAMES.hoverLoopStart, true);
            } else {
              state.mode = 'hoverOut';
              anim.setDirection(-1);
              anim.play();
            }
          }
          break;

        case 'hoverLoop':
          if (frame >= FRAMES.hoverLoopEnd) {
            anim.goToAndPlay(FRAMES.hoverLoopStart, true);
          }
          break;

        case 'hoverOut':
          if (state.hovering) {
            anim.setDirection(1);
            state.mode = 'hoverIn';
            anim.goToAndPlay(Math.floor(anim.currentFrame), true);
          } else if (frame <= FRAMES.hoverInStart) {
            anim.setDirection(1);
            state.mode = 'idle';
            anim.goToAndPlay(FRAMES.idleStart, true);
          }
          break;
      }
    });

    anim.addEventListener('DOMLoaded', () => {
      state.mode = 'intro';
      anim.goToAndPlay(FRAMES.introStart, true);
    });

    if (anim.isLoaded) {
      state.mode = 'intro';
      anim.goToAndPlay(FRAMES.introStart, true);
    }
  }

  // ─────────────────────────────────────────────────────────────
  // 2. Hover Detection & Custom Cursor Lerp
  // ─────────────────────────────────────────────────────────────

  function _setupHover() {
    // 2a. Mouse move — detect entering/leaving hitbox
    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (state.clicked) return;

      // ✅ FIX: Jangan trigger hover saat intro mode
      if (state.mode === 'intro') return;

      const rect   = hitbox.getBoundingClientRect();
      const inside = (
        e.clientX >= rect.left && e.clientX <= rect.right &&
        e.clientY >= rect.top  && e.clientY <= rect.bottom
      );

      if (inside && !state.hovering) {
        state.hovering = true;
        hoveringTitle  = true;
        _syncCircle();
        if (state.mode === 'idle') {
          state.mode = 'hoverIn';
          anim.setDirection(1);
          anim.goToAndPlay(FRAMES.hoverInStart, true);
        }
      } else if (!inside && state.hovering) {
        state.hovering = false;
        hoveringTitle  = false;
        _syncCircle();
        if (state.mode === 'hoverLoop') {
          state.mode = 'hoverOut';
          anim.setDirection(-1);
          anim.play();
        }
      }
    }, { passive: true });

    // 2b. Cursor lerp — smooth follow
    // Use transform instead of left/top for GPU acceleration
    function tick() {
      if (circle) {
        circleX += (mouseX - circleX) * LERP_SPEED;
        circleY += (mouseY - circleY) * LERP_SPEED;
        circle.style.transform = `translate(${circleX}px, ${circleY}px)`;
      }
      rafId = requestAnimationFrame(tick);
    }
    tick();

    // 2c. Hover on interactive elements
    document.addEventListener('mouseover', (e) => {
      if (!circle) return;
      const target = e.target.closest(INTERACTIVE_SEL);
      const from   = e.relatedTarget?.closest(INTERACTIVE_SEL);
      if (target && !from) {
        hoveringInteract = true;
        _syncCircle();
      }
    }, { passive: true });

    document.addEventListener('mouseout', (e) => {
      if (!circle) return;
      const target = e.target.closest(INTERACTIVE_SEL);
      const to     = e.relatedTarget?.closest(INTERACTIVE_SEL);
      if (target && !to) {
        hoveringInteract = false;
        _syncCircle();
      }
    }, { passive: true });

    // 2d. Reset on resize
    window.addEventListener('resize', () => {
      mouseX = window.innerWidth  / 2;
      mouseY = window.innerHeight / 2;
    }, { passive: true });
  }

  // ─────────────────────────────────────────────────────────────
  // 3. Click Event & Page Transition
  // ─────────────────────────────────────────────────────────────

  function _setupClick() {
    if (!hitbox) return;

    hitbox.addEventListener('click', () => {
      // ✅ FIX: Tolak klik jika belum sampai hoverLoop
      // Hanya boleh klik saat hoverLoop atau hoverOut
      if (!CLICKABLE_MODES.has(state.mode)) return;
      if (state.clicked) return;

      state.clicked = true;

      // Hide intro UI
      if (hint)   hint.classList.remove('show');
      hitbox.style.pointerEvents = 'none';
      hitbox.style.opacity = '0';

      const grid = document.getElementById('BackgroundGrid');
      if (grid)   grid.classList.add('menipis');

      // Start wipe immediately
      const wipe = document.getElementById('transition-wipe');
      if (wipe) {
        wipe.classList.remove('clear');
        wipe.classList.add('active');
      }

      // Trigger out animation
      state.mode = 'out';
      anim.setDirection(1);

      // Go directly to outStart
      anim.goToAndStop(FRAMES.outStart, true);
      anim.play();

      // Fallback timeout
      const animDurationMs = ((FRAMES.outEnd - FRAMES.outStart) / 30) * 1000 + 300;
      setTimeout(() => {
        _transitionToMain();
      }, Math.min(animDurationMs, 2500));
    });
  }

  /**
   * Called when "out" animation completes.
   * Hides intro, shows main content, and triggers scroll reveal.
   */
  function _transitionToMain() {
    // Guard against double-call from both timeout and frame listener
    if (transitionCalled) return;
    transitionCalled = true;

    if (!introSection || !mainContent) return;

    // Reset cursor state sepenuhnya
    _resetCursor();

    // Stop cursor RAF — akan di-restart di bawah
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    // 1. Hide intro
    introSection.classList.add('hidden');

    // 2. Show main content
    mainContent.classList.remove('hidden');

    requestAnimationFrame(() => {
      // 3. Fade-in
      mainContent.classList.add('fade-in');

      // 4. Enable scroll
      document.body.classList.add('scrolling-enabled');

      // 5. Scroll reveal
      _initScrollReveal();

      // 6. Slide out wipe overlay after a short pause
      const wipe = document.getElementById('transition-wipe');
      if (wipe) {
        setTimeout(() => {
          wipe.classList.add('clear');
          setTimeout(() => wipe.classList.remove('active'), 900);
        }, 200);
      }

      // ✅ FIX: Restart cursor lerp untuk main content
      // cursor circle terus bergerak mengikuti mouse
      _restartCursorForMainContent();
    });
  }

  /**
   * ✅ FIX: Setelah transisi ke main content, cursor dilanjutkan
   * dengan RAF baru dan hover detection untuk elemen interaktif.
   * Ini mencegah cursor "stuck" di posisi lama.
   */
  function _restartCursorForMainContent() {
    if (!circle) return;

    // Paksa posisi circle ke posisi mouse terkini (tidak lerp dari titik lama)
    circleX = mouseX;
    circleY = mouseY;
    circle.style.transform = `translate(${circleX}px, ${circleY}px)`;

    // Update mouse position dari event mousemove baru
    function onMove(e) {
      mouseX = e.clientX;
      mouseY = e.clientY;
    }
    window.addEventListener('mousemove', onMove, { passive: true });

    // Restart lerp RAF
    function tickMain() {
      circleX += (mouseX - circleX) * LERP_SPEED;
      circleY += (mouseY - circleY) * LERP_SPEED;
      circle.style.transform = `translate(${circleX}px, ${circleY}px)`;
      requestAnimationFrame(tickMain);
    }
    tickMain();

    // Hover detection untuk elemen interaktif di main content
    // (event listener di document sudah ada dari _setupHover, tetap aktif)
    // Pastikan class hover-interactive bersih
    circle.classList.remove('hover-interactive');
  }

  function _initScrollReveal() {
    const els = document.querySelectorAll(
      '.flat-card, .stat-card, .skill-card, .project-card, .mograph-section'
    );
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('pop-in');
          observer.unobserve(entry.target);
        }
      });
    }, { root: null, threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    els.forEach(el => observer.observe(el));
  }

  // ─────────────────────────────────────────────────────────────
  // Public API
  // ─────────────────────────────────────────────────────────────

  function init() {
    if (!container) return;

    anim = lottie.loadAnimation({
      container,
      renderer:  'svg',
      loop:      false,
      autoplay:  false,
      path:      './assets/lottie/PortoTitle.json'
    });
    anim.setSubframe(true);
    anim.setSpeed(1);

    _setupController();
    _setupHover();
    _setupClick();
  }

  return { init };
}
