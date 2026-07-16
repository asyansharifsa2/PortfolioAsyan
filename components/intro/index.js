// components/intro/index.js
// ============================================================
// ORKESTRATOR INTRO — Satu-satunya pintu masuk untuk modul intro.
// Tugas:
//   1. Inject intro.html ke dalam container #intro-section
//   2. Ambil referensi elemen DOM yang dibutuhkan
//   3. Init PortoTitle factory module
//   4. Trigger animasi "appear" pada container utama
//
// Di-import oleh js/main.js dan dipanggil sekali saja.
// ============================================================

import { loadComponent }         from '../../js/shared/utils.js';
import { createPortoTitleModule } from './lottie/PortoTitle.js';

export async function mountIntro(introSection, mainContent) {
  if (!introSection) return;

  // 1. Inject intro.html → #intro-section
  await loadComponent(introSection, './components/intro/intro.html');

  // 2. Ambil semua elemen DOM yang diperlukan
  const animContainer = document.getElementById('anim');
  const hitbox        = document.getElementById('hitbox');
  const hint          = document.getElementById('hint');
  const circle        = document.getElementById('Circle'); 
  const pelangiAnim   = document.getElementById('pelangi-anim'); // Gunakan ID baru

  // 3. Init Lottie Pelangi.json secara langsung
  if (pelangiAnim) {
    lottie.loadAnimation({
      container: pelangiAnim,
      renderer: 'svg',
      loop: true,
      autoplay: true,
      // Selalu gunakan relative path agar aman saat website di-hosting
      path: './assets/lottie/Pelangi.json' 
    });
  }

  // 4. Trigger animasi "appear" setelah sedikit delay
  setTimeout(() => {
    if (animContainer) animContainer.classList.add('appear');
    
    // Geser animasi Pelangi ke atas layar
    if (pelangiAnim) pelangiAnim.classList.add('muncul');
  }, 150);

  // 5. Listener klik untuk menggeser Pelangi kembali ke bawah
  if (hitbox && pelangiAnim) {
    hitbox.addEventListener('click', () => {
      // Menghapus class 'muncul' akan mengembalikannya ke bawah layar
      pelangiAnim.classList.remove('muncul');
    });
  }

  // 6. Init PortoTitle factory
  const portoTitle = createPortoTitleModule({
    container:    animContainer,
    hitbox,
    hint,
    circle,
    introSection,
    mainContent
  });

  portoTitle.init();
}