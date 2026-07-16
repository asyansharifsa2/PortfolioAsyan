const folderPath = 'assets/projects/Photographi/';
const container = document.getElementById('gallery-container');
const counterElement = document.getElementById('karya-count');

const projectFiles = [
  "(1).MOV", "(2).JPG", "(3).JPG", "(4).JPG", "(5).JPG", 
  "(6).JPG", "(7).JPG", "(8).JPG", "(9).JPG", "(10).JPG", 
  "(13).JPG", "(14).JPG", "(15).JPG", "(16).JPG", "(17).JPG"
];

function getOrderNumber(filename) {
  const match = filename.match(/^\((\d+)\)/);
  return match ? parseInt(match[1]) : 999;
}

projectFiles.sort((a, b) => getOrderNumber(a) - getOrderNumber(b));

async function loadGallery() {
  for (let i = 0; i < projectFiles.length; i++) {
    const filename = projectFiles[i];
    const isVideo = filename.toLowerCase().endsWith('.mov');
    const mediaUrl = `${folderPath}${encodeURIComponent(filename)}`;
    
    const card = document.createElement('div');
    card.className = 'gal-item';
    card.setAttribute('data-title', filename);
    card.style.animationDelay = `${(i * 0.05)}s`;

    if (isVideo) {
      const vid = document.createElement('video');
      vid.src = mediaUrl; vid.muted = true; vid.loop = true; vid.playsInline = true;
      card.appendChild(vid);
      card.onmouseenter = () => vid.play().catch(()=>{});
      card.onmouseleave = () => vid.pause();
      card.onclick = () => openMedia(mediaUrl, filename, 'video');
    } else {
      const img = document.createElement('img');
      img.src = mediaUrl;
      card.appendChild(img);
      card.onclick = () => openMedia(mediaUrl, filename, 'image');
    }
    
    container.appendChild(card);
    counterElement.textContent = `${i + 1} KARYA`;
  }
}

function openMedia(src, title, type) {
  const lb = document.getElementById('lightbox');
  const img = document.getElementById('lb-img');
  const vid = document.getElementById('lb-video');
  
  if (type === 'video') {
    img.style.display = 'none';
    vid.style.display = 'block';
    vid.src = src;
    vid.muted = false;
    vid.volume = 1.0;
    vid.play().catch(e => console.log("Manual play required"));
  } else {
    vid.style.display = 'none';
    vid.pause();
    img.style.display = 'block';
    img.src = src;
  }
  document.getElementById('lb-caption').textContent = title;
  lb.classList.add('active');
}

function closeLightbox(e) {
  if (e && e.target !== e.currentTarget) return;
  document.getElementById('lightbox').classList.remove('active');
  document.getElementById('lb-video').pause();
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
// Panggil fungsi ini agar galeri mulai dimuat saat file JS dieksekusi
document.addEventListener('DOMContentLoaded', () => {
  loadGallery();
});