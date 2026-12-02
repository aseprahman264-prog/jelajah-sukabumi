import { createClient } from '@supabase/supabase-js';

// Mengambil kredensial Supabase dari Environment Variables (.env.local / Vercel)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'Peringatan: NEXT_PUBLIC_SUPABASE_URL atau NEXT_PUBLIC_SUPABASE_ANON_KEY belum diatur di .env.local'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Helper format angka pembaca (contoh: 12500 -> 12.5K)
export function formatViews(count = 0) {
  const num = Number(count) || 0;
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return String(num);
}

// Helper format tanggal Indonesia
export function formatDateIndo(dateString) {
  if (!dateString) return '';
  try {
    return new Date(dateString).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return dateString;
  }
}

// Helper membuat URL slug SEO-friendly dari judul
export function generateSlug(title) {
  const base = (title || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
  return `${base}-${Date.now().toString().slice(-4)}`;
}

// Helper slugify bersih (dipakai di Admin Dashboard)
export function slugify(text) {
  return (text || '')
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}