'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Poppins } from 'next/font/google';
import {
  supabase,
  formatViews,
  formatDateIndo,
  generateSlug
} from '../../../lib/supabase';
import {
  LayoutDashboard,
  FileText,
  PlusCircle,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Search,
  Globe,
  Check,
  LogOut,
  Lock,
  Upload,
  Loader2,
  ArrowLeft,
  Star,
  Flame,
  TrendingUp,
  MapPin,
  Sparkles,
  CheckCircle2,
  X,
  Plus,
  Tags,
  MessageSquare
} from 'lucide-react';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap'
});

// Warna badge dinamis otomatis berdasarkan nama kategori apa pun yang dibuat admin
const BADGE_PALETTE = [
  'bg-[#0B63E5] text-white',
  'bg-emerald-600 text-white',
  'bg-orange-600 text-white',
  'bg-violet-600 text-white',
  'bg-rose-600 text-white',
  'bg-sky-600 text-white',
  'bg-amber-600 text-white',
  'bg-teal-600 text-white',
  'bg-indigo-600 text-white'
];

/** @param {string} category */
const getCategoryBadgeColor = (category) => {
  if (!category) return BADGE_PALETTE[0];
  let hash = 0;
  for (let i = 0; i < category.length; i++) {
    hash = category.charCodeAt(i) + ((hash << 5) - hash);
  }
  return BADGE_PALETTE[Math.abs(hash) % BADGE_PALETTE.length];
};

function BrandLogo({ light = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg width="46" height="32" viewBox="0 0 64 42" fill="none" className="shrink-0">
        <path
          d="M6 27L21 8L30 20L37 12L51 27H6Z"
          fill={light ? '#FFFFFF' : '#0B57D0'}
        />
        <path
          d="M21 8L16.5 14L20 15.5L22.5 13L25 15L21 8Z"
          fill="#E0F2FE"
        />
        <path
          d="M4 32.5C16 25.5 31 25.5 46 29.5C53 31.2 58 30.5 61 28.5C56 34 45 36.5 31 35C18 33.5 10 35.5 4 38V32.5Z"
          fill="#FACC15"
        />
        <path
          d="M11 38.5C22 35.5 35 36.5 49 38.5C41 40.5 24 41 11 38.5Z"
          fill={light ? '#93C5FD' : '#0B57D0'}
        />
      </svg>
      <div className="leading-[1.08]">
        <span
          className={`block text-[16px] font-extrabold tracking-tight ${
            light ? 'text-white' : 'text-[#0F294A]'
          }`}
        >
          Jelajah
        </span>
        <span
          className={`block text-[16px] font-extrabold tracking-tight ${
            light ? 'text-[#FACC15]' : 'text-[#0B63E5]'
          }`}
        >
          Sukabumi
        </span>
      </div>
    </div>
  );
}

export default function AdminPage() {
  /** @type {[any, React.Dispatch<React.SetStateAction<any>>]} */
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Data Artikel, Kategori (100% dari DB), dan Komentar
  /** @type {[any[], React.Dispatch<React.SetStateAction<any[]>>]} */
  const [articles, setArticles] = useState([]);
  /** @type {[any[], React.Dispatch<React.SetStateAction<any[]>>]} */
  const [dbCategories, setDbCategories] = useState([]);
  /** @type {[any[], React.Dispatch<React.SetStateAction<any[]>>]} */
  const [comments, setComments] = useState([]);

  const [newCategoryName, setNewCategoryName] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);

  const [loadingArticles, setLoadingArticles] = useState(false);
  const [adminTab, setAdminTab] = useState('dashboard');
  /** @type {[any, React.Dispatch<React.SetStateAction<any>>]} */
  const [editingArticle, setEditingArticle] = useState(null);
  const [adminSearch, setAdminSearch] = useState('');
  const [adminFilterCat, setAdminFilterCat] = useState('Semua');
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [message, setMessage] = useState('');
  /** @type {[any, React.Dispatch<React.SetStateAction<any>>]} */
  const [confirmDeleteItem, setConfirmDeleteItem] = useState(null);

  const [formData, setFormData] = useState({
    title: '',
    category: '',
    location: 'Sukabumi, Jawa Barat',
    author: 'Redaksi Sukabumi',
    excerpt: '',
    content: '',
    image_url: '',
    status: 'Published',
    featured: false,
    isPopular: false
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
      if (session) {
        fetchAllData();
      }
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        fetchAllData();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  /** @param {string} text */
  const showNotification = (text) => {
    setMessage(text);
    setTimeout(() => setMessage(''), 3500);
  };

  async function fetchAllData() {
    await Promise.all([fetchArticles(), fetchCategories(), fetchComments()]);
  }

  async function fetchArticles() {
    setLoadingArticles(true);
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setArticles(data);
    }
    setLoadingArticles(false);
  }

  async function fetchCategories() {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('created_at', { ascending: true });

    if (!error && data) {
      setDbCategories(data);
    }
  }

  async function fetchComments() {
    const { data, error } = await supabase
      .from('comments')
      .select('*, articles(title, slug)')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setComments(data);
    }
  }

  // Tambah Kategori Murni ke Database
  /** @param {React.FormEvent} e */
  const handleCreateCategory = async (e) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;

    if (dbCategories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      showNotification(`Kategori "${trimmed}" sudah terdaftar!`);
      return;
    }

    setSavingCategory(true);
    const { error } = await supabase.from('categories').insert([{ name: trimmed }]);

    if (!error) {
      setNewCategoryName('');
      await fetchCategories();
      showNotification(`Kategori "${trimmed}" berhasil ditambahkan ke database!`);
    } else {
      showNotification(`Gagal menambah kategori: ${error.message}`);
    }
    setSavingCategory(false);
  };

  /** @param {string} id @param {string} name */
  const handleRemoveCategory = async (id, name) => {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (!error) {
      await fetchCategories();
      showNotification(`Kategori "${name}" berhasil dihapus.`);
    } else {
      showNotification(`Gagal menghapus: ${error.message}`);
    }
  };

  /** @param {string} id */
  const handleDeleteComment = async (id) => {
    const { error } = await supabase.from('comments').delete().eq('id', id);
    if (!error) {
      await fetchComments();
      showNotification('Komentar berhasil dihapus.');
    }
  };

  /** @param {React.FormEvent} e */
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoggingIn(true);
    setAuthError('');

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      setAuthError(
        error.message === 'Invalid login credentials'
          ? 'Email atau password salah, atau user belum dibuat/dikonfirmasi di Supabase Authentication.'
          : `Gagal login: ${error.message}`
      );
    }
    setLoggingIn(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSession(null);
  };

  /** @param {React.ChangeEvent<HTMLInputElement>} e */
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('article-images')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (uploadError) {
      showNotification(`Gagal upload foto: ${uploadError.message}`);
      setUploadingImage(false);
      return;
    }

    const { data } = supabase.storage
      .from('article-images')
      .getPublicUrl(fileName);

    setFormData((prev) => ({ ...prev, image_url: data.publicUrl }));
    showNotification('Foto sampul berhasil diunggah!');
    setUploadingImage(false);
  };

  const handleStartCreate = () => {
    if (dbCategories.length === 0) {
      showNotification('Buat minimal 1 kategori dulu di menu Kelola Kategori!');
      setAdminTab('categories');
      return;
    }

    setEditingArticle(null);
    setFormData({
      title: '',
      category: dbCategories[0].name,
      location: 'Sukabumi, Jawa Barat',
      author: 'Redaksi Sukabumi',
      excerpt: '',
      content: '',
      image_url: '',
      status: 'Published',
      featured: false,
      isPopular: false
    });
    setAdminTab('form');
  };

  /** @param {any} art */
  const handleStartEdit = (art) => {
    setEditingArticle(art);
    setFormData({
      title: art.title,
      category: art.category || dbCategories[0]?.name || '',
      location: art.location || 'Sukabumi, Jawa Barat',
      author: art.author || 'Redaksi Sukabumi',
      excerpt: art.excerpt || '',
      content: art.content,
      image_url: art.image_url || '',
      status: art.status,
      featured: Boolean(art.featured),
      isPopular: art.popular_rank !== null && art.popular_rank !== undefined
    });
    setAdminTab('form');
  };

  /** @param {React.FormEvent} e */
  const handleSaveArticle = async (e) => {
    e.preventDefault();
    if (!formData.category) {
      showNotification('Pilih kategori berita terlebih dahulu!');
      return;
    }
    if (!formData.image_url.trim()) {
      showNotification('Silakan unggah atau masukkan foto sampul berita terlebih dahulu!');
      return;
    }
    setSaving(true);

    if (formData.featured) {
      await supabase
        .from('articles')
        .update({ featured: false })
        .neq('id', editingArticle?.id || '00000000-0000-0000-0000-000000000000');
    }

    const payload = {
      title: formData.title,
      category: formData.category,
      location: formData.location,
      author: formData.author,
      excerpt:
        formData.excerpt.trim() ||
        formData.content.trim().slice(0, 140) + '...',
      content: formData.content,
      image_url: formData.image_url,
      status: formData.status,
      featured: formData.featured,
      popular_rank: formData.isPopular ? 1 : null
    };

    if (editingArticle) {
      const { error } = await supabase
        .from('articles')
        .update(payload)
        .eq('id', editingArticle.id);

      if (!error) {
        showNotification('Perubahan berita berhasil disimpan!');
      }
    } else {
      const { error } = await supabase.from('articles').insert([
        {
          ...payload,
          slug: generateSlug(formData.title),
          views_count: 0
        }
      ]);

      if (!error) {
        showNotification('Berita baru berhasil diterbitkan!');
      }
    }

    await fetchArticles();
    setSaving(false);
    setEditingArticle(null);
    setAdminTab('list');
  };

  /** @param {string} id */
  const handleDeleteArticle = async (id) => {
    const { error } = await supabase.from('articles').delete().eq('id', id);
    if (!error) {
      showNotification('Berita berhasil dihapus permanen.');
      setConfirmDeleteItem(null);
      fetchArticles();
    }
  };

  /** @param {any} art */
  const handleToggleStatus = async (art) => {
    const nextStatus = art.status === 'Published' ? 'Draft' : 'Published';
    const { error } = await supabase
      .from('articles')
      .update({ status: nextStatus })
      .eq('id', art.id);

    if (!error) {
      showNotification(`Status artikel diubah menjadi ${nextStatus}`);
      fetchArticles();
    }
  };

  const adminStats = {
    total: articles.length,
    published: articles.filter((a) => a.status === 'Published').length,
    totalViews: articles.reduce((sum, a) => sum + (a.views_count || 0), 0),
    categoriesCount: dbCategories.length
  };

  if (authLoading) {
    return (
      <div className={`${poppins.className} min-h-screen bg-[#F4F7FB] flex flex-col items-center justify-center gap-3`}>
        <Loader2 className="w-9 h-9 animate-spin text-[#0B63E5]" />
        <p className="text-xs font-bold text-slate-500">Memuat Ruang Redaksi...</p>
      </div>
    );
  }

  // =========================================================================
  // HALAMAN LOGIN ADMIN SPLIT-SCREEN MODERN
  // =========================================================================
  if (!session) {
    return (
      <div className={`${poppins.className} min-h-screen bg-[#EEF3FA] flex items-center justify-center p-4 sm:p-6`}>
        <div className="max-w-4xl w-full bg-white rounded-[32px] overflow-hidden shadow-[0_20px_50px_rgba(15,41,74,0.12)] border border-slate-200/80 grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 relative bg-[#0B4F9F] text-white p-8 flex flex-col justify-between overflow-hidden min-h-[240px]">
            <img
              src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80"
              alt="Sukabumi"
              className="absolute inset-0 w-full h-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-[#09234C]/65" />

            <div className="relative z-10">
              <BrandLogo light />
            </div>

            <div className="relative z-10 my-6">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FACC15] text-[#09234C] text-[11px] font-extrabold mb-3">
                <Sparkles className="w-3 h-3" />
                Portal Redaksi Resmi
              </span>
              <h2 className="text-2xl font-black leading-snug mb-2">
                Kelola Informasi & Pesona Sukabumi
              </h2>
              <p className="text-xs text-blue-100 leading-relaxed">
                Publikasikan berita terkini, destinasi wisata unggulan, dan agenda budaya langsung ke pembaca.
              </p>
            </div>

            <div className="relative z-10 text-[11px] text-blue-200 font-medium">
              © {new Date().getFullYear()} Jelajah Sukabumi CMS
            </div>
          </div>

          <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
            <div className="mb-6">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#0B63E5] border border-blue-100 flex items-center justify-center mb-4">
                <Lock className="w-5 h-5" />
              </div>
              <h1 className="text-2xl font-black text-[#0F294A]">
                Masuk Panel Admin
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Silakan masukkan email dan kata sandi akun redaksi Anda.
              </p>
            </div>

            {authError && (
              <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold leading-relaxed">
                {authError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider mb-1.5 text-slate-700">
                  Email Redaksi
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@jelajahsukabumi.id"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm outline-none focus:border-[#0B63E5] focus:ring-4 focus:ring-blue-500/10 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider mb-1.5 text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password Anda"
                    className="w-full pl-4 pr-11 py-3 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm outline-none focus:border-[#0B63E5] focus:ring-4 focus:ring-blue-500/10 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full py-3.5 rounded-xl bg-[#0B63E5] hover:bg-blue-700 text-white font-extrabold text-sm shadow-lg shadow-blue-600/25 transition-all cursor-pointer mt-2"
              >
                {loggingIn ? 'Memverifikasi Akun...' : 'Masuk ke Ruang Redaksi'}
              </button>
            </form>

            <div className="mt-7 pt-5 border-t border-slate-100 flex items-center justify-between">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#0B63E5] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Kembali ke Beranda Publik
              </Link>
              <span className="text-[11px] text-slate-400 font-medium">
                Terproteksi Supabase Auth
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PANEL ADMIN UTAMA (SETELAH LOGIN)
  // =========================================================================
  return (
    <div className={`${poppins.className} min-h-screen bg-[#F3F6FB] text-slate-900 flex flex-col lg:flex-row`}>
      {/* Toast Notification */}
      {message && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-[#0F294A] text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 text-sm font-bold">
          <CheckCircle2 className="w-4 h-4 text-[#FACC15] shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {confirmDeleteItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mb-4">
              <Trash2 className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-extrabold text-[#0F294A]">
              Hapus Artikel Ini?
            </h3>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Anda yakin ingin menghapus <strong>&ldquo;{confirmDeleteItem.title}&rdquo;</strong>? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                onClick={() => setConfirmDeleteItem(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={() => handleDeleteArticle(confirmDeleteItem.id)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow cursor-pointer"
              >
                Ya, Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SIDEBAR KIRI MEWAH */}
      <aside className="w-full lg:w-72 bg-white border-b lg:border-b-0 lg:border-r border-slate-200/90 p-5 shrink-0 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-5 mb-5 border-b border-slate-100">
            <BrandLogo />
            <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#0B63E5] text-[10px] font-extrabold uppercase tracking-wider">
              CMS v2
            </span>
          </div>

          <div className="mb-6 p-3.5 rounded-2xl bg-[#F4F7FB] border border-slate-200/70 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0B63E5] text-white font-black flex items-center justify-center text-sm shrink-0 shadow-sm">
              {session.user.email?.charAt(0).toUpperCase() || 'A'}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#0F294A] truncate">
                Redaksi Admin
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {session.user.email}
              </p>
            </div>
          </div>

          <p className="px-3 mb-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Menu Utama
          </p>
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto">
            <button
              onClick={() => setAdminTab('dashboard')}
              className={`flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-xl text-[13.5px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                adminTab === 'dashboard'
                  ? 'bg-[#0B63E5] text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F294A]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <LayoutDashboard className="w-4 h-4" />
                Dashboard Ringkasan
              </span>
            </button>

            <button
              onClick={() => setAdminTab('categories')}
              className={`flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-xl text-[13.5px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                adminTab === 'categories'
                  ? 'bg-[#0B63E5] text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F294A]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Tags className="w-4 h-4" />
                Kelola Kategori
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                  adminTab === 'categories'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200/80 text-slate-700'
                }`}
              >
                {dbCategories.length}
              </span>
            </button>

            <button
              onClick={() => setAdminTab('list')}
              className={`flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-xl text-[13.5px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                adminTab === 'list'
                  ? 'bg-[#0B63E5] text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F294A]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <FileText className="w-4 h-4" />
                Kelola Semua Berita
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                  adminTab === 'list'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200/80 text-slate-700'
                }`}
              >
                {articles.length}
              </span>
            </button>

            <button
              onClick={() => setAdminTab('comments')}
              className={`flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-xl text-[13.5px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                adminTab === 'comments'
                  ? 'bg-[#0B63E5] text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F294A]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <MessageSquare className="w-4 h-4" />
                Komentar Pembaca
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                  adminTab === 'comments'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200/80 text-slate-700'
                }`}
              >
                {comments.length}
              </span>
            </button>

            <button
              onClick={handleStartCreate}
              className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-[13.5px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                adminTab === 'form'
                  ? 'bg-[#FACC15] text-[#0F294A] shadow-md shadow-amber-400/25'
                  : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200/70'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              {editingArticle ? 'Sedang Edit Berita' : 'Tulis Berita Baru'}
            </button>
          </nav>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100 space-y-2">
          <Link
            href="/"
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#0F294A] hover:bg-slate-800 text-xs font-bold text-white shadow-sm transition-all"
          >
            <Globe className="w-3.5 h-3.5 text-[#FACC15]" />
            Lihat Portal Publik
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-bold transition-all cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar Akun
          </button>
        </div>
      </aside>

      {/* KONTEN UTAMA KANAN */}
      <main className="flex-1 p-4 sm:p-8 max-w-6xl">
        {/* TAB 1: DASHBOARD RINGKASAN */}
        {adminTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="rounded-3xl bg-[#0B4F9F] text-white p-6 sm:p-7 relative overflow-hidden shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative z-10">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[#FACC15] text-[11px] font-bold mb-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  Ruang Redaksi Jelajah Sukabumi
                </span>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                  Selamat Datang di Dashboard CMS
                </h1>
                <p className="text-xs sm:text-sm text-blue-100 mt-1">
                  Kelola kategori, pantau pembaca real-time, dan terbitkan berita terbaru Sukabumi.
                </p>
              </div>
              <button
                onClick={handleStartCreate}
                className="relative z-10 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#0F294A] text-sm font-extrabold shadow-lg transition-all cursor-pointer shrink-0"
              >
                <PlusCircle className="w-4 h-4 stroke-[2.5]" />
                Tulis Berita Baru
              </button>
            </div>

            {/* 4 Kartu Statistik */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl p-5 bg-white border border-slate-200/80 shadow-xs flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#0B63E5] text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-600/20">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase text-slate-400">
                    Total Artikel
                  </span>
                  <p className="text-2xl font-black text-[#0F294A]">{adminStats.total}</p>
                </div>
              </div>

              <div className="rounded-2xl p-5 bg-white border border-slate-200/80 shadow-xs flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/20">
                  <Globe className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase text-slate-400">
                    Sudah Tayang
                  </span>
                  <p className="text-2xl font-black text-[#0F294A]">{adminStats.published}</p>
                </div>
              </div>

              <div className="rounded-2xl p-5 bg-white border border-slate-200/80 shadow-xs flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-violet-600/20">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase text-slate-400">
                    Pembaca Real-Time
                  </span>
                  <p className="text-2xl font-black text-[#0F294A]">
                    {formatViews(adminStats.totalViews)}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl p-5 bg-white border border-slate-200/80 shadow-xs flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-amber-500/20">
                  <Tags className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase text-slate-400">
                    Kategori Aktif
                  </span>
                  <p className="text-2xl font-black text-[#0F294A]">
                    {adminStats.categoriesCount}
                  </p>
                </div>
              </div>
            </div>

            {/* Daftar Publikasi Terbaru */}
            <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-[#0F294A]">
                    Publikasi Terbaru
                  </h2>
                  <p className="text-xs text-slate-400">
                    5 berita terakhir yang masuk ke database
                  </p>
                </div>
                <button
                  onClick={() => setAdminTab('list')}
                  className="text-xs font-extrabold text-[#0B63E5] hover:underline cursor-pointer"
                >
                  Kelola Semua →
                </button>
              </div>

              {loadingArticles ? (
                <div className="p-10 text-center text-xs text-slate-400">
                  Memuat daftar artikel...
                </div>
              ) : articles.length === 0 ? (
                <div className="p-12 text-center">
                  <p className="text-sm font-bold text-slate-700">
                    Belum ada berita di database
                  </p>
                  <p className="text-xs text-slate-400 mt-1 mb-4">
                    Buat kategori dulu lalu mulai terbitkan artikel pertama Sukabumi.
                  </p>
                  <button
                    onClick={handleStartCreate}
                    className="px-4 py-2 rounded-full bg-[#0B63E5] text-white text-xs font-bold cursor-pointer"
                  >
                    + Buat Artikel Pertama
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {articles.slice(0, 5).map((art) => (
                    <div
                      key={art.id}
                      className="p-4 sm:px-6 flex items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={art.image_url}
                          alt={art.title}
                          className="w-14 h-12 rounded-xl object-cover shrink-0 bg-slate-200"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getCategoryBadgeColor(
                                art.category
                              )}`}
                            >
                              {art.category}
                            </span>
                            {art.featured && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                                Utama
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-bold text-[#0F294A] truncate">
                            {art.title}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {formatDateIndo(art.created_at)} • {formatViews(art.views_count)} dibaca
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Link
                          href={`/berita/${art.slug}`}
                          title="Buka Halaman Baca"
                          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-[#0B63E5] hover:border-blue-200"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => handleStartEdit(art)}
                          title="Edit Artikel"
                          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-amber-600 hover:border-amber-200 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB KHUSUS: KELOLA KATEGORI (100% DATABASE) */}
        {adminTab === 'categories' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-black text-[#0F294A]">
                Kelola Kategori Portal
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Semua kategori di bawah ini tersimpan di database Supabase dan otomatis tampil di form berita serta halaman utama website.
              </p>
            </div>

            {/* Form Buat Kategori Baru */}
            <form
              onSubmit={handleCreateCategory}
              className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
            >
              <div className="flex-1">
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                  Nama Kategori Baru
                </label>
                <input
                  type="text"
                  required
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Contoh: Wisata Alam, Kuliner, Pemerintahan, Olahraga..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm font-semibold outline-none focus:border-[#0B63E5]"
                />
              </div>
              <button
                type="submit"
                disabled={savingCategory || !newCategoryName.trim()}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0B63E5] hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-extrabold shadow-md cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                {savingCategory ? 'Menyimpan...' : 'Tambah Kategori'}
              </button>
            </form>

            {/* Daftar Kategori dari Database */}
            <div className="rounded-3xl bg-white border border-slate-200/80 shadow-xs p-6">
              <h2 className="text-sm font-extrabold text-[#0F294A] mb-4">
                Daftar Kategori Aktif di Database ({dbCategories.length})
              </h2>

              {dbCategories.length === 0 ? (
                <div className="py-10 text-center border-2 border-dashed border-slate-200 rounded-2xl">
                  <Tags className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-700">
                    Belum Ada Kategori di Database
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Silakan tambahkan kategori pertama Anda menggunakan form di atas.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {dbCategories.map((cat) => {
                    const countInCat = articles.filter((a) => a.category === cat.name).length;
                    return (
                      <div
                        key={cat.id}
                        className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/60 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold ${getCategoryBadgeColor(
                              cat.name
                            )}`}
                          >
                            {cat.name}
                          </span>
                          <p className="text-[11px] text-slate-500 mt-1.5 font-medium">
                            {countInCat} artikel menggunakan kategori ini
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveCategory(cat.id, cat.name)}
                          title={`Hapus kategori ${cat.name}`}
                          className="p-2 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 transition cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: KELOLA SEMUA BERITA */}
        {adminTab === 'list' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-black text-[#0F294A]">
                  Daftar Artikel & Wisata
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kelola status tayang, edit isi artikel, atau hapus berita.
                </p>
              </div>
              <button
                onClick={handleStartCreate}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#0B63E5] hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                Tambah Berita Baru
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3">
              <div className="flex items-center gap-2.5 flex-1 px-3.5 py-2 rounded-xl bg-[#F4F7FB] border border-slate-200/70">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  placeholder="Cari judul artikel atau lokasi..."
                  className="w-full text-sm bg-transparent outline-none"
                />
              </div>
              <select
                value={adminFilterCat}
                onChange={(e) => setAdminFilterCat(e.target.value)}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-white outline-none"
              >
                <option value="Semua">Semua Kategori</option>
                {dbCategories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-x-auto">
              {loadingArticles ? (
                <div className="p-12 text-center text-sm text-slate-500">
                  Memuat data artikel...
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      <th className="py-3.5 px-5">Artikel</th>
                      <th className="py-3.5 px-4">Kategori</th>
                      <th className="py-3.5 px-4">Sorotan</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {articles
                      .filter((a) => {
                        const mSearch = a.title
                          ?.toLowerCase()
                          .includes(adminSearch.toLowerCase());
                        const mCat =
                          adminFilterCat === 'Semua' || a.category === adminFilterCat;
                        return mSearch && mCat;
                      })
                      .map((art) => (
                        <tr key={art.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-5 max-w-sm">
                            <div className="flex items-center gap-3">
                              <img
                                src={art.image_url}
                                alt={art.title}
                                className="w-14 h-11 rounded-xl object-cover shrink-0 bg-slate-200"
                              />
                              <div className="min-w-0">
                                <p className="font-bold text-[#0F294A] line-clamp-1">
                                  {art.title}
                                </p>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  {formatDateIndo(art.created_at)} •{' '}
                                  {formatViews(art.views_count)} dibaca
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${getCategoryBadgeColor(
                                art.category
                              )}`}
                            >
                              {art.category}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              {art.featured && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[11px] font-extrabold">
                                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                  Utama
                                </span>
                              )}
                              {art.popular_rank && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-100 text-[#0B63E5] text-[11px] font-extrabold">
                                  <Flame className="w-3 h-3" />
                                  Populer
                                </span>
                              )}
                              {!art.featured && !art.popular_rank && (
                                <span className="text-xs text-slate-300">—</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <button
                              onClick={() => handleToggleStatus(art)}
                              title="Klik untuk ubah status"
                              className={`px-3 py-1 rounded-full text-xs font-extrabold cursor-pointer transition-all ${
                                art.status === 'Published'
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                  : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                              }`}
                            >
                              {art.status}
                            </button>
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <Link
                                href={`/berita/${art.slug}`}
                                title="Lihat di Halaman Publik"
                                className="p-2 rounded-xl hover:bg-blue-50 text-[#0B63E5]"
                              >
                                <Eye className="w-4 h-4" />
                              </Link>
                              <button
                                onClick={() => handleStartEdit(art)}
                                title="Edit"
                                className="p-2 rounded-xl hover:bg-amber-50 text-amber-600 cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setConfirmDeleteItem(art)}
                                title="Hapus"
                                className="p-2 rounded-xl hover:bg-rose-50 text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* TAB KOMENTAR PEMBACA */}
        {adminTab === 'comments' && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-black text-[#0F294A]">
                Komentar Pengunjung ({comments.length})
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Pantau diskusi pembaca dan hapus komentar yang tidak pantas.
              </p>
            </div>

            <div className="rounded-3xl bg-white border border-slate-200/80 shadow-xs divide-y divide-slate-100">
              {comments.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-400">
                  Belum ada komentar pembaca pada artikel mana pun.
                </div>
              ) : (
                comments.map((c) => (
                  <div key={c.id} className="p-5 flex items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-xs font-extrabold text-[#0F294A]">
                          {c.author_name}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          • {formatDateIndo(c.created_at)}
                        </span>
                        {c.articles?.title && (
                          <Link
                            href={`/berita/${c.articles.slug}`}
                            className="text-[11px] font-bold text-[#0B63E5] hover:underline"
                          >
                            di &ldquo;{c.articles.title}&rdquo;
                          </Link>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {c.content}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteComment(c.id)}
                      className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition cursor-pointer shrink-0"
                      title="Hapus Komentar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: EDITOR BERITA 2-KOLOM + LIVE PREVIEW FOTO SAMPUL */}
        {adminTab === 'form' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-black text-[#0F294A]">
                  {editingArticle ? 'Edit Artikel' : 'Tulis Berita / Wisata Baru'}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Lengkapi judul, foto sampul, dan isi berita untuk dipublikasikan.
                </p>
              </div>
              <button
                onClick={() => setAdminTab('list')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Batal
              </button>
            </div>

            <form
              onSubmit={handleSaveArticle}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              <div className="lg:col-span-7 p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-5">
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                    Judul Berita / Destinasi *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Contoh: Pesona Curug Cikaso Sukabumi yang Memukau"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm font-semibold outline-none focus:border-[#0B63E5]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                    Ringkasan Singkat (Opsional)
                  </label>
                  <input
                    type="text"
                    value={formData.excerpt}
                    onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                    placeholder="Otomatis diambil dari paragraf awal jika dikosongkan..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs outline-none focus:border-[#0B63E5]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                    Isi Artikel Lengkap *
                  </label>
                  <textarea
                    rows={12}
                    required
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    placeholder="Tulis isi lengkap berita atau panduan wisata di sini. Pisahkan antar paragraf dengan tombol Enter..."
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm leading-relaxed outline-none focus:border-[#0B63E5]"
                  />
                </div>
              </div>

              <div className="lg:col-span-5 space-y-5">
                <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-3.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      Foto Sampul Berita *
                    </label>
                    {formData.image_url && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, image_url: '' })}
                        className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                      >
                        Hapus Foto
                      </button>
                    )}
                  </div>

                  {formData.image_url ? (
                    <div className="aspect-[16/9] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 relative group">
                      <img
                        src={formData.image_url}
                        alt="Preview Sampul"
                        className="w-full h-full object-cover"
                      />
                      {formData.category && (
                        <span
                          className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold shadow ${getCategoryBadgeColor(
                            formData.category
                          )}`}
                        >
                          {formData.category}
                        </span>
                      )}
                      <label className="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-slate-950/75 hover:bg-slate-950 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer backdrop-blur-xs">
                        <Upload className="w-3.5 h-3.5" />
                        Ganti Foto
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  ) : (
                    <label className="aspect-[16/9] rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/50 hover:bg-blue-50 transition-all flex flex-col items-center justify-center p-6 text-center cursor-pointer group">
                      <div className="w-12 h-12 rounded-2xl bg-[#0B63E5] text-white flex items-center justify-center mb-3 shadow-md shadow-blue-600/20 group-hover:scale-105 transition-transform">
                        {uploadingImage ? (
                          <Loader2 className="w-6 h-6 animate-spin" />
                        ) : (
                          <Upload className="w-6 h-6" />
                        )}
                      </div>
                      <p className="text-xs font-extrabold text-[#0F294A]">
                        {uploadingImage
                          ? 'Sedang Mengunggah ke Server...'
                          : 'Klik untuk Pilih Foto dari Komputer / HP'}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Format JPG, PNG, atau WEBP (Disarankan rasio 16:9)
                      </p>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                  )}

                  <div>
                    <p className="text-[11px] font-semibold text-slate-400 mb-1">
                      Atau masukkan link URL gambar secara manual:
                    </p>
                    <input
                      type="url"
                      value={formData.image_url}
                      onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                      placeholder="https://contoh.com/foto-sukabumi.jpg"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:border-[#0B63E5]"
                    />
                  </div>
                </div>

                {/* Kartu Metadata & Pengaturan Tayang */}
                <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-extrabold uppercase text-slate-600">
                          Kategori
                        </label>
                        <button
                          type="button"
                          onClick={() => setAdminTab('categories')}
                          className="text-[10px] font-bold text-[#0B63E5] hover:underline cursor-pointer"
                        >
                          + Kelola
                        </button>
                      </div>
                      <select
                        required
                        value={formData.category}
                        onChange={(e) =>
                          setFormData({ ...formData, category: e.target.value })
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none"
                      >
                        {dbCategories.length === 0 ? (
                          <option value="">Belum ada kategori</option>
                        ) : (
                          dbCategories.map((cat) => (
                            <option key={cat.id} value={cat.name}>
                              {cat.name}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold uppercase text-slate-600 mb-1">
                        Status
                      </label>
                      <select
                        value={formData.status}
                        onChange={(e) =>
                          setFormData({ ...formData, status: e.target.value })
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none"
                      >
                        <option value="Published">Published (Tayang)</option>
                        <option value="Draft">Draft (Simpan Dulu)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-extrabold uppercase text-slate-600 mb-1">
                        Lokasi
                      </label>
                      <div className="relative">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={formData.location}
                          onChange={(e) =>
                            setFormData({ ...formData, location: e.target.value })
                          }
                          className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold uppercase text-slate-600 mb-1">
                        Penulis
                      </label>
                      <input
                        type="text"
                        value={formData.author}
                        onChange={(e) =>
                          setFormData({ ...formData, author: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                      />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 space-y-2.5">
                    <label className="flex items-center gap-2.5 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.featured}
                        onChange={(e) =>
                          setFormData({ ...formData, featured: e.target.checked })
                        }
                        className="w-4 h-4 rounded text-[#0B63E5]"
                      />
                      Jadikan Berita Utama (Kartu Besar Kiri)
                    </label>

                    <label className="flex items-center gap-2.5 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.isPopular}
                        onChange={(e) =>
                          setFormData({ ...formData, isPopular: e.target.checked })
                        }
                        className="w-4 h-4 rounded text-[#0B63E5]"
                      />
                      Tampilkan di Berita Terpopuler
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full py-3.5 rounded-xl bg-[#0B63E5] hover:bg-blue-700 text-white font-extrabold text-sm shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Check className="w-4 h-4 stroke-[2.5]" />
                    {saving
                      ? 'Menyimpan ke Database...'
                      : editingArticle
                      ? 'Simpan Perubahan'
                      : 'Terbitkan Berita Sekarang'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}