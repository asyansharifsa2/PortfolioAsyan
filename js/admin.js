// js/admin.js — Studio CMS Controller (Supabase Auth/DB/Storage + Local Preview Fallback)
import {
  ADMIN_PIN_KEY,
  DEFAULT_PIN,
  escapeHtml,
  getPortfolioData,
  resetPortfolioDraft,
  resolveMediaSrc,
  savePortfolioDraft
} from './shared/store.js';
import { clearAllMediaBlobs, saveMediaBlob } from './shared/media-db.js';
import { SUPABASE_CONFIG, isSupabaseConfigured } from './shared/supabase-config.js';

let state = null;
let activeWorkTab = 'graphic';
let activeWorkBrandFilter = 'ALL';
const collapsedWorkBrands = new Set();
let supabaseToken = sessionStorage.getItem('asyan_sb_token') || '';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function showToast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

function markUnsaved() {
  const ind = $('#draft-indicator');
  ind.textContent = 'Unsaved edits';
  ind.style.background = '#fef3c7';
}

function markSaved() {
  const ind = $('#draft-indicator');
  ind.textContent = isSupabaseConfigured() ? 'Ready to Publish' : 'Saved in Browser';
  ind.style.background = '#d1fae5';
}

function attachDragReorder(container, getList, onAfterReorder) {
  if (!container) return;
  let dragFromIdx = null;
  const items = container.querySelectorAll('[data-drag-idx]');
  items.forEach(el => {
    el.setAttribute('draggable', 'true');
    el.addEventListener('dragstart', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(e.target.tagName)) {
        e.preventDefault();
        return;
      }
      dragFromIdx = Number(el.dataset.dragIdx);
      el.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    el.addEventListener('dragend', () => {
      el.classList.remove('is-dragging');
      container.querySelectorAll('.drag-over').forEach(x => x.classList.remove('drag-over'));
    });
    el.addEventListener('dragover', (e) => {
      e.preventDefault();
      el.classList.add('drag-over');
    });
    el.addEventListener('dragleave', () => {
      el.classList.remove('drag-over');
    });
    el.addEventListener('drop', (e) => {
      e.preventDefault();
      el.classList.remove('drag-over');
      const toIdx = Number(el.dataset.dragIdx);
      if (dragFromIdx === null || dragFromIdx === toIdx) return;
      const list = getList();
      const [moved] = list.splice(dragFromIdx, 1);
      list.splice(toIdx, 0, moved);
      dragFromIdx = null;
      markUnsaved();
      onAfterReorder();
    });
  });
}

window.moveListItem = (section, idx, dir) => {
  let list = null;
  let rerender = null;
  if (section === 'tools') { list = state.about.tools; rerender = renderToolsAdmin; }
  else if (section === 'personal') { list = state.personalPhotos; rerender = renderPersonalPhotos; }
  else if (section === 'companies') { list = state.companies; rerender = () => { renderCompanies(); populateBrandSelect(); }; }
  else if (section === 'works') { list = state.projects[activeWorkTab]; rerender = renderWorks; }
  else if (section === 'impact') { list = state.impact; rerender = renderImpactAdmin; }
  else if (section === 'services') { list = state.services; rerender = renderServicesAdmin; }

  if (!list) return;
  const target = idx + dir;
  if (target < 0 || target >= list.length) return;
  const [moved] = list.splice(idx, 1);
  list.splice(target, 0, moved);
  markUnsaved();
  rerender();
};

function dragHeaderHtml(section, idx) {
  return `
    <div class="drag-handle-bar">
      <span><i class="fas fa-grip-vertical"></i> Drag #${idx + 1}</span>
      <span class="move-btns">
        <button type="button" class="move-btn" onclick="moveListItem('${section}', ${idx}, -1)" title="Move up/left">↑</button>
        <button type="button" class="move-btn" onclick="moveListItem('${section}', ${idx}, 1)" title="Move down/right">↓</button>
      </span>
    </div>
  `;
}

function extractYouTubeId(input = '') {
  const trimmed = input.trim();
  if (!trimmed) return '';
  const match = trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : trimmed;
}

async function uploadMedia(file, prefix) {
  if (isSupabaseConfigured() && supabaseToken) {
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase();
    const path = `${prefix}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const res = await fetch(`${SUPABASE_CONFIG.url}/storage/v1/object/${SUPABASE_CONFIG.bucket}/${path}`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_CONFIG.anonKey,
        Authorization: `Bearer ${supabaseToken}`,
        'Content-Type': file.type || 'application/octet-stream'
      },
      body: file
    });
    if (!res.ok) throw new Error(`Storage upload failed (${res.status})`);
    return `${SUPABASE_CONFIG.url}/storage/v1/object/public/${SUPABASE_CONFIG.bucket}/${path}`;
  }
  return await saveMediaBlob(`${prefix}_${Date.now()}`, file);
}

// ── AUTH GATE ──
function initAuth() {
  const gate = $('#admin-login-gate');
  const ws = $('#admin-workspace');
  const form = $('#login-form');

  if (isSupabaseConfigured()) {
    $('#auth-mode-badge').textContent = 'SUPABASE AUTH';
    $('#supabase-email-wrap').classList.remove('hidden');
    $('#pin-input').placeholder = 'Supabase Password';
    $('#btn-publish-supabase').classList.remove('hidden');
    $('#supabase-status-text').innerHTML = 'Mode saat ini: <strong>Supabase Connected</strong>. Klik <strong>Publish Live</strong> di atas untuk menyimpan langsung ke database.';
  }

  const isUnlocked = isSupabaseConfigured()
    ? Boolean(supabaseToken)
    : sessionStorage.getItem('asyan_admin_unlocked') === '1';

  if (isUnlocked) {
    gate.classList.add('hidden');
    ws.classList.remove('hidden');
    bootAdmin();
    return;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = $('#pin-input').value.trim();

    if (isSupabaseConfigured()) {
      const email = $('#admin-email-input').value.trim();
      try {
        const res = await fetch(`${SUPABASE_CONFIG.url}/auth/v1/token?grant_type=password`, {
          method: 'POST',
          headers: {
            apikey: SUPABASE_CONFIG.anonKey,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (!res.ok || !data.access_token) {
          throw new Error(data.error_description || 'Login failed');
        }
        supabaseToken = data.access_token;
        sessionStorage.setItem('asyan_sb_token', supabaseToken);
        gate.classList.add('hidden');
        ws.classList.remove('hidden');
        bootAdmin();
      } catch (err) {
        $('#login-error').textContent = err.message;
      }
      return;
    }

    const expected = localStorage.getItem(ADMIN_PIN_KEY) || DEFAULT_PIN;
    if (password === expected) {
      sessionStorage.setItem('asyan_admin_unlocked', '1');
      gate.classList.add('hidden');
      ws.classList.remove('hidden');
      bootAdmin();
    } else {
      $('#login-error').textContent = 'Incorrect PIN. Please try again.';
    }
  });
}

// ── BOOT WORKSPACE ──
async function bootAdmin() {
  state = structuredClone(await getPortfolioData(true));
  if (!Array.isArray(state.personalPhotos)) state.personalPhotos = [];
  if (!Array.isArray(state.companyTypes)) {
    state.companyTypes = ['Company', 'Client', 'Organization', 'Freelance', 'Leadership', 'Education'];
  }
  setupTabs();
  populateOverview();
  renderToolsAdmin();
  renderPersonalPhotos();
  populateCompanyTypes();
  renderCompanies();
  populateBrandSelect();
  renderWorks();
  populateSkillsAndContact();
  setupActions();
}

function setupTabs() {
  $$('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.tab-btn').forEach(b => b.classList.remove('active'));
      $$('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      $(`#tab-${btn.dataset.tab}`).classList.add('active');
      if (btn.dataset.tab === 'works') {
        populateBrandSelect();
        renderWorks();
      }
    });
  });

  $$('.subtab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.subtab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeWorkTab = btn.dataset.work;
      updateWorkFormUI();
      renderWorks();
    });
  });
}

// ── TAB 1: OVERVIEW ──
async function populateOverview() {
  const a = state.about;
  $('#adm-badge').value = a.badge || '';
  $('#adm-location-tag').value = a.locationTag || '';
  $('#adm-heading').value = a.heading || '';
  $('#adm-fullname').value = a.fullName || '';
  $('#adm-headline').value = a.headline || '';
  $('#adm-role-pills').value = (a.rolePills || []).join(', ');
  $('#adm-bio').value = a.bio || '';
  $('#adm-photo-url').value = a.photo || '';
  $('#adm-photo-preview').src = await resolveMediaSrc(a.photo) || './assets/Photo.jpg';

  $('#adm-photo-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const uri = await uploadMedia(file, 'profile');
    state.about.photo = uri;
    $('#adm-photo-url').value = uri;
    $('#adm-photo-preview').src = await resolveMediaSrc(uri);
    markUnsaved();
    showToast('Profile photo updated!');
  });

  $('#adm-photo-url').addEventListener('input', async (e) => {
    state.about.photo = e.target.value.trim();
    $('#adm-photo-preview').src = await resolveMediaSrc(state.about.photo);
    markUnsaved();
  });
}

// ── TAB 1B: TOOLS & PLATFORMS ──
async function renderToolsAdmin() {
  const list = $('#tools-admin-list');
  if (!list) return;
  const tools = state.about.tools || [];
  const icons = await Promise.all(tools.map(t => resolveMediaSrc(t.icon)));

  list.innerHTML = tools.map((t, idx) => `
    <div class="item-card" data-drag-idx="${idx}">
      ${dragHeaderHtml('tools', idx)}
      <div style="display:flex;align-items:center;gap:12px;">
        <img src="${escapeHtml(icons[idx] || t.icon)}" alt="${escapeHtml(t.name)}" style="width:42px;height:42px;object-fit:contain;border-radius:8px;border:1px solid #e2e8f0;padding:4px;" />
        <input type="text" class="flat-input" value="${escapeHtml(t.name)}" onchange="updateToolName(${idx}, this.value)" />
      </div>
      <div class="item-actions">
        <button class="flat-btn pink" onclick="deleteTool(${idx})"><i class="fas fa-trash"></i> Remove</button>
      </div>
    </div>
  `).join('');

  attachDragReorder(list, () => state.about.tools, renderToolsAdmin);
}

window.updateToolName = (idx, val) => {
  if (!state.about.tools?.[idx]) return;
  state.about.tools[idx].name = val.trim();
  markUnsaved();
};

window.deleteTool = (idx) => {
  state.about.tools.splice(idx, 1);
  renderToolsAdmin();
  markUnsaved();
};

// ── TAB 2: PERSONAL PHOTOS ──
async function renderPersonalPhotos() {
  const list = $('#pp-list');
  const photos = state.personalPhotos || [];
  const srcs = await Promise.all(photos.map(p => resolveMediaSrc(p.src)));

  list.innerHTML = photos.map((p, idx) => `
    <div class="item-card" data-drag-idx="${idx}">
      ${dragHeaderHtml('personal', idx)}
      ${srcs[idx] ? `<img class="item-thumb" src="${escapeHtml(srcs[idx])}" alt="${escapeHtml(p.caption)}" />` : ''}
      <div class="item-title">${escapeHtml(p.caption || 'Personal Photo')}</div>
      <div class="item-meta">${escapeHtml(p.tag || 'Behind the Work')}</div>
      <div class="item-actions">
        <button class="flat-btn pink" onclick="deletePersonalPhoto(${idx})"><i class="fas fa-trash"></i> Remove</button>
      </div>
    </div>
  `).join('');

  attachDragReorder(list, () => state.personalPhotos, renderPersonalPhotos);
}

window.deletePersonalPhoto = (idx) => {
  state.personalPhotos.splice(idx, 1);
  renderPersonalPhotos();
  markUnsaved();
};

// ── TAB 3: COMPANIES & BRANDS ──
function populateCompanyTypes(selectedVal = '') {
  const sel = $('#comp-type');
  if (!sel) return;
  const types = [...new Set([...(state.companyTypes || []), ...((state.companies || []).map(c => c.type).filter(Boolean))])];
  state.companyTypes = types;
  sel.innerHTML = types.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
  if (selectedVal && types.includes(selectedVal)) {
    sel.value = selectedVal;
  }
}

function populateBrandSelect() {
  const sel = $('#work-brand-select');
  if (!sel) return;
  const companies = state.companies || [];
  sel.innerHTML = `<option value="">-- Personal / General --</option>` +
    companies.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.company)}</option>`).join('');
  populateSubProjectSelect();
}

function getAllSubProjects(brandId = '', brandName = '') {
  const companies = state.companies || [];
  const list = [];
  companies.forEach(c => {
    const idMatch = brandId && c.id === brandId;
    const nameMatch = brandName && c.company && c.company.toLowerCase() === brandName.toLowerCase();
    if ((brandId || brandName) && !idMatch && !nameMatch) return;
    (c.subProjects || []).forEach(sp => {
      list.push({ id: sp.id, title: sp.title, companyId: c.id, companyName: c.company });
    });
  });
  return list;
}

function populateSubProjectSelect() {
  const spSel = $('#work-subproject-select');
  const brandSel = $('#work-brand-select');
  if (!spSel) return;
  const brandId = brandSel?.value || '';
  const subs = getAllSubProjects(brandId);
  spSel.innerHTML = `<option value="">-- None / General --</option>` +
    subs.map(sp => `<option value="${escapeHtml(sp.id)}">${escapeHtml(sp.title)}${!brandId ? ` (${escapeHtml(sp.companyName)})` : ''}</option>`).join('');
}

async function renderCompanies() {
  const list = $('#companies-list');
  const companies = state.companies || [];
  const logos = await Promise.all(companies.map(c => resolveMediaSrc(c.logo)));

  list.innerHTML = companies.map((c, idx) => `
    <div class="item-card" data-drag-idx="${idx}">
      ${dragHeaderHtml('companies', idx)}
      ${logos[idx] ? `<img class="item-thumb" style="object-fit:contain;padding:8px;" src="${escapeHtml(logos[idx])}" alt="${escapeHtml(c.company)}" />` : ''}
      <div class="item-title">${escapeHtml(c.company)}</div>
      <div class="item-meta"><strong>${escapeHtml(c.role)}</strong> • ${escapeHtml(c.type)}</div>
      <div class="item-meta">${escapeHtml(c.period || '')}</div>
      <div class="item-actions">
        <button class="flat-btn white" onclick="editCompany(${idx})"><i class="fas fa-edit"></i> Edit</button>
        <button class="flat-btn pink" onclick="deleteCompany(${idx})"><i class="fas fa-trash"></i></button>
      </div>
    </div>
  `).join('');

  attachDragReorder(list, () => state.companies, () => { renderCompanies(); populateBrandSelect(); });
}

let tempCompPhotos = [];
let tempSubProjects = [];

async function renderSubProjectsPreview() {
  const wrap = $('#comp-subproj-list');
  if (!wrap) return;
  const covers = await Promise.all(tempSubProjects.map(sp => resolveMediaSrc(sp.cover)));
  wrap.innerHTML = tempSubProjects.map((sp, idx) => `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;background:#fff;border:1px solid #e2e8f0;border-radius:10px;">
      <div style="display:flex;align-items:center;gap:10px;min-width:0;">
        ${covers[idx] ? `<img src="${escapeHtml(covers[idx])}" style="width:40px;height:40px;object-fit:cover;border-radius:8px;border:1px solid #e2e8f0;" />` : ''}
        <div style="min-width:0;">
          <div style="font-size:13px;font-weight:700;color:#0f172a;">${escapeHtml(sp.title)} ${sp.year ? `<span style="color:#64748b;font-weight:500;">(${escapeHtml(sp.year)})</span>` : ''}</div>
          <div style="font-size:11.5px;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(sp.role || '')}${sp.role && sp.description ? ' • ' : ''}${escapeHtml(sp.description || '')}</div>
        </div>
      </div>
      <div style="display:flex;gap:4px;flex-shrink:0;">
        <button type="button" class="move-btn" onclick="moveSubProj(${idx}, -1)">↑</button>
        <button type="button" class="move-btn" onclick="moveSubProj(${idx}, 1)">↓</button>
        <button type="button" class="flat-btn pink" style="padding:4px 8px;font-size:11px;" onclick="removeSubProj(${idx})"><i class="fas fa-trash"></i></button>
      </div>
    </div>
  `).join('');
}

window.moveSubProj = (idx, dir) => {
  const target = idx + dir;
  if (target < 0 || target >= tempSubProjects.length) return;
  const [m] = tempSubProjects.splice(idx, 1);
  tempSubProjects.splice(target, 0, m);
  renderSubProjectsPreview();
};

window.removeSubProj = (idx) => {
  tempSubProjects.splice(idx, 1);
  renderSubProjectsPreview();
};

async function renderCompPhotosPreview() {
  const wrap = $('#comp-photos-preview');
  if (!wrap) return;
  const srcs = await Promise.all(tempCompPhotos.map(p => resolveMediaSrc(p)));
  wrap.innerHTML = srcs.map((s, idx) => `
    <div style="position:relative;width:72px;height:56px;border-radius:8px;overflow:hidden;border:1px solid #e2e8f0;">
      <img src="${escapeHtml(s)}" style="width:100%;height:100%;object-fit:cover;" />
      <button type="button" onclick="removeTempCompPhoto(${idx})" style="position:absolute;top:2px;right:2px;width:18px;height:18px;border-radius:50%;border:none;background:#ec4899;color:#fff;font-size:11px;cursor:pointer;">&times;</button>
    </div>
  `).join('');
}

window.removeTempCompPhoto = (idx) => {
  tempCompPhotos.splice(idx, 1);
  renderCompPhotosPreview();
};

window.editCompany = (idx) => {
  const c = state.companies[idx];
  $('#comp-edit-index').value = idx;
  $('#comp-name').value = c.company || '';
  $('#comp-role').value = c.role || '';
  $('#comp-period').value = c.period || '';
  populateCompanyTypes(c.type || 'Company');
  $('#comp-logo-url').value = c.logo || '';
  $('#comp-location').value = c.location || '';
  $('#comp-website').value = c.socials?.website || '';
  $('#comp-instagram').value = c.socials?.instagram || '';
  $('#comp-tiktok').value = c.socials?.tiktok || '';
  $('#comp-youtube').value = c.socials?.youtube || '';
  $('#comp-highlights').value = (c.highlights || []).join(', ');
  $('#comp-summary').value = c.summary || '';
  $('#comp-desc').value = c.description || '';
  $('#comp-bg-photo-url').value = c.bgPhoto || '';
  const op = c.bgPhotoOpacity ?? 30;
  $('#comp-bg-opacity').value = op;
  $('#comp-bg-opacity-val').textContent = `${op}%`;
  tempCompPhotos = [...(c.photos || [])];
  tempSubProjects = structuredClone(c.subProjects || []);
  renderCompPhotosPreview();
  renderSubProjectsPreview();
  $('#company-form-box').scrollIntoView({ behavior: 'smooth' });
};

window.deleteCompany = (idx) => {
  state.companies.splice(idx, 1);
  renderCompanies();
  populateBrandSelect();
  markUnsaved();
};

function clearCompanyForm() {
  $('#comp-edit-index').value = -1;
  $('#comp-name').value = '';
  $('#comp-role').value = '';
  $('#comp-period').value = '';
  $('#comp-location').value = '';
  $('#comp-website').value = '';
  $('#comp-instagram').value = '';
  $('#comp-tiktok').value = '';
  $('#comp-youtube').value = '';
  $('#comp-highlights').value = '';
  $('#comp-summary').value = '';
  $('#comp-logo-url').value = '';
  $('#comp-logo-file').value = '';
  $('#comp-bg-photo-url').value = '';
  $('#comp-bg-photo-file').value = '';
  $('#comp-bg-opacity').value = 30;
  $('#comp-bg-opacity-val').textContent = '30%';
  $('#comp-photos-file').value = '';
  $('#comp-desc').value = '';
  tempCompPhotos = [];
  tempSubProjects = [];
  renderCompPhotosPreview();
  renderSubProjectsPreview();
}

// ── TAB 4: WORKS ──
const DEFAULT_VIDEO_CATS = [
  'Motion Graphics & Animation',
  'Brand Content & Segments',
  'Long-Form Edits',
  'Reels & Short-Form',
  'AI Edit (AI-Assisted & Generative Workflows)'
];

function getVideoCats() {
  if (!Array.isArray(state.projects.videoCategories) || !state.projects.videoCategories.length) {
    state.projects.videoCategories = [...DEFAULT_VIDEO_CATS];
  }
  return state.projects.videoCategories;
}

function renderVideoCategoriesAdmin() {
  const cats = getVideoCats();
  const wrap = $('#video-cats-admin');
  const sel = $('#work-video-cat');
  if (wrap) {
    wrap.innerHTML = cats.map((cat, idx) => `
      <span style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:#fff;border:1px solid #cbd5e1;font-size:11.5px;font-weight:600;color:#334155;">
        ${escapeHtml(cat)}
        <button type="button" onclick="removeVideoCat(${idx})" style="border:none;background:none;color:#ec4899;font-weight:800;cursor:pointer;font-size:13px;line-height:1;" title="Remove style">&times;</button>
      </span>
    `).join('');
  }
  if (sel) {
    sel.innerHTML = cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  }
}

window.removeVideoCat = (idx) => {
  const cats = getVideoCats();
  if (cats.length <= 1) return showToast('Keep at least 1 category!');
  cats.splice(idx, 1);
  renderVideoCategoriesAdmin();
  renderWorks();
  markUnsaved();
};

function updateWorkFormUI() {
  const labels = {
    graphic: 'Graphic Design',
    video: 'Video & Motion Graphic',
    photo: 'Photography',
    code: 'Code & Vibe Coding'
  };
  $('#work-add-title').textContent = `Add Item to ${labels[activeWorkTab]}`;
  $('#work-video-extra').classList.toggle('hidden', activeWorkTab !== 'video');
  $('#work-code-extra').classList.toggle('hidden', activeWorkTab !== 'code');
  if (activeWorkTab === 'video') renderVideoCategoriesAdmin();
}

function resolveWorkBrandKey(item, companies) {
  if (item.brandId) {
    const byId = companies.find(c => c.id === item.brandId);
    if (byId) return byId.id;
  }
  if (item.brandName && item.brandName.trim().toLowerCase() !== 'personal') {
    const byName = companies.find(c => (c.company || '').trim().toLowerCase() === item.brandName.trim().toLowerCase());
    if (byName) return byName.id;
  }
  return '__personal__';
}

function getEffectiveGalleryBrandOrder() {
  const companies = state.companies || [];
  const validIds = new Set(companies.map(c => c.id));
  const saved = Array.isArray(state.projects?.galleryBrandOrder) ? state.projects.galleryBrandOrder : [];
  const seen = new Set();
  const ordered = [];

  saved.forEach(key => {
    if ((key === '__personal__' || validIds.has(key)) && !seen.has(key)) {
      seen.add(key);
      ordered.push(key);
    }
  });
  companies.forEach(c => {
    if (c.id && !seen.has(c.id)) {
      seen.add(c.id);
      ordered.push(c.id);
    }
  });
  if (!seen.has('__personal__')) ordered.push('__personal__');
  return ordered;
}

function getBrandGroupsForWorks(items, companies) {
  const companyMap = new Map(companies.map(c => [c.id, c]));
  const orderedKeys = getEffectiveGalleryBrandOrder();

  const groups = orderedKeys.map((key, orderIdx) => {
    if (key === '__personal__') {
      return {
        key: '__personal__',
        company: 'Personal',
        logo: '',
        orderNum: orderIdx + 1,
        items: []
      };
    }
    const c = companyMap.get(key) || {};
    return {
      key,
      company: c.company || 'Unnamed Brand',
      logo: c.logo || '',
      orderNum: orderIdx + 1,
      items: []
    };
  });

  const groupMap = new Map(groups.map(g => [g.key, g]));
  items.forEach((item, globalIdx) => {
    const key = resolveWorkBrandKey(item, companies);
    const group = groupMap.get(key) || groupMap.get('__personal__');
    group.items.push({ item, globalIdx });
  });

  return groups;
}

window.moveGalleryBrand = (brandKey, dir) => {
  const order = getEffectiveGalleryBrandOrder();
  const idx = order.indexOf(brandKey);
  const target = idx + dir;
  if (idx < 0 || target < 0 || target >= order.length) return;
  [order[idx], order[target]] = [order[target], order[idx]];
  state.projects.galleryBrandOrder = order;
  markUnsaved();
  renderWorks();
};

function resetGalleryBrandOrder() {
  const companies = state.companies || [];
  state.projects.galleryBrandOrder = [...companies.map(c => c.id), '__personal__'];
  markUnsaved();
  renderWorks();
  showToast('Urutan Brand Galeri di-reset mengikuti urutan Experience!');
}

function renderWorksBrandToolbar(groups, totalCount) {
  const pillsEl = $('#works-brand-filter-pills');
  if (!pillsEl) return;

  const validKeys = new Set(['ALL', ...groups.map(g => g.key)]);
  if (!validKeys.has(activeWorkBrandFilter)) activeWorkBrandFilter = 'ALL';

  const allPill = `
    <button type="button" class="brand-filter-pill ${activeWorkBrandFilter === 'ALL' ? 'active' : ''}" onclick="setWorkBrandFilter('ALL')">
      All Brands <span class="brand-filter-count">${totalCount}</span>
    </button>
  `;

  const brandPills = groups.map(g => `
    <button type="button" class="brand-filter-pill ${activeWorkBrandFilter === g.key ? 'active' : ''}" onclick="setWorkBrandFilter('${escapeHtml(g.key)}')">
      ${escapeHtml(g.company)} <span class="brand-filter-count">${g.items.length}</span>
    </button>
  `).join('');

  pillsEl.innerHTML = allPill + brandPills;
}

window.setWorkBrandFilter = (brandKey) => {
  activeWorkBrandFilter = brandKey;
  renderWorks();
};

window.toggleWorkBrandCollapse = (brandKey) => {
  if (collapsedWorkBrands.has(brandKey)) collapsedWorkBrands.delete(brandKey);
  else collapsedWorkBrands.add(brandKey);
  renderWorks();
};

window.moveWorkInBrand = (globalIdx, dir) => {
  const list = state.projects[activeWorkTab] || [];
  const companies = state.companies || [];
  const item = list[globalIdx];
  if (!item) return;

  const brandKey = resolveWorkBrandKey(item, companies);
  const sameBrandIndices = [];
  list.forEach((entry, idx) => {
    if (resolveWorkBrandKey(entry, companies) === brandKey) {
      sameBrandIndices.push(idx);
    }
  });

  const localPos = sameBrandIndices.indexOf(globalIdx);
  const targetLocalPos = localPos + dir;
  if (localPos < 0 || targetLocalPos < 0 || targetLocalPos >= sameBrandIndices.length) return;

  const swapIdxA = sameBrandIndices[localPos];
  const swapIdxB = sameBrandIndices[targetLocalPos];
  [list[swapIdxA], list[swapIdxB]] = [list[swapIdxB], list[swapIdxA]];

  markUnsaved();
  renderWorks();
};

function sortWorksByBrandOrder(showNotify = true) {
  const list = state.projects[activeWorkTab];
  if (!Array.isArray(list)) return;
  const companies = state.companies || [];
  const groups = getBrandGroupsForWorks(list, companies);
  const sorted = [];
  groups.forEach(g => {
    g.items.forEach(({ item }) => {
      if (g.key === '__personal__') {
        item.brandId = '';
        item.brandName = 'Personal';
      } else {
        item.brandId = g.key;
        item.brandName = g.company;
      }
      sorted.push(item);
    });
  });
  state.projects[activeWorkTab] = sorted;
  markUnsaved();
  renderWorks();
  if (showNotify) showToast('Karya berhasil dirapikan sesuai urutan Brand!');
}

function attachWorksGroupedDrag(container) {
  if (!container) return;
  let dragType = null; // 'card' | 'brand'
  let dragFromGlobalIdx = null;
  let dragFromBrandKey = null;
  let dragBrandOrderKey = null;

  const cards = container.querySelectorAll('.item-card[data-global-idx]');
  const groupBoxes = container.querySelectorAll('.brand-group-box[data-brand-key]');
  const groupHeaders = container.querySelectorAll('.brand-group-header[data-brand-key]');

  const clearDragHighlights = () => {
    container.querySelectorAll('.drag-over').forEach(x => x.classList.remove('drag-over'));
    container.querySelectorAll('.drag-over-group').forEach(x => x.classList.remove('drag-over-group'));
  };

  groupHeaders.forEach(header => {
    header.setAttribute('draggable', 'true');
    header.addEventListener('dragstart', (e) => {
      if (['BUTTON', 'I'].includes(e.target.tagName) && e.target.closest('button')) {
        e.preventDefault();
        return;
      }
      dragType = 'brand';
      dragBrandOrderKey = header.dataset.brandKey;
      header.closest('.brand-group-box')?.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    header.addEventListener('dragend', () => {
      header.closest('.brand-group-box')?.classList.remove('is-dragging');
      clearDragHighlights();
      dragType = null;
      dragBrandOrderKey = null;
    });
  });

  cards.forEach(card => {
    card.setAttribute('draggable', 'true');
    card.addEventListener('dragstart', (e) => {
      e.stopPropagation();
      if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(e.target.tagName)) {
        e.preventDefault();
        return;
      }
      dragType = 'card';
      dragFromGlobalIdx = Number(card.dataset.globalIdx);
      dragFromBrandKey = card.dataset.brandKey;
      card.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move';
    });

    card.addEventListener('dragend', () => {
      card.classList.remove('is-dragging');
      clearDragHighlights();
      dragType = null;
      dragFromGlobalIdx = null;
      dragFromBrandKey = null;
    });

    card.addEventListener('dragover', (e) => {
      if (dragType !== 'card') return;
      e.preventDefault();
      e.stopPropagation();
      card.classList.add('drag-over');
    });

    card.addEventListener('dragleave', () => {
      card.classList.remove('drag-over');
    });

    card.addEventListener('drop', (e) => {
      if (dragType !== 'card') return;
      e.preventDefault();
      e.stopPropagation();
      clearDragHighlights();

      const toGlobalIdx = Number(card.dataset.globalIdx);
      const toBrandKey = card.dataset.brandKey;
      if (dragFromGlobalIdx === null || dragFromGlobalIdx === toGlobalIdx) return;

      const list = state.projects[activeWorkTab] || [];
      const companies = state.companies || [];
      const movedItem = list[dragFromGlobalIdx];
      if (!movedItem) return;

      if (dragFromBrandKey === toBrandKey) {
        // Reorder within the same brand only (preserving slots of other brands)
        const sameBrandIndices = [];
        const sameBrandItems = [];
        list.forEach((entry, idx) => {
          if (resolveWorkBrandKey(entry, companies) === toBrandKey) {
            sameBrandIndices.push(idx);
            sameBrandItems.push(entry);
          }
        });
        const fromLocal = sameBrandIndices.indexOf(dragFromGlobalIdx);
        const toLocal = sameBrandIndices.indexOf(toGlobalIdx);
        if (fromLocal < 0 || toLocal < 0) return;

        const [moved] = sameBrandItems.splice(fromLocal, 1);
        sameBrandItems.splice(toLocal, 0, moved);
        sameBrandIndices.forEach((slotIdx, i) => {
          list[slotIdx] = sameBrandItems[i];
        });
      } else {
        // Move to another brand and insert at target position
        const targetCompany = companies.find(c => c.id === toBrandKey);
        movedItem.brandId = targetCompany ? targetCompany.id : '';
        movedItem.brandName = targetCompany ? targetCompany.company : 'Personal';
        movedItem.subProjectId = '';
        movedItem.subProjectName = '';

        const [removed] = list.splice(dragFromGlobalIdx, 1);
        const adjustedToIdx = dragFromGlobalIdx < toGlobalIdx ? toGlobalIdx - 1 : toGlobalIdx;
        list.splice(adjustedToIdx, 0, removed);
        showToast(`Dipindahkan ke ${movedItem.brandName}!`);
      }

      dragFromGlobalIdx = null;
      dragFromBrandKey = null;
      markUnsaved();
      renderWorks();
    });
  });

  groupBoxes.forEach(box => {
    box.addEventListener('dragover', (e) => {
      if (dragType !== 'card' && dragType !== 'brand') return;
      e.preventDefault();
      box.classList.add('drag-over-group');
    });

    box.addEventListener('dragleave', (e) => {
      if (!box.contains(e.relatedTarget)) {
        box.classList.remove('drag-over-group');
      }
    });

    box.addEventListener('drop', (e) => {
      e.preventDefault();
      clearDragHighlights();

      const toBrandKey = box.dataset.brandKey;
      if (!toBrandKey) return;

      if (dragType === 'brand') {
        if (!dragBrandOrderKey || dragBrandOrderKey === toBrandKey) return;
        const order = getEffectiveGalleryBrandOrder();
        const fromIdx = order.indexOf(dragBrandOrderKey);
        const toIdx = order.indexOf(toBrandKey);
        if (fromIdx < 0 || toIdx < 0) return;
        const [moved] = order.splice(fromIdx, 1);
        order.splice(toIdx, 0, moved);
        state.projects.galleryBrandOrder = order;
        dragType = null;
        dragBrandOrderKey = null;
        markUnsaved();
        renderWorks();
        showToast('Urutan Brand Galeri diperbarui!');
        return;
      }

      if (dragType !== 'card' || dragFromGlobalIdx === null || toBrandKey === dragFromBrandKey) return;

      const list = state.projects[activeWorkTab] || [];
      const companies = state.companies || [];
      const movedItem = list[dragFromGlobalIdx];
      if (!movedItem) return;

      const targetCompany = companies.find(c => c.id === toBrandKey);
      movedItem.brandId = targetCompany ? targetCompany.id : '';
      movedItem.brandName = targetCompany ? targetCompany.company : 'Personal';
      movedItem.subProjectId = '';
      movedItem.subProjectName = '';

      dragFromGlobalIdx = null;
      dragFromBrandKey = null;
      markUnsaved();
      renderWorks();
      showToast(`Dipindahkan ke ${movedItem.brandName}!`);
    });
  });
}

async function renderWorks() {
  const listEl = $('#works-list');
  const items = state.projects[activeWorkTab] || [];
  const companies = state.companies || [];
  const srcs = await Promise.all(items.map(i => resolveMediaSrc(i.src)));
  const logoSrcs = await Promise.all(companies.map(c => resolveMediaSrc(c.logo)));
  const logoMap = new Map(companies.map((c, i) => [c.id, logoSrcs[i] || c.logo || '']));

  const videoCats = getVideoCats();
  const groups = getBrandGroupsForWorks(items, companies);

  renderWorksBrandToolbar(groups, items.length);

  const visibleGroups = activeWorkBrandFilter === 'ALL'
    ? groups
    : groups.filter(g => g.key === activeWorkBrandFilter);

  listEl.innerHTML = visibleGroups.map(group => {
    const isCollapsed = collapsedWorkBrands.has(group.key);
    const resolvedLogo = group.key !== '__personal__' ? logoMap.get(group.key) : '';
    const logoHtml = resolvedLogo
      ? `<img class="brand-group-logo" src="${escapeHtml(resolvedLogo)}" alt="${escapeHtml(group.company)}" />`
      : `<span class="brand-group-logo" style="display:inline-flex;align-items:center;justify-content:center;font-size:12px;color:#64748b;"><i class="fas ${group.key === '__personal__' ? 'fa-user' : 'fa-building'}"></i></span>`;

    const cardsHtml = group.items.map(({ item, globalIdx }, localIdx) => {
      const resolved = srcs[globalIdx];
      const isVideo = activeWorkTab === 'video' || item.mediaType === 'video' || /\.(mp4|mov|webm)$/i.test(item.src || '');
      let thumbHtml = '';
      if (item.type === 'youtube' && item.youtubeId) {
        thumbHtml = `<img class="item-thumb" src="https://img.youtube.com/vi/${escapeHtml(item.youtubeId)}/hqdefault.jpg" alt="${escapeHtml(item.title)}" />`;
      } else if (isVideo && resolved) {
        thumbHtml = `<video class="item-thumb" src="${escapeHtml(resolved)}" muted preload="metadata"></video>`;
      } else if (resolved) {
        thumbHtml = `<img class="item-thumb" src="${escapeHtml(resolved)}" alt="${escapeHtml(item.title)}" />`;
      }

      const brandOptions = `<option value="">Personal</option>` + companies.map(c =>
        `<option value="${escapeHtml(c.id)}" ${group.key === c.id ? 'selected' : ''}>${escapeHtml(c.company)}</option>`
      ).join('');

      const availSubs = getAllSubProjects(item.brandId || (group.key !== '__personal__' ? group.key : ''), item.brandName || group.company);
      const subOptions = `<option value="">No Sub-Project</option>` + availSubs.map(sp =>
        `<option value="${escapeHtml(sp.id)}" ${item.subProjectId === sp.id ? 'selected' : ''}>${escapeHtml(sp.title)}</option>`
      ).join('');

      const catSelectHtml = activeWorkTab === 'video'
        ? `<select class="flat-input" onchange="updateWorkField(${globalIdx}, 'category', this.value)" title="Video Category">
            ${videoCats.map(cat => `<option value="${escapeHtml(cat)}" ${item.category === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`).join('')}
          </select>`
        : '';

      const graphicFrameHtml = activeWorkTab === 'graphic'
        ? `<div style="display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;align-items:center;justify-content:space-between;font-size:11.5px;font-weight:700;color:#475569;">
              <span>Image Scale</span>
              <span id="scale-val-${globalIdx}">${item.imageScale || 100}%</span>
            </div>
            <input type="range" min="40" max="160" step="5" value="${item.imageScale || 100}"
              oninput="updateWorkScale(${globalIdx}, this.value)"
              style="width:100%;accent-color:#2563eb;cursor:pointer;" />
            <select class="flat-input" onchange="updateWorkField(${globalIdx}, 'fitMode', this.value)" title="Image Fit">
              <option value="cover" ${(!item.fitMode || item.fitMode === 'cover') ? 'selected' : ''}>Fit: Cover</option>
              <option value="contain" ${item.fitMode === 'contain' ? 'selected' : ''}>Fit: Full Logo</option>
            </select>
          </div>`
        : '';

      return `
        <div class="item-card" data-global-idx="${globalIdx}" data-brand-key="${escapeHtml(group.key)}">
          <div class="drag-handle-bar">
            <span><i class="fas fa-grip-vertical"></i> #${localIdx + 1}</span>
            <span class="move-btns">
              <button type="button" class="move-btn" onclick="moveWorkInBrand(${globalIdx}, -1)" title="Geser naik/kiri di brand ini">↑</button>
              <button type="button" class="move-btn" onclick="moveWorkInBrand(${globalIdx}, 1)" title="Geser turun/kanan di brand ini">↓</button>
            </span>
          </div>
          ${thumbHtml}
          <input type="text" class="flat-input" placeholder="Work title" value="${escapeHtml(item.title || '')}" oninput="updateWorkField(${globalIdx}, 'title', this.value)" />
          <select class="flat-input" onchange="updateWorkBrand(${globalIdx}, this)" title="Brand / Client">
            ${brandOptions}
          </select>
          <select class="flat-input" onchange="updateWorkSubProject(${globalIdx}, this)" title="Sub-Project / Event">
            ${subOptions}
          </select>
          ${catSelectHtml}
          ${graphicFrameHtml}
          <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;color:#334155;cursor:pointer;">
            <input type="checkbox" ${item.showInPreview ? 'checked' : ''} onchange="toggleWorkPreview(${globalIdx}, this.checked)" />
            Display on Home Card
          </label>
          <div class="item-actions">
            <button class="flat-btn pink" onclick="deleteWork(${globalIdx})"><i class="fas fa-trash"></i> Remove</button>
          </div>
        </div>
      `;
    }).join('');

    const bodyHtml = isCollapsed
      ? ''
      : (group.items.length
          ? `<div class="items-grid brand-group-grid">${cardsHtml}</div>`
          : `<div class="brand-group-empty">Belum ada karya di ${escapeHtml(group.company)}. Pilih brand ini saat menambah karya atau drag karya ke sini.</div>`);

    return `
      <div class="brand-group-box" data-brand-key="${escapeHtml(group.key)}">
        <div class="brand-group-header" data-brand-key="${escapeHtml(group.key)}" onclick="toggleWorkBrandCollapse('${escapeHtml(group.key)}')">
          <div class="brand-group-title-wrap">
            <i class="fas fa-grip-vertical" style="color:#94a3b8;font-size:12px;cursor:grab;" title="Drag untuk ubah urutan Brand di Galeri"></i>
            <span class="brand-group-order">#${group.orderNum}</span>
            ${logoHtml}
            <span class="brand-group-name">${escapeHtml(group.company)}</span>
          </div>
          <div class="brand-group-meta">
            <span class="move-btns" onclick="event.stopPropagation()">
              <button type="button" class="move-btn" onclick="moveGalleryBrand('${escapeHtml(group.key)}', -1)" title="Naikkan urutan Brand ini di Galeri">↑</button>
              <button type="button" class="move-btn" onclick="moveGalleryBrand('${escapeHtml(group.key)}', 1)" title="Turunkan urutan Brand ini di Galeri">↓</button>
            </span>
            <span class="brand-group-count">${group.items.length} Works</span>
            <i class="fas fa-chevron-${isCollapsed ? 'down' : 'up'}" style="color:#64748b;font-size:12px;"></i>
          </div>
        </div>
        ${bodyHtml}
      </div>
    `;
  }).join('');

  attachWorksGroupedDrag(listEl);
}

window.updateWorkField = (idx, field, val) => {
  const item = state.projects[activeWorkTab]?.[idx];
  if (!item) return;
  item[field] = val;
  markUnsaved();
};

window.updateWorkScale = (idx, val) => {
  const item = state.projects[activeWorkTab]?.[idx];
  if (!item) return;
  item.imageScale = Number(val);
  const label = document.getElementById(`scale-val-${idx}`);
  if (label) label.textContent = `${val}%`;
  markUnsaved();
};

window.updateWorkBrand = (idx, sel) => {
  const item = state.projects[activeWorkTab]?.[idx];
  if (!item) return;
  item.brandId = sel.value;
  item.brandName = sel.value ? sel.options[sel.selectedIndex].text : 'Personal';
  item.subProjectId = '';
  item.subProjectName = '';
  markUnsaved();
  renderWorks();
};

window.updateWorkSubProject = (idx, sel) => {
  const item = state.projects[activeWorkTab]?.[idx];
  if (!item) return;
  item.subProjectId = sel.value;
  item.subProjectName = sel.value ? sel.options[sel.selectedIndex].text : '';
  markUnsaved();
};

window.toggleWorkPreview = (idx, checked) => {
  const item = state.projects[activeWorkTab]?.[idx];
  if (!item) return;
  item.showInPreview = checked;
  markUnsaved();
};

window.deleteWork = (idx) => {
  state.projects[activeWorkTab].splice(idx, 1);
  renderWorks();
  markUnsaved();
};

// ── TAB 5: IMPACT, SERVICES & CONTACT ──
function renderImpactAdmin() {
  const list = $('#impact-admin-list');
  if (!list) return;
  const items = state.impact || [];
  list.innerHTML = items.map((item, idx) => `
    <div class="drag-row" data-drag-idx="${idx}" style="border:1px solid #e2e8f0;border-radius:12px;padding:12px;background:#f8fafc;display:flex;flex-direction:column;gap:8px;">
      ${dragHeaderHtml('impact', idx)}
      <div style="display:flex;gap:8px;">
        <input type="text" class="flat-input" placeholder="Metric (e.g. 25+)" value="${escapeHtml(item.metric || '')}" oninput="updateImpact(${idx}, 'metric', this.value)" style="max-width:110px;" />
        <input type="text" class="flat-input" placeholder="Label" value="${escapeHtml(item.label || '')}" oninput="updateImpact(${idx}, 'label', this.value)" />
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <input type="text" class="flat-input" placeholder="Subtitle" value="${escapeHtml(item.sub || '')}" oninput="updateImpact(${idx}, 'sub', this.value)" />
        <button class="flat-btn pink" onclick="deleteImpact(${idx})" title="Remove"><i class="fas fa-trash"></i></button>
      </div>
    </div>
  `).join('');

  attachDragReorder(list, () => state.impact, renderImpactAdmin);
}

window.updateImpact = (idx, key, val) => {
  if (!state.impact?.[idx]) return;
  state.impact[idx][key] = val;
  markUnsaved();
};

window.deleteImpact = (idx) => {
  state.impact.splice(idx, 1);
  renderImpactAdmin();
  markUnsaved();
};

function renderServicesAdmin() {
  const list = $('#services-admin-list');
  if (!list) return;
  const items = state.services || [];
  list.innerHTML = items.map((srv, idx) => `
    <div class="drag-row" data-drag-idx="${idx}" style="border:1px solid #e2e8f0;border-radius:12px;padding:12px;background:#f8fafc;display:flex;flex-direction:column;gap:8px;">
      ${dragHeaderHtml('services', idx)}
      <div style="display:flex;gap:8px;">
        <input type="text" class="flat-input" placeholder="Service Title" value="${escapeHtml(srv.title || '')}" oninput="updateService(${idx}, 'title', this.value)" />
        <select class="flat-input" style="max-width:120px;" onchange="updateService(${idx}, 'accent', this.value)">
          ${['blue','pink','yellow','purple','green','teal'].map(c => `<option value="${c}" ${srv.accent === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <input type="text" class="flat-input" placeholder="Description" value="${escapeHtml(srv.description || '')}" oninput="updateService(${idx}, 'description', this.value)" />
        <button class="flat-btn pink" onclick="deleteService(${idx})" title="Remove"><i class="fas fa-trash"></i></button>
      </div>
    </div>
  `).join('');

  attachDragReorder(list, () => state.services, renderServicesAdmin);
}

window.updateService = (idx, key, val) => {
  if (!state.services?.[idx]) return;
  state.services[idx][key] = val;
  markUnsaved();
};

window.deleteService = (idx) => {
  state.services.splice(idx, 1);
  renderServicesAdmin();
  markUnsaved();
};

function populateSkillsAndContact() {
  renderImpactAdmin();
  renderServicesAdmin();

  const c = state.contact;
  $('#adm-contact-badge').value = c.badge || '';
  $('#adm-contact-headline').value = c.headline || '';
  $('#adm-contact-desc').value = c.description || '';
  $('#adm-contact-email').value = c.email || '';
  $('#adm-contact-location').value = c.location || '';
  $('#adm-contact-wa').value = c.whatsapp || '';
  $('#adm-drive-url').value = state.projects.driveUrl || '';
}

function collectAllInputs() {
  state.about.badge = $('#adm-badge').value.trim();
  state.about.locationTag = $('#adm-location-tag').value.trim();
  state.about.heading = $('#adm-heading').value.trim();
  state.about.fullName = $('#adm-fullname').value.trim();
  state.about.headline = $('#adm-headline').value.trim();
  state.about.rolePills = $('#adm-role-pills').value.split(',').map(s => s.trim()).filter(Boolean);
  state.about.bio = $('#adm-bio').value.trim();

  state.contact.badge = $('#adm-contact-badge').value.trim();
  state.contact.headline = $('#adm-contact-headline').value.trim();
  state.contact.description = $('#adm-contact-desc').value.trim();
  state.contact.email = $('#adm-contact-email').value.trim();
  state.contact.location = $('#adm-contact-location').value.trim();
  state.contact.whatsapp = $('#adm-contact-wa').value.trim();
  state.projects.driveUrl = $('#adm-drive-url').value.trim();

  // Keep saved/published work arrays in the exact Brand-grouped order shown in Admin
  const companies = state.companies || [];
  ['graphic', 'video', 'photo', 'code'].forEach(tab => {
    const list = state.projects?.[tab];
    if (!Array.isArray(list)) return;
    const groups = getBrandGroupsForWorks(list, companies);
    const ordered = [];
    groups.forEach(g => {
      g.items.forEach(({ item }) => {
        if (g.key === '__personal__') {
          item.brandId = '';
          item.brandName = 'Personal';
        } else {
          item.brandId = g.key;
          item.brandName = g.company;
        }
        ordered.push(item);
      });
    });
    state.projects[tab] = ordered;
  });
}

// ── ACTIONS ──
function setupActions() {
  $('#btn-add-impact')?.addEventListener('click', () => {
    if (!Array.isArray(state.impact)) state.impact = [];
    state.impact.push({ metric: '10+', label: 'New Metric', sub: 'Short description' });
    renderImpactAdmin();
    markUnsaved();
  });

  $('#btn-add-service')?.addEventListener('click', () => {
    if (!Array.isArray(state.services)) state.services = [];
    state.services.push({ title: 'New Service', icon: 'fas fa-bolt', accent: 'blue', description: 'Service description...' });
    renderServicesAdmin();
    markUnsaved();
  });
  $('#tool-icon-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    $('#tool-icon-url').value = await uploadMedia(file, 'tools');
    if (!$('#tool-name-input').value) {
      $('#tool-name-input').value = file.name.replace(/\.[^/.]+$/, '');
    }
    showToast('Tool icon ready!');
  });

  $('#btn-add-tool')?.addEventListener('click', () => {
    const name = $('#tool-name-input').value.trim();
    const icon = $('#tool-icon-url').value.trim();
    if (!name || !icon) return showToast('Tool name and icon are required!');
    if (!Array.isArray(state.about.tools)) state.about.tools = [];
    state.about.tools.push({ name, icon });
    $('#tool-name-input').value = '';
    $('#tool-icon-url').value = '';
    $('#tool-icon-file').value = '';
    renderToolsAdmin();
    markUnsaved();
    showToast('Tool added!');
  });
  $('#pp-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    $('#pp-src').value = await uploadMedia(file, 'personal');
    showToast('Personal photo ready!');
  });

  $('#btn-add-pp').addEventListener('click', () => {
    const src = $('#pp-src').value.trim();
    if (!src) return showToast('Upload or paste photo path!');
    state.personalPhotos.unshift({
      id: `pp-${Date.now()}`,
      src,
      caption: $('#pp-caption').value.trim() || 'Behind the Work',
      tag: $('#pp-tag').value.trim() || 'Snapshot'
    });
    $('#pp-caption').value = '';
    $('#pp-tag').value = '';
    $('#pp-src').value = '';
    $('#pp-file').value = '';
    renderPersonalPhotos();
    markUnsaved();
    showToast('Added personal photo!');
  });

  $('#comp-logo-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    $('#comp-logo-url').value = await uploadMedia(file, 'logos');
    showToast('Logo uploaded!');
  });

  $('#comp-bg-photo-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    $('#comp-bg-photo-url').value = await uploadMedia(file, 'exp_bg_person');
    showToast('Background portrait uploaded!');
  });

  $('#comp-bg-opacity')?.addEventListener('input', (e) => {
    $('#comp-bg-opacity-val').textContent = `${e.target.value}%`;
  });

  $('#comp-photos-file')?.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    for (const f of files) {
      const uri = await uploadMedia(f, 'exp_photos');
      tempCompPhotos.push(uri);
    }
    renderCompPhotosPreview();
    showToast(`${files.length} photo(s) added!`);
  });

  $('#subproj-cover-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    $('#subproj-cover-url').value = await uploadMedia(file, 'subproj');
    showToast('Sub-project cover ready!');
  });

  $('#btn-add-subproj')?.addEventListener('click', () => {
    const title = $('#subproj-title').value.trim();
    if (!title) return showToast('Enter sub-project name!');
    tempSubProjects.push({
      id: `sp-${Date.now()}`,
      title,
      role: $('#subproj-role').value.trim(),
      year: $('#subproj-year').value.trim(),
      link: $('#subproj-link').value.trim(),
      cover: $('#subproj-cover-url').value.trim(),
      description: $('#subproj-desc').value.trim()
    });
    $('#subproj-title').value = '';
    $('#subproj-role').value = '';
    $('#subproj-year').value = '';
    $('#subproj-link').value = '';
    $('#subproj-cover-url').value = '';
    $('#subproj-cover-file').value = '';
    $('#subproj-desc').value = '';
    renderSubProjectsPreview();
    showToast('Sub-project added! Click Save Entry to keep.');
  });

  $('#btn-save-company').addEventListener('click', () => {
    const idx = parseInt($('#comp-edit-index').value, 10);
    const entry = {
      id: idx >= 0 ? state.companies[idx].id : `brand-${Date.now()}`,
      company: $('#comp-name').value.trim(),
      role: $('#comp-role').value.trim(),
      period: $('#comp-period').value.trim(),
      type: $('#comp-type').value,
      location: $('#comp-location').value.trim(),
      socials: {
        website: $('#comp-website').value.trim(),
        instagram: $('#comp-instagram').value.trim(),
        tiktok: $('#comp-tiktok').value.trim(),
        youtube: $('#comp-youtube').value.trim()
      },
      highlights: $('#comp-highlights').value.split(',').map(s => s.trim()).filter(Boolean),
      summary: $('#comp-summary').value.trim(),
      logo: $('#comp-logo-url').value.trim(),
      bgPhoto: $('#comp-bg-photo-url').value.trim(),
      bgPhotoOpacity: Number($('#comp-bg-opacity').value || 30),
      description: $('#comp-desc').value.trim(),
      photos: [...tempCompPhotos],
      subProjects: structuredClone(tempSubProjects)
    };
    if (!entry.company || !entry.role) return showToast('Name and role are required!');
    if (idx >= 0) state.companies[idx] = entry;
    else state.companies.unshift(entry);

    clearCompanyForm();
    renderCompanies();
    populateBrandSelect();
    renderWorks();
    markUnsaved();
    showToast('Brand/Company saved!');
  });

  $('#btn-cancel-company').addEventListener('click', clearCompanyForm);
  $('#btn-add-company').addEventListener('click', () => {
    clearCompanyForm();
    $('#comp-name').focus();
  });

  $('#btn-add-comp-type')?.addEventListener('click', () => {
    const newType = $('#new-comp-type').value.trim();
    if (!newType) return showToast('Enter a category type name!');
    if (!state.companyTypes.includes(newType)) {
      state.companyTypes.push(newType);
    }
    $('#new-comp-type').value = '';
    populateCompanyTypes(newType);
    markUnsaved();
    showToast(`Added type "${newType}"!`);
  });

  $('#btn-add-video-cat')?.addEventListener('click', () => {
    const newCat = $('#new-video-cat').value.trim();
    if (!newCat) return showToast('Enter a style/category name!');
    const cats = getVideoCats();
    if (!cats.includes(newCat)) cats.push(newCat);
    $('#new-video-cat').value = '';
    renderVideoCategoriesAdmin();
    renderWorks();
    markUnsaved();
    showToast(`Added "${newCat}"!`);
  });

  $('#work-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    $('#work-src').value = await uploadMedia(file, activeWorkTab);
    if (!$('#work-title').value) $('#work-title').value = file.name.replace(/\.[^/.]+$/, '');
    showToast('Media file ready!');
  });

  $('#work-brand-select')?.addEventListener('change', populateSubProjectSelect);

  $('#btn-reset-brand-order')?.addEventListener('click', () => {
    resetGalleryBrandOrder();
  });

  $('#btn-sort-works-by-brand')?.addEventListener('click', () => {
    sortWorksByBrandOrder(true);
  });

  $('#btn-add-work').addEventListener('click', () => {
    const title = $('#work-title').value.trim() || 'Untitled';
    const src = $('#work-src').value.trim();
    const brandSel = $('#work-brand-select');
    const brandId = brandSel.value;
    const brandName = brandId ? brandSel.options[brandSel.selectedIndex].text : 'Personal';
    const subSel = $('#work-subproject-select');
    const subProjectId = subSel?.value || '';
    const subProjectName = subProjectId ? subSel.options[subSel.selectedIndex].text : '';
    const year = $('#work-year').value.trim() || String(new Date().getFullYear());
    const description = $('#work-desc').value.trim();

    if (activeWorkTab === 'video') {
      const ytId = extractYouTubeId($('#work-youtube').value);
      if (ytId) {
        state.projects.video.unshift({ title, type: 'youtube', youtubeId: ytId, category: $('#work-video-cat').value, brandId, brandName, subProjectId, subProjectName, year, description });
      } else if (src) {
        state.projects.video.unshift({ title, src, type: 'local', category: $('#work-video-cat').value, brandId, brandName, subProjectId, subProjectName, year, description });
      } else {
        return showToast('Upload a video or paste a YouTube URL!');
      }
    } else if (activeWorkTab === 'code') {
      if (!src) return showToast('Provide a thumbnail image!');
      state.projects.code.unshift({ title, src, url: $('#work-code-url').value.trim(), stack: $('#work-code-stack').value.trim(), brandId, brandName, subProjectId, subProjectName, year, description });
    } else {
      if (!src) return showToast('Upload a file or paste a path/URL!');
      const isVid = /\.(mp4|mov|webm)$/i.test(src);
      state.projects[activeWorkTab].unshift({
        title,
        src,
        brandId,
        brandName,
        subProjectId,
        subProjectName,
        year,
        description,
        ...(activeWorkTab === 'photo' ? { mediaType: isVid ? 'video' : 'image' } : {})
      });
    }

    $('#work-title').value = '';
    $('#work-src').value = '';
    $('#work-file').value = '';
    $('#work-youtube').value = '';
    $('#work-desc').value = '';
    renderWorks();
    markUnsaved();
    showToast('Added to gallery!');
  });

  $('#btn-save-draft').addEventListener('click', () => {
    collectAllInputs();
    savePortfolioDraft(state);
    markSaved();
    showToast('Draft saved! Click Preview Portfolio to view.');
  });

  $('#btn-publish-supabase').addEventListener('click', async () => {
    if (!isSupabaseConfigured() || !supabaseToken) return;
    collectAllInputs();
    try {
      const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.table}`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_CONFIG.anonKey,
          Authorization: `Bearer ${supabaseToken}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates'
        },
        body: JSON.stringify({
          id: SUPABASE_CONFIG.rowId,
          data: state,
          updated_at: new Date().toISOString()
        })
      });
      if (!res.ok) throw new Error(`Publish failed (${res.status})`);
      savePortfolioDraft(state);
      markSaved();
      showToast('Published live to Supabase!');
    } catch (err) {
      showToast(err.message);
    }
  });

  const doExport = () => {
    collectAllInputs();
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'portfolio-data.json';
    a.click();
    showToast('Downloaded portfolio-data.json!');
  };

  $('#btn-export-json').addEventListener('click', doExport);
  $('#btn-export-json-2').addEventListener('click', doExport);

  $('#btn-reset-default').addEventListener('click', async () => {
    if (!confirm('Reset all local browser edits back to default?')) return;
    resetPortfolioDraft();
    await clearAllMediaBlobs();
    location.reload();
  });

  $('#btn-change-pin').addEventListener('click', () => {
    const newPin = $('#new-pin-input').value.trim();
    if (newPin.length < 4) return showToast('PIN must be at least 4 characters');
    localStorage.setItem(ADMIN_PIN_KEY, newPin);
    $('#new-pin-input').value = '';
    showToast('Local PIN updated!');
  });

  $('#btn-logout').addEventListener('click', () => {
    sessionStorage.removeItem('asyan_admin_unlocked');
    sessionStorage.removeItem('asyan_sb_token');
    location.reload();
  });
}

document.addEventListener('DOMContentLoaded', initAuth);
