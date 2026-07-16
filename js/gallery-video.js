const folderPath = 'assets/projects/Video & Motion Graphic/';
const container = document.getElementById('gallery-container');
const counterElement = document.getElementById('karya-count');

const projectFiles = [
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
  },
];

function getOrderNumber(item) {
  const filename = typeof item === 'string' ? item : item.title;
  const match = filename.match(/^\((\d+)\)/);
  return match ? parseInt(match[1]) : 999;
}

function getCleanTitle(item) {
  const filename = typeof item === 'string' ? item : item.title;
  return filename.replace(/^\(\d+\)\s*/, "").replace(/\.[^/.]+$/, "");  
}

projectFiles.sort((a, b) => getOrderNumber(a) - getOrderNumber(b));

function getVideoMetadata(url) {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.onloadedmetadata = () => resolve({ width: video.videoWidth, height: video.videoHeight, duration: video.duration });
    video.onerror = () => resolve(null);
    video.src = url;
  });
}

async function loadGallery() {
  let validCount = 0;
  counterElement.textContent = "MEMUAT...";

  for (let i = 0; i < projectFiles.length; i++) {
    const item = projectFiles[i];
    const cleanTitle = getCleanTitle(item);
    
    // Buat card tanpa menunggu metadata
    validCount++;
    counterElement.textContent = `${validCount} KARYA`;

    const card = document.createElement('div');
    card.className = 'gal-item';
    card.setAttribute('data-title', cleanTitle);
    
    // Set rasio tetap 16/9 agar tidak butuh kalkulasi metadata

    if (item.isYouTube) {
      // YOUTUBE
      const imgElement = document.createElement('img');
      imgElement.src = `https://img.youtube.com/vi/${item.id}/maxresdefault.jpg`;
      imgElement.alt = cleanTitle;
      
      const playIcon = document.createElement('div');
      playIcon.className = 'play-icon yt-icon';
      
      card.onclick = () => openYouTube(item.id, cleanTitle);
      card.appendChild(imgElement);
      card.appendChild(playIcon);
    } else {
      // VIDEO LOKAL
      const vidUrl = `${folderPath}${encodeURIComponent(item)}`;
      const vidElement = document.createElement('video');
      vidElement.src = vidUrl;
      vidElement.muted = true;
      vidElement.loop = true;
      vidElement.playsInline = true;
      vidElement.preload = "metadata";
      
      // Event listener sederhana untuk memutar saat di-hover
      card.onmouseenter = () => vidElement.play().catch(()=>{});
      card.onmouseleave = () => {
        vidElement.pause();
        vidElement.currentTime = 0; // Reset ke awal
      };
      
      card.onclick = () => openLocalVideo(vidUrl, cleanTitle);
      
      const playIcon = document.createElement('div');
      playIcon.className = 'play-icon';
      
      card.appendChild(vidElement);
      card.appendChild(playIcon);
    }
    
    container.appendChild(card);
  }
}

// Jangan lupa panggil di paling bawah file:
loadGallery();

function openLocalVideo(src, title) {
  const lb = document.getElementById('lightbox');
  const video = document.getElementById('lb-video');
  const iframe = document.getElementById('lb-iframe');
  
  iframe.style.display = 'none';
  
  // Reset video state untuk ensure clean playback
  video.pause();
  video.currentTime = 0;
  
  // Set attributes SEBELUM src untuk ensure proper loading
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');
  video.muted = false;
  video.volume = 1.0;
  video.src = src;
  video.style.display = 'block';
  
  document.getElementById('lb-caption').textContent = title;
  lb.classList.add('active');
  
  // Load media
  video.load();
  
  // Attempt to play dengan delay kecil untuk ensure DOM ready
  setTimeout(() => {
    video.play().catch(e => {
      console.log("Autoplay blocked by browser. User can click play button on controls.");
    });
  }, 100);
}

function openYouTube(id, title) {
  const lb = document.getElementById('lightbox');
  const video = document.getElementById('lb-video');
  const iframe = document.getElementById('lb-iframe');
  
  video.style.display = 'none'; 
  video.pause();
  
  iframe.src = `https://www.youtube.com/embed/${id}?autoplay=1`;
  iframe.style.display = 'block';

  document.getElementById('lb-caption').textContent = title;
  lb.classList.add('active');
}

function closeLightbox(e) {
  if (e && e.target !== e.currentTarget) return; 
  
  const lb = document.getElementById('lightbox');
  const video = document.getElementById('lb-video');
  const iframe = document.getElementById('lb-iframe');
  
  lb.classList.remove('active');
  
  video.pause(); 
  video.src = ''; 
  iframe.src = ''; 
}

function goBackToMainContent() {
  try { 
    sessionStorage.setItem('skipIntro', 'true'); 
  } catch(e) {
    console.warn('Session storage error:', e);
  }
  
  // HAPUS logika history.back()
  // Paksa langsung ke URL agar main.js membaca status skipIntro dari awal
  window.location.assign('index.html?skipIntro=true#main-content');
}
