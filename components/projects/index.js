import { loadComponent } from '../../js/shared/utils.js';

// ────────────────────────────────────────────────────────────────
// PROJECT DATA - Paths relative to website root
// ────────────────────────────────────────────────────────────────

// --- KODE PROYEK ---
const CODE_BASE = "./assets/projects/Code Project";
const CODE_DATA = [
  { file: "SmartVault.png", title: "SmartVault" },
  { file: "Curhatkuy.jpg", title: "Curhatkuy" }
];

const CODE_PREVIEW_FILES = CODE_DATA.map(item => ({
  src: `${CODE_BASE}/${item.file}`,
  title: item.title
}));

// --- GRAFIS ---
const GRAPHIC_BASE = "./assets/projects/Graphic Design";
const GRAPHIC_DATA = [
  { file: "(1) Logo ArtwarsFestival 2025.png", title: "Logo ArtwarsFestival 2025" },
  { file: "(2) Desain Text ArtwarsFestival 2025.png", title: "Desain Text ArtwarsFestival 2025" },
  { file: "(4) Poster Anca Temaram.jpg", title: "Poster Anca Temaram" },
  { file: "(5) Poster Swaratma v1.png", title: "Poster Swaratma v1" },
  { file: "(6) Poster Swaratma v2.png", title: "Poster Swaratma v2" },
  { file: "(8) Backdrop Artwars Festival 2024.jpg", title: "Backdrop Artwars Festival 2024" },
  { file: "(9) Backdrop Artwars Festiva 2025.jpg", title: "Backdrop Artwars Festiva 2025" },
  { file: "(15) Backdrop Maulid Nabi.png", title: "Backdrop Maulid Nabi" },
  { file: "(16) Banner Artwars Fest.png", title: "Banner Artwars Festival" }
];
const GRAPHIC_FILES = GRAPHIC_DATA.map(item => ({
  src: `${GRAPHIC_BASE}/${item.file}`,
  title: item.title
}));

const VIDEO_BASE = "./assets/projects/Video & Motion Graphic";
const VIDEO_NAMES = [
  "(1) Intro Vlog.mp4", 
  "(2) Logo Animasi MPLS.mp4"
];
const VIDEO_FILES = VIDEO_NAMES.map(name => ({
  src: `${VIDEO_BASE}/${name}`,
  title: name.replace(/\.mp4$/, '') 
}));

const PHOTO_BASE = "./assets/projects/Photographi";
const PHOTO_NAMES = [
  "(3).JPG", "(4).JPG", "(5).JPG", "(6).JPG", "(9).JPG", 
  "(10).JPG", "(13).JPG", "(14).JPG", "(15).JPG", "(16).JPG"
];
const PHOTO_FILES = PHOTO_NAMES.map((name, index) => ({
  src: `${PHOTO_BASE}/${name}`,
  title: `Photo ${index + 1}`
}));

// ────────────────────────────────────────────────────────────────

export async function mountProjects(container) {
  if (!container) return;

  // 1. Inject HTML
  await loadComponent(container, './components/projects/projects.html');

  // 2. Load CSS
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/projects/projects.css';
  document.head.appendChild(link);

  // 3. Video auto-play setup
  _setupVideoAutoPlay(container);

  // 4. Click handlers untuk buka window galeri (diubah jadi inline gallery)
  _setupCategoryClicks(container);

  // 5. Slideshow otomatis untuk preview
  _setupSlideshows(container);

  // 6. Scroll-reveal entrance animation
  _setupEntranceAnim(container);
}

// ────────────────────────────────────────────────────────────────
// Video auto-play initialization
// ────────────────────────────────────────────────────────────────
function _setupVideoAutoPlay(container) {
  const videoCard = container.querySelector('#proj-cat-video');
  if (!videoCard) return;

  const video = videoCard.querySelector('video');
  if (!video) return;

  // Ensure video plays automatically (with error handling for browser policies)
  video.play().catch(() => {
    // If autoplay is blocked, it will still play on interaction
  });
}

// ────────────────────────────────────────────────────────────────
// Slideshow Preview otomatis - SEMUA TIMING KONSISTEN
// ────────────────────────────────────────────────────────────────
// (kept unchanged)
function _setupSlideshows(container) {
  const WIPE_DURATION = 500; // ms for smooth wipe
  const INTERVAL_DURATION = 2500;

  function startWipeCycle(mediaEl, overlayEl, files, isVideo=false) {
    if (!mediaEl || !overlayEl || !files || files.length <= 1) return;
    let idx = 0;

    // OPTIMASI: Paksa browser memindahkan render elemen ini ke GPU
    overlayEl.style.willChange = 'transform';

    // Fungsi helper terpusat untuk transisi agar kode lebih bersih
    const playWipe = async (nextSrc) => {
      // 1. Wipe Masuk (Menutupi gambar saat ini)
      overlayEl.style.display = 'block';
      overlayEl.style.transition = `transform ${WIPE_DURATION}ms cubic-bezier(0.4, 0, 0.2, 1)`;
      overlayEl.style.transform = 'translateX(0)';

      await new Promise(r => setTimeout(r, WIPE_DURATION));

      // 2. Ganti Source secara senyap saat tertutup layar overlay
      if (isVideo) {
        try { mediaEl.pause(); } catch(e){}
        mediaEl.src = nextSrc;
        mediaEl.load();
        mediaEl.play().catch(()=>{});
      } else {
        mediaEl.src = nextSrc;
      }

      // 3. Wipe Keluar (Membuka gambar baru)
      overlayEl.style.transition = `transform ${WIPE_DURATION}ms cubic-bezier(0.4, 0, 0.2, 1)`;
      overlayEl.style.transform = 'translateX(-100%)';

      await new Promise(r => setTimeout(r, WIPE_DURATION));

      // 4. Reset Posisi Overlay bersiap untuk siklus berikutnya
      overlayEl.style.display = 'none';
      overlayEl.style.transition = 'none';
      overlayEl.style.transform = 'translateX(100%)';
    };

    if (isVideo) {
      // LOGIKA VIDEO (Menggunakan rAF, jauh lebih ringan dari timeupdate)
      const monitorVideoTime = () => {
        if (mediaEl.duration && !mediaEl.paused) {
          const wipeStartTime = mediaEl.duration - (WIPE_DURATION / 1000); // Dinamis mengikuti durasi wipe
          
          if (mediaEl.currentTime >= wipeStartTime) {
            // Waktunya ganti video!
            idx = (idx + 1) % files.length;
            const nextSrc = files[idx].src || files[idx];
            
            playWipe(nextSrc);
            
            // Jeda deteksi agar tidak berulang selama animasi wipe berjalan
            setTimeout(() => {
              requestAnimationFrame(monitorVideoTime);
            }, WIPE_DURATION * 2 + 100); 
            return;
          }
        }
        // Looping deteksi di setiap frame layar (sangat mulus)
        requestAnimationFrame(monitorVideoTime);
      };

      mediaEl.play().catch(()=>{});
      requestAnimationFrame(monitorVideoTime); // Mulai pemantauan

    } else {
      // LOGIKA GAMBAR/GRAFIS (Menggunakan pre-decode)
      setInterval(async () => {
        const nextIdx = (idx + 1) % files.length;
        const nextSrc = files[nextIdx].src || files[nextIdx];

        // OPTIMASI PALING PENTING:
        // Decode gambar diam-diam di background sebelum animasi wipe dimulai
        try {
          const tempImg = new Image();
          tempImg.src = nextSrc;
          await tempImg.decode(); // Menunggu proses berat selesai di memori
        } catch(e) {
          console.warn("Pre-decode gagal, abaikan dan lanjut animasi", e);
        }

        // Jalankan wipe hanya jika gambar sudah siap di memori (bebas lag)
        await playWipe(nextSrc);
        idx = nextIdx;

      }, INTERVAL_DURATION);
    }
  }

  // Graphic
  const graphicImg = container.querySelector('#proj-cat-graphic .proj-cat-thumb');
  const graphicOverlay = container.querySelector('#proj-cat-graphic .proj-cat-wipe-overlay');
  if (graphicImg && graphicOverlay && GRAPHIC_FILES.length > 1) startWipeCycle(graphicImg, graphicOverlay, GRAPHIC_FILES, false);

  // Photo
  const photoImg = container.querySelector('#proj-cat-photo .proj-cat-thumb');
  const photoOverlay = container.querySelector('#proj-cat-photo .proj-cat-wipe-overlay');
  if (photoImg && photoOverlay && PHOTO_FILES.length > 1) startWipeCycle(photoImg, photoOverlay, PHOTO_FILES, false);

  // Video
  const videoEl = container.querySelector('#proj-cat-video video');
  const videoOverlay = container.querySelector('#proj-cat-video .proj-cat-wipe-overlay');
  if (videoEl && videoOverlay && VIDEO_FILES.length > 1) {
    videoEl.muted = true;
    videoEl.playsInline = true;
    startWipeCycle(videoEl, videoOverlay, VIDEO_FILES, true);
  }

  // Code
  const codeImg = container.querySelector('#proj-cat-code .proj-code-preview');
  const codeOverlay = container.querySelector('#proj-cat-code .proj-cat-wipe-overlay');
  if (codeImg && codeOverlay && CODE_PREVIEW_FILES.length > 1) startWipeCycle(codeImg, codeOverlay, CODE_PREVIEW_FILES, false);
}

// ────────────────────────────────────────────────────────────────
// Click handlers (INLINE GALLERY) — menggantikan redirect ke halaman lain
// ────────────────────────────────────────────────────────────────
function _setupCategoryClicks(container) {
  const cards = container.querySelectorAll('.proj-cat-card');
  const grid = container.querySelector('.proj-categories-grid');
  if (!grid) return;

  // Ensure inline gallery placeholder exists (will be created on demand)
  let galleryRoot = container.querySelector('.proj-inline-gallery');
  if (!galleryRoot) {
    galleryRoot = document.createElement('div');
    galleryRoot.className = 'proj-inline-gallery';
    // Insert after the categories grid
    grid.parentNode.insertBefore(galleryRoot, grid.nextSibling);
  }

  let openCategory = null;

  cards.forEach(card => {
    card.addEventListener('click', async () => {
      const cat = card.getAttribute('data-category');
      // Toggle: if same category clicked when open -> close
      if (openCategory === cat) {
        _closeInlineGallery(grid, galleryRoot, cards);
        openCategory = null;
        return;
      }

      // Otherwise open new category
      openCategory = cat;

      // 1) Shrink and align cards in one row with smooth animation
      grid.classList.add('proj-collapsed');
      cards.forEach(c => c.classList.add('proj-small'));

      // 2) Prepare files list based on category
      let files = [];
      let type = 'image';
      let title = '';
      switch (cat) {
        case 'graphic': files = GRAPHIC_FILES; title = 'Graphic Design'; break;
        case 'video': files = VIDEO_FILES; type = 'video'; title = 'Video & Motion Graphic'; break;
        case 'photo': files = PHOTO_FILES; title = 'Photography'; break;
        case 'code': files = CODE_PREVIEW_FILES; title = 'Code Project'; break;
      }

      // 3) Populate gallery (lightweight, lazy images)
      _populateInlineGallery(galleryRoot, files, type, title);

      // 4) Smooth reveal of gallery
      requestAnimationFrame(() => {
        galleryRoot.classList.add('visible');
      });

      // Scroll into view smoothly if needed (but not forced)
      setTimeout(() => {
        galleryRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 300);
    });
  });
}

function _populateInlineGallery(root, files, type = 'image', title = '') {
  // Clear existing
  root.innerHTML = '';

  // Optional header
  if (title) {
    const h = document.createElement('div');
    h.className = 'proj-inline-header';
    h.textContent = title;
    root.appendChild(h);
  }

  const grid = document.createElement('div');
  grid.className = 'proj-inline-grid';

  // Create items
  files.forEach((f, idx) => {
    const item = document.createElement('div');
    item.className = 'proj-inline-item';
    item.setAttribute('data-title', f.title || `Item ${idx+1}`);

    if (type === 'video' && (f.src || '').match(/\.mp4|\.webm|\.ogg/i)) {
      const v = document.createElement('video');
      v.src = f.src || f;
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.preload = 'metadata';
      v.className = 'proj-inline-media';
      v.style.width = '100%';
      v.style.height = '100%';
      v.style.objectFit = 'cover';
      v.addEventListener('mouseenter', () => v.play().catch(()=>{}));
      v.addEventListener('mouseleave', () => v.pause());
      item.appendChild(v);
    } else {
      const img = document.createElement('img');
      img.className = 'proj-inline-media';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.alt = f.title || '';
      img.src = f.src || f;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'cover';
      item.appendChild(img);
    }

    grid.appendChild(item);

    // Simple entrance animation for items (staggered)
    item.style.opacity = '0';
    item.style.transform = 'translateY(10px)';
    setTimeout(() => {
      item.style.transition = 'opacity 360ms cubic-bezier(0.16,1,0.3,1), transform 360ms cubic-bezier(0.16,1,0.3,1)';
      item.style.opacity = '1';
      item.style.transform = 'translateY(0)';
    }, 80 * idx + 50);
  });

  root.appendChild(grid);
}

function _closeInlineGallery(grid, root, cards) {
  root.classList.remove('visible');
  // reverse card styles
  grid.classList.remove('proj-collapsed');
  cards.forEach(c => c.classList.remove('proj-small'));

  // remove content after animation
  setTimeout(() => { root.innerHTML = ''; }, 350);
}

// ────────────────────────────────────────────────────────────────
// Buka window galeri (dibiarkan sebagai fallback jika diperlukan)
// ────────────────────────────────────────────────────────────────
function _openGalleryWindow(title, files, type, catId = 'gallery') {
  const data = { title, files, type };
  sessionStorage.setItem('currentGalleryData', JSON.stringify(data));
  const win = window.open(`project-gallery.html?cat=${catId}`, '_blank');
  if (!win) {
    console.warn("Popup diblokir oleh browser.");
  }
}

// ────────────────────────────────────────────────────────────────
// Entrance animation
// ────────────────────────────────────────────────────────────────
function _setupEntranceAnim(container) {
  const cards = container.querySelectorAll('.proj-cat-card');
  if (!cards.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const idx = Array.from(cards).indexOf(entry.target);
        setTimeout(() => {
          entry.target.classList.add('proj-cat-visible');
        }, idx * 80);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  cards.forEach(card => observer.observe(card));
}
