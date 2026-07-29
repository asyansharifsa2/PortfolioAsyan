import { loadComponent } from '../../js/shared/utils.js';

// ─────────────────────────────────────────────────────────────────────────────
// DETAILED GALLERY DATA & DIRECTORY CONFIG
// ─────────────────────────────────────────────────────────────────────────────

// --- GRAPHIC DESIGN ---
const GRAPHIC_BASE = "assets/projects/Graphic Design/";
const GRAPHIC_NAMES = [
  "(1) Logo ArtwarsFestival 2025.png",
  "(2) Desain Text ArtwarsFestival 2025.png",
  "(3) Desain Text Smancio competition 2025.png",
  "(4) Poster Anca Temaram.jpg",
  "(5) Poster Swaratma v1.png",
  "(6) Poster Swaratma v2.png",
  "(7) Feeds.jpg",
  "(8) Backdrop Artwars Festival 2024.jpg",
  "(9) Backdrop Artwars Festiva 2025.jpg",
  "(10) Cover book.jpg",
  "(11) Map Bcc.jpg",
  "(12) Feeds Comingsoon Raimuna Ranting.jpg",
  "(13) Poster Coming soon Smancio Competition.jpg",
  "(15) Backdrop Maulid Nabi.png",
  "(16) Banner Artwars Fest.png",
  "(17) Feeds Smancio Artvolution.png",
  "(18) Feeds Organigram OSIS.png",
  "(19) Feeds Organigram Ketua Ekskul.png",
  "(20) Poster List Lomba Smancio Competition 2025.jpg",
  "(21) Frame SG Smancio Competition 2025.jpg",
  "(22) Barcket list Smancio Competition 2025.jpg",
  "(23) Poster Coming Soon Smancio Competition 2024.jpg",
  "(24) Frame SG Smancio Competition 2024.jpg",
  "(25) Feeds Call To Action.jpg",
  "(26) Feeds Smancio Competition 2025.jpg",
  "(27) Feeds MPLS 2025.jpg"
];

// --- PHOTOGRAPHY ---
const PHOTO_BASE = "assets/projects/Photographi/";
const PHOTO_NAMES = [
  "(1).MOV", "(2).JPG", "(3).JPG", "(4).JPG", "(5).JPG",
  "(6).JPG", "(7).JPG", "(8).JPG", "(9).JPG", "(10).JPG",
  "(13).JPG", "(14).JPG", "(15).JPG", "(16).JPG", "(17).JPG"
];

// --- VIDEO & MOTION GRAPHIC ---
const VIDEO_BASE = "assets/projects/Video & Motion Graphic/";
const VIDEO_ITEMS = [
  "(1) Intro Vlog.mp4",
  "(2) Logo Animasi MPLS.mp4",
  "(3) Psycho AMV.mp4",
  "(4) Treasure AMV.mp4",
  "(5) Branding Content.mp4",
  "(6) Reels Coming soon Artwars Festival 2025.mp4",
  "(7) Trailer Artwars Festival 2025.mp4",
  "(8) Twibbon Mpls 2025.mp4",
  {
    isYouTube: true,
    id: "r7RIEAfTHK4",
    title: "(8) Podcast"
  }
];

// --- CODE/WEB PROJECT ---
const CODE_BASE = "assets/projects/Code Project/";
const CODE_ITEMS = [
  {
    title: "Smart Vault",
    img: "SmartVault.png",
    url: "https://asyansharifsa2.github.io/Smart-Vault/"
  },
  {
    title: "Curhatkuy",
    img: "Curhatkuy.jpg",
    url: "https://www.figma.com/design/FtckYsM6LscxmrKIJAqqsp/Revan-Anjas-Pratama-s-team-library"
  }
];

// Helper functions for sorting & title parsing
function getOrderNumber(filename) {
  const match = filename.match(/^\((\d+)\)/);
  return match ? parseInt(match[1]) : 999;
}

function getCleanTitle(filename) {
  return filename
    .replace(/^\(\d+\)\s*/, "")
    .replace(/\.[^/.]+$/, "");
}

// ─────────────────────────────────────────────────────────────────────────────

export async function mountProjects(container) {
  if (!container) return;

  // 1. Inject HTML
  await loadComponent(container, './components/projects/projects.html');

  // 2. Load CSS
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/projects/projects.css';
  document.head.appendChild(link);

  // 3. Setup slideshows on 4 preview cards (identical wipe transition logic)
  _setupSlideshows(container);

  // 4. Entrance animation
  _setupEntranceAnim(container);

  // 5. Setup single-page dynamic display expansion system
  _setupDynamicExpansion(container);
}

// ─────────────────────────────────────────────────────────────────────────────
// Slideshow Preview otomatis (No Lag & No Jitter)
// ─────────────────────────────────────────────────────────────────────────────
function _setupSlideshows(container) {
  const WIPE_DURATION = 500;
  const INTERVAL_DURATION = 2500;

  function startWipeCycle(mediaEl, overlayEl, files, isVideo=false) {
    if (!mediaEl || !overlayEl || !files || files.length <= 1) return;
    let idx = 0;

    overlayEl.style.willChange = 'transform';

    const playWipe = async (nextSrc) => {
      overlayEl.style.display = 'block';
      overlayEl.style.transition = `transform ${WIPE_DURATION}ms cubic-bezier(0.4, 0, 0.2, 1)`;
      overlayEl.style.transform = 'translateX(0)';

      await new Promise(r => setTimeout(r, WIPE_DURATION));

      if (isVideo) {
        try { mediaEl.pause(); } catch(e){}
        mediaEl.src = nextSrc;
        mediaEl.load();
        mediaEl.play().catch(()=>{});
      } else {
        mediaEl.src = nextSrc;
      }

      overlayEl.style.transition = `transform ${WIPE_DURATION}ms cubic-bezier(0.4, 0, 0.2, 1)`;
      overlayEl.style.transform = 'translateX(-100%)';

      await new Promise(r => setTimeout(r, WIPE_DURATION));

      overlayEl.style.display = 'none';
      overlayEl.style.transition = 'none';
      overlayEl.style.transform = 'translateX(100%)';
    };

    if (isVideo) {
      const monitorVideoTime = () => {
        if (mediaEl.duration && !mediaEl.paused) {
          const wipeStartTime = mediaEl.duration - (WIPE_DURATION / 1000);
          
          if (mediaEl.currentTime >= wipeStartTime) {
            idx = (idx + 1) % files.length;
            const nextSrc = files[idx].src || files[idx];
            
            playWipe(nextSrc);
            
            setTimeout(() => {
              requestAnimationFrame(monitorVideoTime);
            }, WIPE_DURATION * 2 + 100); 
            return;
          }
        }
        requestAnimationFrame(monitorVideoTime);
      };

      mediaEl.play().catch(()=>{});
      requestAnimationFrame(monitorVideoTime);

    } else {
      setInterval(async () => {
        const nextIdx = (idx + 1) % files.length;
        const nextSrc = files[nextIdx].src || files[nextIdx];

        try {
          const tempImg = new Image();
          tempImg.src = nextSrc;
          await tempImg.decode();
        } catch(e) {}

        await playWipe(nextSrc);
        idx = nextIdx;
      }, INTERVAL_DURATION);
    }
  }

  // Graphic Preview
  const graphicImg = container.querySelector('#proj-cat-graphic .proj-cat-thumb');
  const graphicOverlay = container.querySelector('#proj-cat-graphic .proj-cat-wipe-overlay');
  const graphicPreviews = GRAPHIC_NAMES.slice(0, 3).map(name => `${GRAPHIC_BASE}${encodeURIComponent(name)}`);
  if (graphicImg && graphicOverlay) startWipeCycle(graphicImg, graphicOverlay, graphicPreviews, false);

  // Photo Preview
  const photoImg = container.querySelector('#proj-cat-photo .proj-cat-thumb');
  const photoOverlay = container.querySelector('#proj-cat-photo .proj-cat-wipe-overlay');
  const photoPreviews = PHOTO_NAMES.slice(1, 4).map(name => `${PHOTO_BASE}${encodeURIComponent(name)}`);
  if (photoImg && photoOverlay) startWipeCycle(photoImg, photoOverlay, photoPreviews, false);

  // Video Preview
  const videoEl = container.querySelector('#proj-cat-video video');
  const videoOverlay = container.querySelector('#proj-cat-video .proj-cat-wipe-overlay');
  const videoPreviews = VIDEO_ITEMS.filter(item => typeof item === 'string').slice(0, 3).map(name => `${VIDEO_BASE}${encodeURIComponent(name)}`);
  if (videoEl && videoOverlay) {
    videoEl.muted = true;
    videoEl.playsInline = true;
    startWipeCycle(videoEl, videoOverlay, videoPreviews, true);
  }

  // Code Preview
  const codeImg = container.querySelector('#proj-cat-code .proj-code-preview');
  const codeOverlay = container.querySelector('#proj-cat-code .proj-cat-wipe-overlay');
  const codePreviews = CODE_ITEMS.map(item => `${CODE_BASE}${item.img}`);
  if (codeImg && codeOverlay) startWipeCycle(codeImg, codeOverlay, codePreviews, false);
}

// ─────────────────────────────────────────────────────────────────────────────
// Entrance Animation
// ─────────────────────────────────────────────────────────────────────────────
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

// ─────────────────────────────────────────────────────────────────────────────
// DYNAMIC EXPANSION VIEW & INLINE LIGHTBOX SETUP
// ─────────────────────────────────────────────────────────────────────────────
function _setupDynamicExpansion(container) {
  const grid = container.querySelector('#proj-categories-grid');
  const cards = container.querySelectorAll('.proj-cat-card');
  const expView = container.querySelector('#proj-expansion-view');
  const expTitle = container.querySelector('#proj-expansion-title');
  const expCount = container.querySelector('#proj-expansion-count');
  const expGrid = container.querySelector('#proj-expansion-grid');
  const closeBtn = container.querySelector('#proj-expansion-close-btn');

  // Shared Lightbox elements
  const lightbox = container.querySelector('#proj-lightbox');
  const lbImg = container.querySelector('#proj-lb-img');
  const lbVideo = container.querySelector('#proj-lb-video');
  const lbIframe = container.querySelector('#proj-lb-iframe');
  const lbCaption = container.querySelector('#proj-lb-caption');
  const lbCloseBtn = container.querySelector('#proj-lightbox-close-btn');

  let activeCategory = null;

  // Function to collapse details and restore 4 cards
  const collapseAll = () => {
    activeCategory = null;
    grid.classList.remove('compact-grid');
    cards.forEach(c => {
      c.classList.remove('compact-card', 'expanded-active');
    });

    if (typeof gsap !== 'undefined') {
      gsap.to(expView, {
        opacity: 0,
        y: 20,
        duration: 0.4,
        ease: "power2.in",
        onComplete: () => {
          expView.classList.add('hidden');
          expView.style.display = 'none';
          expGrid.innerHTML = '';
        }
      });
    } else {
      expView.classList.add('hidden');
      expView.style.display = 'none';
      expGrid.innerHTML = '';
    }

    // Scroll back to top of projects cleanly
    const projHeader = container.querySelector('.proj-section-header');
    if (projHeader) {
      projHeader.scrollIntoView({ behavior: 'smooth' });
    }
  };

  closeBtn.addEventListener('click', collapseAll);

  // Setup cards clicks
  cards.forEach(card => {
    card.addEventListener('click', () => {
      const cat = card.getAttribute('data-category');

      // If already active, close it
      if (activeCategory === cat) {
        collapseAll();
        return;
      }

      activeCategory = cat;

      // Adjust card sizes
      grid.classList.add('compact-grid');
      cards.forEach(c => {
        if (c === card) {
          c.classList.add('expanded-active');
          c.classList.remove('compact-card');
        } else {
          c.classList.add('compact-card');
          c.classList.remove('expanded-active');
        }
      });

      // Render items
      _renderCategoryGallery(cat, expGrid, expTitle, expCount, openLightbox);

      // Show expansion with smooth GSAP transition
      expView.classList.remove('hidden');
      expView.style.display = 'block';

      if (typeof gsap !== 'undefined') {
        gsap.fromTo(expView,
          { opacity: 0, y: 35 },
          { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }
        );
      }

      // Smoothly scroll the expansion header into view
      setTimeout(() => {
        expView.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 300);
    });
  });

  // Lightbox functions
  function openLightbox(src, title, type, youtubeId = null) {
    lightbox.style.display = 'flex';
    lightbox.classList.add('active');

    // Reset everything
    lbImg.style.display = 'none';
    lbVideo.style.display = 'none';
    lbIframe.style.display = 'none';
    lbVideo.pause();
    lbVideo.src = '';
    lbIframe.src = '';

    lbCaption.textContent = title;

    if (type === 'image') {
      lbImg.src = src;
      lbImg.style.display = 'block';
    } else if (type === 'video') {
      lbVideo.src = src;
      lbVideo.style.display = 'block';
      lbVideo.muted = false;
      lbVideo.volume = 1.0;
      lbVideo.load();
      lbVideo.play().catch(()=>{});
    } else if (type === 'youtube') {
      lbIframe.src = `https://www.youtube.com/embed/${youtubeId}?autoplay=1`;
      lbIframe.style.display = 'block';
    }
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    setTimeout(() => {
      lightbox.style.display = 'none';
      lbVideo.pause();
      lbVideo.src = '';
      lbIframe.src = '';
    }, 300);
  }

  lbCloseBtn.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) {
      closeLightbox();
    }
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// RENDER GALLERY ITEMS
// ─────────────────────────────────────────────────────────────────────────────
function _renderCategoryGallery(category, expGrid, expTitle, expCount, openLightbox) {
  expGrid.innerHTML = '';

  // Ensure custom cursor hint displays nicely
  const circle = document.getElementById('Circle');

  const addCursorHover = (el) => {
    el.addEventListener('mouseenter', () => {
      if (circle) circle.classList.add('hover-interactive');
    });
    el.addEventListener('mouseleave', () => {
      if (circle) circle.classList.remove('hover-interactive');
    });
  };

  if (category === 'graphic') {
    expTitle.textContent = "Graphic Design Collection";

    // Sort items matching getOrderNumber
    const sortedGraphics = [...GRAPHIC_NAMES].sort((a, b) => getOrderNumber(a) - getOrderNumber(b));
    expCount.textContent = `${sortedGraphics.length} KARYA`;

    sortedGraphics.forEach((filename, i) => {
      const cleanTitle = getCleanTitle(filename);
      const imgUrl = `${GRAPHIC_BASE}${encodeURIComponent(filename)}`;

      const card = document.createElement('div');
      card.className = 'gal-item gal-item-graphic';
      card.setAttribute('data-title', cleanTitle);
      card.style.animationDelay = `${(i * 0.04)}s`;
      card.style.width = '280px'; // responsive default width

      const img = document.createElement('img');
      img.src = imgUrl;
      img.alt = cleanTitle;
      img.loading = "lazy";

      card.appendChild(img);
      addCursorHover(card);

      card.onclick = () => openLightbox(imgUrl, cleanTitle, 'image');
      expGrid.appendChild(card);
    });

  } else if (category === 'photo') {
    expTitle.textContent = "Photography Gallery";

    const sortedPhotos = [...PHOTO_NAMES].sort((a, b) => getOrderNumber(a) - getOrderNumber(b));
    expCount.textContent = `${sortedPhotos.length} KARYA`;

    sortedPhotos.forEach((filename, i) => {
      const mediaUrl = `${PHOTO_BASE}${encodeURIComponent(filename)}`;
      const isVideo = filename.toLowerCase().endsWith('.mov');

      const card = document.createElement('div');
      card.className = 'gal-item gal-item-photo';
      card.setAttribute('data-title', filename);
      card.style.animationDelay = `${(i * 0.05)}s`;
      card.style.width = '280px';

      if (isVideo) {
        const vid = document.createElement('video');
        vid.src = mediaUrl;
        vid.muted = true;
        vid.loop = true;
        vid.playsInline = true;
        vid.preload = "metadata";
        card.appendChild(vid);

        card.onmouseenter = () => {
          vid.play().catch(()=>{});
          if (circle) circle.classList.add('hover-interactive');
        };
        card.onmouseleave = () => {
          vid.pause();
          if (circle) circle.classList.remove('hover-interactive');
        };

        card.onclick = () => openLightbox(mediaUrl, filename, 'video');
      } else {
        const img = document.createElement('img');
        img.src = mediaUrl;
        img.alt = filename;
        img.loading = "lazy";
        card.appendChild(img);
        addCursorHover(card);

        card.onclick = () => openLightbox(mediaUrl, filename, 'image');
      }

      expGrid.appendChild(card);
    });

  } else if (category === 'video') {
    expTitle.textContent = "Video & Motion Graphic";

    const sortedVideos = [...VIDEO_ITEMS].sort((a, b) => {
      const nameA = typeof a === 'string' ? a : a.title;
      const nameB = typeof b === 'string' ? b : b.title;
      return getOrderNumber(nameA) - getOrderNumber(nameB);
    });
    expCount.textContent = `${sortedVideos.length} KARYA`;

    sortedVideos.forEach((item, i) => {
      const cleanTitle = getCleanTitle(item);

      const card = document.createElement('div');
      card.className = 'gal-item gal-item-video';
      card.setAttribute('data-title', cleanTitle);
      card.style.animationDelay = `${(i * 0.05)}s`;
      card.style.width = '320px';

      if (item.isYouTube) {
        const img = document.createElement('img');
        img.src = `https://img.youtube.com/vi/${item.id}/maxresdefault.jpg`;
        img.alt = cleanTitle;

        const playIcon = document.createElement('div');
        playIcon.className = 'play-icon yt-icon';

        card.appendChild(img);
        card.appendChild(playIcon);
        addCursorHover(card);

        card.onclick = () => openLightbox(null, cleanTitle, 'youtube', item.id);
      } else {
        const vidUrl = `${VIDEO_BASE}${encodeURIComponent(item)}`;
        const vid = document.createElement('video');
        vid.src = vidUrl;
        vid.muted = true;
        vid.loop = true;
        vid.playsInline = true;
        vid.preload = "metadata";

        vid.addEventListener('loadedmetadata', () => {
          if (vid.duration && !isNaN(vid.duration)) {
            vid.currentTime = vid.duration * 0.4;
          }
        });

        card.onmouseenter = () => {
          vid.play().catch(()=>{});
          if (circle) circle.classList.add('hover-interactive');
        };
        card.onmouseleave = () => {
          vid.pause();
          if (vid.duration && !isNaN(vid.duration)) {
            vid.currentTime = vid.duration * 0.4;
          }
          if (circle) circle.classList.remove('hover-interactive');
        };

        const playIcon = document.createElement('div');
        playIcon.className = 'play-icon';

        card.appendChild(vid);
        card.appendChild(playIcon);

        card.onclick = () => openLightbox(vidUrl, cleanTitle, 'video');
      }

      expGrid.appendChild(card);
    });

  } else if (category === 'code') {
    expTitle.textContent = "Web & Code Projects";
    expCount.textContent = `${CODE_ITEMS.length} KARYA`;

    CODE_ITEMS.forEach((item, i) => {
      const card = document.createElement('div');
      card.className = 'gal-item gal-item-code';
      card.setAttribute('data-title', item.title);
      card.style.animationDelay = `${(i * 0.1)}s`;
      card.style.width = '350px';

      const img = document.createElement('img');
      img.src = `${CODE_BASE}${item.img}`;
      img.alt = item.title;

      card.appendChild(img);
      addCursorHover(card);

      card.onclick = () => window.open(item.url, '_blank');
      expGrid.appendChild(card);
    });
  }
}
