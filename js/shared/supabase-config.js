// js/shared/supabase-config.js
// Isi SUPABASE_URL dan SUPABASE_ANON_KEY dari dashboard Supabase Anda.
// Selama kosong, website otomatis memakai data/portfolio-data.json (mode preview lokal).

export const SUPABASE_CONFIG = {
  url: '',      // contoh: 'https://xxxxxxxxxxxx.supabase.co'
  anonKey: '',  // contoh: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
  bucket: 'portfolio-media',
  table: 'portfolio_state',
  rowId: 'main'
};

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_CONFIG.url && SUPABASE_CONFIG.anonKey);
}
