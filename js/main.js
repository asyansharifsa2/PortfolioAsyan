import { mountIntro } from '../components/intro/index.js';
import { mountMainContent } from '../components/main-content/index.js';

// ==========================================
// 1. FUNGSI INISIALISASI KURSOR KOSTUM
// ==========================================
function initCustomCursor() {
  // Jika di perangkat mobile/touch (tidak ada hover), hapus elemen kursor dan batalkan
  if (window.matchMedia("(hover: none)").matches) {
    const circle = document.getElementById('Circle');
    if (circle) circle.remove();
    return;
  }

  const circle = document.getElementById('Circle');
  if (!circle) return;
  circle.style.pointerEvents = 'none'; 

  if (typeof gsap !== 'undefined') {
    // Buat "jalur cepat" animasi sebelum event listener dimulai
    const xTo = gsap.quickTo(circle, "x", {duration: 0.15, ease: "power2.out"});
    const yTo = gsap.quickTo(circle, "y", {duration: 0.15, ease: "power2.out"});

    window.addEventListener('mousemove', (e) => {
      // Panggil jalur cepatnya saja, jauh lebih ringan!
      xTo(e.clientX);
      yTo(e.clientY);
    });
  } else {
    // Fallback tanpa GSAP menggunakan requestAnimationFrame agar tidak lag
    let ticking = false;
    window.addEventListener('mousemove', (e) => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          circle.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;
          ticking = false;
        });
        ticking = true;
      }
    });
  }
}

// ==========================================
// 2. LOGIKA UTAMA (ENTRY POINT)
// ==========================================
document.addEventListener('DOMContentLoaded', async () => {
  const introSection = document.getElementById('intro-section');
  const mainContent = document.getElementById('main-content');
  
  if (!introSection || !mainContent) {
    console.error('Container #intro-section atau #main-content tidak ditemukan!');
    return; // Hentikan script jika elemen tidak ada
  }

  // --- A. Cek Status Skip Intro ---
  const urlParams = new URLSearchParams(window.location.search);
  const paramSkip = urlParams.get('skipIntro');
  let skipIntro = paramSkip === 'true' ? 'true' : sessionStorage.getItem('skipIntro');

  // --- B. Deteksi Perangkat Mobile (Otomatis Skip) ---
  const isMobileUA = typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent);
  const isSmallScreen = typeof window !== 'undefined' && window.innerWidth <= 768;
  if (isMobileUA || isSmallScreen) {
    skipIntro = 'true';
    try { sessionStorage.setItem('skipIntro', 'true'); } catch(e){}
  }

  // --- C. Bersihkan /index.html, Parameter URL, dan Storage ---
  if (window.location.pathname.endsWith('/index.html')) {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.pathname = cleanUrl.pathname.replace(/\/index\.html$/, '/');
    window.history.replaceState({}, document.title, cleanUrl.toString());
  }
  if (paramSkip === 'true') {
    const url = new URL(window.location.href);
    url.searchParams.delete('skipIntro');
    window.history.replaceState({}, document.title, url.toString());
  }
  try { sessionStorage.removeItem('skipIntro'); } catch(e){}

  // --- D. EKSEKUSI ALUR HALAMAN ---
  if (skipIntro === 'true') {
    // 1. Hancurkan intro
    introSection.remove(); 
    
    // 2. Pastikan state awal sesuai CSS (opacity: 0, turun 20px)
    mainContent.hidden = false;
    mainContent.classList.remove('hidden'); 
    mainContent.classList.remove('fade-in'); 

    // 3. Muat HTML komponen ke dalam DOM
    await mountMainContent(mainContent);

    // 4. Buka paksa kunci scroll layar
    document.body.style.overflow = 'auto'; 
    document.body.style.overflowX = 'hidden';

    // 5. JEDA SEJENAK UNTUK RENDER CSS (Mencegah kedipan jelek)
    setTimeout(() => {
      mainContent.classList.add('fade-in');
      
      // Refresh ScrollTrigger setelah layout benar-benar stabil
      if (typeof ScrollTrigger !== 'undefined') {
        ScrollTrigger.refresh();
      }
    }, 50); 

    // 6. Nyalakan kursor (akan otomatis terhapus jika di HP)
    initCustomCursor(); 
    
  } else {
    // KONDISI 2: NORMAL FLOW (Pengunjung Baru)
    await mountIntro(introSection, mainContent);
    await mountMainContent(mainContent);
  }
});
