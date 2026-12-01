// components/projects/index.js
import { loadComponent } from '../../js/shared/utils.js';
import { resolveMediaSrc } from '../../js/shared/store.js';
import { sortItemsByBrandOrder } from '../../js/shared/brand-filter.js';

export async function mountProjects(container, data) {
  if (!container) return;

  await loadComponent(container, './components/projects/projects.html');

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = './components/projects/projects.css';
  document.head.appendChild(link);

  const projects = data?.projects || {};
  const driveLink = container.querySelector('#proj-drive-link');
  if (driveLink && projects.driveUrl) {
    driveLink.href = projects.driveUrl;
  }

  // Update dynamic item counts (total in each category)
  const setCount = (id, len, singular, plural) => {
    const el = container.querySelector(id);
    if (el) el.textContent = `${len} ${len === 1 ? singular : plural}`;
  };
  setCount('#proj-count-graphic', (projects.graphic || []).length, 'Work', 'Works');
  setCount('#proj-count-video', (projects.video || []).length, 'Edit', 'Edits');
  setCount('#proj-count-photo', (projects.photo || []).length, 'Capture', 'Captures');
  setCount('#proj-count-code', (projects.code || []).length, 'Build', 'Builds');

  // Filter items marked for Home Preview (showInPreview !== false; fallback to all if none selected)
  const pickPreviewItems = (items = []) => {
    const selected = items.filter(x => x.showInPreview === true);
    return selected.length > 0 ? selected : items;
  };

  const resolveList = async (items = []) => {
    const chosen = pickPreviewItems(items);
    const resolved = await Promise.all(
      chosen.map(async (item) => ({
        ...item,
        src: await resolveMediaSrc(item.src)
      }))
    );
    return resolved.filter(x => x.src);
  };

  const companies = data?.companies || [];
  const brandOrder = projects?.galleryBrandOrder || [];
  const [graphicFiles, videoFiles, photoFilesAll, codeFiles] = await Promise.all([
    resolveList(sortItemsByBrandOrder(projects.graphic || [], companies, brandOrder)),
    resolveList(sortItemsByBrandOrder((projects.video || []).filter(v => v.type !== 'youtube'), companies, brandOrder)),
    resolveList(sortItemsByBrandOrder(projects.photo || [], companies, brandOrder)),
    resolveList(sortItemsByBrandOrder(projects.code || [], companies, brandOrder))
  ]);

  const photoImageFiles = photoFilesAll.filter(
    p => p.mediaType !== 'video' && !/\.(mov|mp4|webm)$/i.test(p.src)
  );

  _setInitialThumb(container, '#proj-cat-graphic .proj-cat-thumb', graphicFiles[0]?.src, graphicFiles[0]?.fitMode, graphicFiles[0]?.imageScale);
  _setInitialThumb(container, '#proj-cat-photo .proj-cat-thumb', photoImageFiles[0]?.src);
  _setInitialThumb(container, '#proj-cat-video video', videoFiles[0]?.src);
  _setInitialThumb(container, '#proj-cat-code .proj-code-preview', codeFiles[0]?.src);

  _setupVideoAutoPlay(container);
  _setupCategoryClicks(container);
  _setupSlideshows(container, {
    graphic: graphicFiles,
    video: videoFiles,
    photo: photoImageFiles,
    code: codeFiles
  });
}

function _applyFitMode(el, fitMode, imageScale = 100) {
  if (!el || el.tagName === 'VIDEO') return;
  if (fitMode === 'contain') {
    el.style.objectFit = 'contain';
    el.style.padding = '24px';
  } else {
    el.style.objectFit = '';
    el.style.padding = '';
  }
  const scale = (imageScale || 100) / 100;
  el.style.transform = scale !== 1 ? `scale(${scale})` : '';
}

function _setInitialThumb(container, selector, src, fitMode, imageScale) {
  const el = container.querySelector(selector);
  if (!el || !src) return;
  el.onerror = () => {
    el.style.opacity = '0';
  };
  _applyFitMode(el, fitMode, imageScale);
  el.src = src;
  if (el.tagName === 'VIDEO') {
    el.preload = 'auto';
  }
}

function _setupVideoAutoPlay(container) {
  const video = container.querySelector('#proj-cat-video video');
  if (!video) return;
  video.play().catch(() => {});
}

// Smooth ease-out dissolve transition (replaces harsh blue wipe)
function _setupSlideshows(container, lists) {
  const FADE_DURATION = 420;
  const INTERVAL_DURATION = 3400;

  function startFadeCycle(mediaEl, files, isVideo = false) {
    if (!mediaEl || !files || files.length <= 1) return;
    let idx = 0;

    const swapSmoothly = async (item) => {
      const nextSrc = item.src;
      mediaEl.classList.add('is-fading');
      await new Promise(r => setTimeout(r, FADE_DURATION));

      mediaEl.style.opacity = '';
      if (isVideo) {
        try { mediaEl.pause(); } catch {}
        mediaEl.src = nextSrc;
        mediaEl.load();
        mediaEl.play().catch(() => {});
      } else {
        _applyFitMode(mediaEl, item.fitMode, item.imageScale);
        mediaEl.src = nextSrc;
      }

      requestAnimationFrame(() => {
        mediaEl.classList.remove('is-fading');
      });
    };

    if (isVideo) {
      const monitorVideoTime = () => {
        if (mediaEl.duration && !mediaEl.paused) {
          const fadeStartTime = mediaEl.duration - (FADE_DURATION / 1000);
          if (mediaEl.currentTime >= fadeStartTime) {
            idx = (idx + 1) % files.length;
            swapSmoothly(files[idx]);
            setTimeout(() => requestAnimationFrame(monitorVideoTime), FADE_DURATION * 2 + 150);
            return;
          }
        }
        requestAnimationFrame(monitorVideoTime);
      };
      mediaEl.play().catch(() => {});
      requestAnimationFrame(monitorVideoTime);
    } else {
      setInterval(async () => {
        const nextIdx = (idx + 1) % files.length;
        const nextItem = files[nextIdx];
        try {
          const tempImg = new Image();
          tempImg.src = nextItem.src;
          await tempImg.decode();
          await swapSmoothly(nextItem);
        } catch {
          // Skip missing image silently
        }
        idx = nextIdx;
      }, INTERVAL_DURATION);
    }
  }

  startFadeCycle(container.querySelector('#proj-cat-graphic .proj-cat-thumb'), lists.graphic, false);
  startFadeCycle(container.querySelector('#proj-cat-photo .proj-cat-thumb'), lists.photo, false);

  const videoEl = container.querySelector('#proj-cat-video video');
  if (videoEl) {
    videoEl.muted = true;
    videoEl.playsInline = true;
    startFadeCycle(videoEl, lists.video, true);
  }

  startFadeCycle(container.querySelector('#proj-cat-code .proj-code-preview'), lists.code, false);
}

function _setupCategoryClicks(container) {
  const cards = container.querySelectorAll('.proj-cat-card');
  const openCategory = (cat) => {
    switch (cat) {
      case 'graphic': window.location.href = './graphic-design'; break;
      case 'video':   window.location.href = './video-motion'; break;
      case 'photo':   window.location.href = './photography'; break;
      case 'code':    window.location.href = './web-projects'; break;
    }
  };
  cards.forEach(card => {
    card.addEventListener('click', () => openCategory(card.getAttribute('data-category')));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCategory(card.getAttribute('data-category'));
      }
    });
  });
}
