// js/shared/store.js
// Central data store: Supabase (production) -> localStorage draft (preview) -> data/portfolio-data.json (fallback).

import { getMediaBlobUrl } from './media-db.js';
import { SUPABASE_CONFIG, isSupabaseConfigured } from './supabase-config.js';

export const STORAGE_KEY = 'portfolio_admin_data_v2';
export const ADMIN_PIN_KEY = 'portfolio_admin_pin_v1';
export const DEFAULT_PIN = 'asyan2026';

let _cachedData = null;

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function fetchSupabaseData() {
  if (!isSupabaseConfigured()) return null;
  try {
    const url = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.table}?id=eq.${SUPABASE_CONFIG.rowId}&select=data`;
    const res = await fetch(url, {
      headers: {
        apikey: SUPABASE_CONFIG.anonKey,
        Authorization: `Bearer ${SUPABASE_CONFIG.anonKey}`
      },
      cache: 'no-store'
    });
    if (!res.ok) return null;
    const rows = await res.json();
    return rows?.[0]?.data || null;
  } catch (e) {
    console.warn('Supabase fetch skipped:', e);
    return null;
  }
}

export async function fetchDefaultData() {
  const res = await fetch('./data/portfolio-data.json', { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to load portfolio-data.json');
  return res.json();
}

export async function getPortfolioData(forceReload = false) {
  if (_cachedData && !forceReload) return _cachedData;

  // 1. Local browser preview draft (highest priority during Admin preview)
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      _cachedData = JSON.parse(saved);
      return _cachedData;
    } catch (e) {
      console.warn('Corrupt localStorage portfolio data, falling back:', e);
    }
  }

  // 2. Supabase remote state (when configured)
  const remote = await fetchSupabaseData();
  if (remote) {
    _cachedData = remote;
    return _cachedData;
  }

  // 3. Default JSON in repo
  _cachedData = await fetchDefaultData();
  return _cachedData;
}

export function savePortfolioDraft(data) {
  _cachedData = data;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function resetPortfolioDraft() {
  _cachedData = null;
  localStorage.removeItem(STORAGE_KEY);
}

export async function resolveMediaSrc(src) {
  if (!src) return '';
  if (src.startsWith('idb://')) {
    return await getMediaBlobUrl(src);
  }
  return src;
}
