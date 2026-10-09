const folderPath = 'assets/projects/Video & Motion Graphic/';

const container = document.getElementById('gallery-container');
const counterElement = document.getElementById('karya-count');
const filterTabs = document.getElementById('filter-tabs');
const emptyState = document.getElementById('empty-state');

const CATEGORIES = [
  'All',
  'Motion Graphics & Animation',
  'Brand Content & Segments',
  'Long-Form Edits',
  'Reels & Short-Form',
  'AI Edit (AI-Assisted & Generative Workflows)'
];

const projectFiles = [
  {
    title: 'Intro Vlog',
    file: '(1) Intro Vlog.mp4',
    category: 'Motion Graphics & Animation',
    type: 'local'
  },
  {
    title: 'Logo Animasi MPLS',
    file: '(2) Logo Animasi MPLS.mp4',
    category: 'Motion Graphics & Animation',
    type: 'local'
  },
  {
    title: 'Psycho AMV',
    file: '(3) Psycho AMV.mp4',
    category: 'Long-Form Edits',
    type: 'local'
  },
  {
    title: 'Treasure AMV',
    file: '(4) Treasure AMV.mp4',
    category: 'Long-Form Edits',
    type: 'local'
  },
  {
    title: 'Branding Content',
    file: '(5) Branding Content.mp4',
    category: 'Brand Content & Segments',
    type: 'local'
  },
  {
    title: 'Reels Coming soon Artwars Festival 2025',
    file: '(6) Reels Coming soon Artwars Festival 2025.mp4',
    category: 'Reels & Short-Form',
    type: 'local'
  },
  {
    title: 'Trailer Artwars Festival 2025',
    file: '(7) Trailer Artwars Festival 2025.mp4',
    category: 'Brand Content & Segments',
    type: 'local'
  },
  {
    title: 'Twibbon Mpls 2025',
    file: '(8) Twibbon Mpls 2025.mp4',
    category: 'Brand Content & Segments',
    type: 'local'
  },
  {
    title: 'Ventura Id',
    file: '(9) Ventura Id.mp4',
    category: 'AI Edit (AI-Assisted & Generative Workflows)',
    type: 'local'
  },
  {
    title: 'Kaven Edit',
    file: '(10) Kaven Edit.mp4',
    category: 'AI Edit (AI-Assisted & Generative Workflows)',
    type: 'local'
  },
  {
    title: 'Kaven Edit 2',
    file: '(11) Kaven Edit.mp4',
    category: 'AI Edit (AI-Assisted & Generative Workflows)',
    type: 'local'
  },
  {
    title: 'Kaven Edit 3',
    file: '(12) Kaven Edit.mp4',
    category: 'AI Edit (AI-Assisted & Generative Workflows)',
    type: 'local'
  },
  {
    title: 'Kaven Edit 4',
    file: '(13) Kaven Edit.mp4',
    category: 'AI Edit (AI-Assisted & Generative Workflows)',
    type: 'local'
  },
  {
    title: 'Kaven Edit 5',
    file: '(14) Kaven Edit.mp4',
    category: 'AI Edit (AI-Assisted & Generative Workflows)',
    type: 'local'
  },
  {
    title: 'Kaven Edit 6',
    file: '(15) Kaven Edit.mp4',
    category: 'AI Edit (AI-Assisted & Generative Workflows)',
    type: 'local'
  },
  {
    title: 'Podcast',
    id: 'r7RIEAfTHK4',
    category: 'Brand Content & Segments',
    type: 'youtube'
  }
];

let activeFilter = 'All';

function getOrderNumber(item) {
  const match = item.title.match(/^\((\d+)\)/);
  return match ? parseInt(match[1], 10) : 999;
}

projectFiles.sort((a, b) => getOrderNumber(a) - getOrderNumber(b));

function renderFilterTabs() {
  filterTabs.innerHTML = '';
  
  CATEGORIES.forEach((category) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `filter-btn ${category === activeFilter ? 'active' : ''}`;
    button.textContent = category;
    button.addEventListener('click', () => {
      activeFilter = category;
      renderFilterTabs();
      renderGallery();
    });
    filterTabs.appendChild(button);
  });
}

function getFilteredItems() {
  if (activeFilter === 'All') return projectFiles;
  return projectFiles.filter(item => item.category === activeFilter);
}

function renderGallery() {
  const filtered = getFilteredItems();
  
  container.innerHTML = '';
  counterElement.textContent = `${filtered.length} KARYA`;
  
  if (!filtered.length) {
    emptyState.classList.add('active');
    return;
  }
  
  emptyState.classList.remove('active');
  
  filtered.forEach((item, index) => {
    const card = document.createElement('div');
    card.className = 'gal-item';
    card.setAttribute('data-title', item.title);
    card.style.animationDelay = `${index * 0.05}s`;
    
    if (item.type === 'youtube') {
      const imgElement = document.createElement('img');
      imgElement.src = `https://img.youtube.com/vi/${item.id}/maxresdefault.jpg`;
      imgElement.alt = item.title;
      
      const playIcon = document.createElement('div');
      playIcon.className = 'play-icon yt-icon';
      
      card.onclick = () => openYouTube(item.id, item.title);
      card.appendChild(imgElement);
      card.appendChild(playIcon);
    } else {
      const vidUrl = `${folderPath}${encodeURIComponent(item.file)}`;
      const vidElement = document.createElement('video');
      vidElement.src = vidUrl;
      vidElement.muted = true;
      vidElement.loop = true;
      vidElement.playsInline = true;
      vidElement.preload = 'metadata';
      
      vidElement.addEventListener('loadedmetadata', () => {
        if (vidElement.duration && !isNaN(vidElement.duration)) {
          vidElement.currentTime = vidElement.duration * 0.4;
        }
      });
      
      card.onmouseenter = () => vidElement.play().catch(() => {});
      card.onmouseleave = () => {
        vidElement.pause();
        if (vidElement.duration && !isNaN(vidElement.duration)) {
          vidElement.currentTime = vidElement.duration * 0.4;
        }
      };
      
      card.onclick = () => openLocalVideo(vidUrl, item.title);
      
      const playIcon = document.createElement('div');
      playIcon.className = 'play-icon';
      
      card.appendChild(vidElement);
      card.appendChild(playIcon);
    }
    
    container.appendChild(card);
  });
}

function openLocalVideo(src, title) {
  const lb = document.getElementById('lightbox');
  const video = document.getElementById('lb-video');
  const iframe = document.getElementById('lb-iframe');
  
  iframe.style.display = 'none';
  
  video.pause();
  video.currentTime = 0;
  
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');
  video.muted = false;
  video.volume = 1.0;
  video.src = src;
  video.style.display = 'block';
  
  document.getElementById('lb-caption').textContent = title;
  lb.classList.add('active');
  
  video.load();
  
  setTimeout(() => {
    video.play().catch(() => {});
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
  } catch (e) {
    console.warn('Session storage error:', e);
  }
  
  window.location.assign('index.html?skipIntro=true#main-content');
}

renderFilterTabs();
renderGallery();