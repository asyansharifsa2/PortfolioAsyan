const folderPath = 'assets/projects/Code Project/';
const container = document.getElementById('gallery-container');

const projectFiles = [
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

projectFiles.forEach((p, i) => {
  const card = document.createElement('div');
  card.className = 'gal-item';
  card.setAttribute('data-title', p.title);
  card.style.animationDelay = `${(i * 0.1)}s`;
  card.style.width = '350px';
  
  const img = document.createElement('img');
  img.src = folderPath + p.img;
  
  card.appendChild(img);
  card.onclick = () => window.open(p.url, '_blank');
  
  container.appendChild(card);
});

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