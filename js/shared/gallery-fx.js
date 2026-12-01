// js/shared/gallery-fx.js
// Adds subtle grain, scroll progress bar, and animated SVG noodle background lines to galleries.

document.addEventListener('DOMContentLoaded', () => {
  // 1. Grain layer
  if (!document.querySelector('.gal-grain-layer')) {
    const grain = document.createElement('div');
    grain.className = 'gal-grain-layer';
    grain.setAttribute('aria-hidden', 'true');
    document.body.appendChild(grain);
  }

  // 2. Scroll progress bar
  let bar = document.getElementById('scroll-progress-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'scroll-progress-bar';
    document.body.appendChild(bar);
  }

  let ticking = false;
  const updateProgress = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = docHeight > 0 ? Math.min(1, scrollTop / docHeight) : 0;
    bar.style.transform = `scaleX(${ratio})`;
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(updateProgress);
      ticking = true;
    }
  }, { passive: true });
  updateProgress();

  // 3. Background flowing SVG noodle lines
  if (!document.querySelector('.gal-noodle-layer')) {
    const layer = document.createElement('div');
    layer.className = 'gal-noodle-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = `
      <svg viewBox="0 0 1440 900" preserveAspectRatio="none" fill="none">
        <path class="gal-noodle-main"
          d="M -80 180 C 260 60, 520 380, 920 220 C 1220 100, 1340 420, 1520 280"
          stroke="#2563eb" stroke-opacity="0.22" stroke-width="2.2" stroke-linecap="round" />
        <path class="gal-noodle-dash"
          d="M 1520 560 C 1120 420, 820 760, 420 580 C 140 460, 40 720, -80 640"
          stroke="#f59e0b" stroke-opacity="0.26" stroke-width="2" stroke-dasharray="10 10" stroke-linecap="round" />
        <path class="gal-noodle-pink"
          d="M -60 790 C 380 680, 980 860, 1500 720"
          stroke="#ec4899" stroke-opacity="0.18" stroke-width="2" stroke-linecap="round" />
      </svg>
    `;
    document.body.prepend(layer);

    // Smooth stroke draw-in on load
    layer.querySelectorAll('.gal-noodle-main, .gal-noodle-pink').forEach((p, idx) => {
      if (typeof p.getTotalLength !== 'function') return;
      const len = p.getTotalLength();
      p.style.strokeDasharray = `${len}`;
      p.style.strokeDashoffset = `${len}`;
      p.style.transition = `stroke-dashoffset ${1.4 + idx * 0.3}s ease-out`;
      requestAnimationFrame(() => {
        p.style.strokeDashoffset = '0';
      });
    });
  }
});
