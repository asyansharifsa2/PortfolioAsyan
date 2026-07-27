const folderPath = 'assets/projects/Graphic%20Design/';
const container = document.getElementById('gallery-container');
const counterElement = document.getElementById('karya-count');

const projectFiles = [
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
"(27) Feeds MPLS 2025.jpg",
];

function getOrderNumber(filename) {
  const match = filename.match(/^\((\d+)\)/);
  return match ? parseInt(match[1]) : 999;
}

function getCleanTitle(filename) {
  return filename
    .replace(/^\(\d+\)\s*/, "") 
    .replace(/\.[^/.]+$/, "");  
}

projectFiles.sort((a, b) => getOrderNumber(a) - getOrderNumber(b));

function getImageSize(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function loadGalleryImages() {
  let validCount = 0;

  for (let i = 0; i < projectFiles.length; i++) {
    const filename = projectFiles[i];
    const imgUrl = `${folderPath}${encodeURIComponent(filename)}`; 
    const cleanTitle = getCleanTitle(filename);
    
    const size = await getImageSize(imgUrl);

    if (size) {
      validCount++;
      counterElement.textContent = `${validCount} KARYA`;

      const card = document.createElement('div');
      card.className = 'gal-item';
      card.setAttribute('data-title', cleanTitle);
      
      const baseHeight = 260;
      const aspectRatio = size.width / size.height;
      
      card.style.width = `${baseHeight * aspectRatio}px`;
      card.style.flexGrow = aspectRatio;
      card.style.animationDelay = `${(i * 0.04)}s`;

      const imgElement = document.createElement('img');
      imgElement.src = imgUrl;
      imgElement.alt = cleanTitle;
      imgElement.loading = "lazy";

      card.onclick = () => openImg(imgUrl, cleanTitle);

      card.appendChild(imgElement);
      container.appendChild(card);
    } else {
      console.error(`Gagal memuat file: ${filename}`);
    }
  }
}

function openImg(src, title) {
  const lb = document.getElementById('lightbox');
  const img = document.getElementById('lb-img');
  img.src = src; 
  img.style.display = 'block';
  document.getElementById('lb-caption').textContent = title;
  lb.classList.add('active');
}

function closeLightbox(e) {
  if (e && e.target !== e.currentTarget) return; 
  document.getElementById('lightbox').classList.remove('active');
  setTimeout(() => { document.getElementById('lb-img').src = ''; }, 300);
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

window.onload = loadGalleryImages;
