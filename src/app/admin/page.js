'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Poppins } from 'next/font/google';
import { createClient } from '@supabase/supabase-js';
import {
  LayoutDashboard,
  Plus,
  Search,
  Edit3,
  Trash2,
  Eye,
  Upload,
  Link as LinkIcon,
  Image as ImageIcon,
  X,
  Check,
  LogOut,
  MapPin,
  User,
  Star,
  Flame,
  Newspaper,
  Tag,
  ExternalLink,
  Loader2,
  FileText,
  Sparkles,
} from 'lucide-react';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const DEFAULT_CATEGORIES = [
  'Berita Utama',
  'Wisata & Alam',
  'Kuliner',
  'Budaya & Seni',
  'Ekonomi & UMKM',
  'Pemerintahan',
  'Olahraga',
  'Teknologi',
];

export default function AdminPage() {
  // Auth State
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Articles & Categories State
  const [articles, setArticles] = useState([]);
  const [loadingArticles, setLoadingArticles] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('Semua');

  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);

  // Editor Modal / View State
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Image Upload State
  const [imageInputMode, setImageInputMode] = useState('upload'); // 'upload' | 'url'
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef(null);

  // Toast Notification
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Form Data (Foto default dikosongkan agar admin memasukkan foto sendiri)
  const initialForm = {
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    image_url: '',
    category: 'Berita Utama',
    status: 'published',
    location: 'Sukabumi, Jawa Barat',
    author: 'Redaksi Sukabumi',
    is_featured: false,
    is_popular: false,
  };

  const [formData, setFormData] = useState(initialForm);

  // Cek sesi login Supabase
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      setAuthLoading(false);
      if (currentSession) {
        fetchArticles();
        fetchCategories();
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      if (newSession) {
        fetchArticles();
        fetchCategories();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchArticles = async () => {
    setLoadingArticles(true);
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setArticles(data);
    }
    setLoadingArticles(false);
  };

  const fetchCategories = async () => {
    const { data, error } = await supabase
      .from('categories')
      .select('id, name')
      .order('created_at', { ascending: true });

    if (!error && data && data.length > 0) {
      setCategories(data.map((c) => c.name));
    }
  };

  // Login Handler
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setLoginError('Email atau kata sandi salah. Silakan coba lagi.');
    }
    setLoginLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSession(null);
  };

  // Generate Slug Otomatis dari Judul
  const generateSlug = (titleText) => {
    const clean = titleText
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `${clean}-${randomSuffix}`;
  };

  const handleTitleChange = (val) => {
    setFormData((prev) => ({
      ...prev,
      title: val,
      slug: editingId ? prev.slug : generateSlug(val),
    }));
  };

  // Tambah Kategori Dinamis
  const handleAddCategory = async (e) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;

    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      showToast('Kategori tersebut sudah tersedia.', 'error');
      return;
    }

    setAddingCategory(true);
    const { error } = await supabase.from('categories').insert([{ name: trimmed }]);

    if (!error) {
      setNewCategoryName('');
      await fetchCategories();
      setFormData((prev) => ({ ...prev, category: trimmed }));
      showToast(`Kategori "${trimmed}" berhasil ditambahkan!`);
    } else {
      showToast(`Gagal menambah kategori: ${error.message}`, 'error');
    }
    setAddingCategory(false);
  };

  // Hapus Kategori Dinamis
  const handleDeleteCategory = async (catName) => {
    if (categories.length <= 1) {
      showToast('Minimal harus ada 1 kategori tersisa.', 'error');
      return;
    }

    const { error } = await supabase.from('categories').delete().eq('name', catName);

    if (!error) {
      const updated = categories.filter((c) => c !== catName);
      setCategories(updated);
      if (formData.category === catName) {
        setFormData((prev) => ({ ...prev, category: updated[0] || 'Berita Utama' }));
      }
      showToast(`Kategori "${catName}" berhasil dihapus.`);
    } else {
      showToast(`Gagal menghapus kategori: ${error.message}`, 'error');
    }
  };

  // Upload Foto Mandiri ke Bucket Supabase 'article-images'
  const handleImageUpload = async (file) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('File harus berupa gambar (JPG, PNG, WEBP).', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('Ukuran foto maksimal 5 MB.', 'error');
      return;
    }

    setUploadingImage(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
      const filePath = `covers/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('article-images')
        .upload(filePath, file, { cacheControl: '3600', upsert: false });

      if (uploadError) {
        throw uploadError;
      }

      const { data: publicUrlData } = supabase.storage
        .from('article-images')
        .getPublicUrl(filePath);

      if (publicUrlData?.publicUrl) {
        setFormData((prev) => ({ ...prev, image_url: publicUrlData.publicUrl }));
        showToast('Foto berhasil diunggah!');
      }
    } catch (err) {
      showToast(
        `Gagal upload foto: ${err.message || 'Pastikan bucket "article-images" sudah Public.'}`,
        'error'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  // Buka Form Tulis Berita Baru
  const openCreateForm = () => {
    setEditingId(null);
    setFormData({
      ...initialForm,
      category: categories[0] || 'Berita Utama',
    });
    setImageInputMode('upload');
    setIsEditing(true);
  };

  // Buka Form Edit Berita
  const openEditForm = (article) => {
    setEditingId(article.id);
    setFormData({
      title: article.title || '',
      slug: article.slug || '',
      excerpt: article.excerpt || '',
      content: article.content || '',
      image_url: article.image_url || '',
      category: article.category || categories[0] || 'Berita Utama',
      status: article.status || 'published',
      location: article.location || 'Sukabumi, Jawa Barat',
      author: article.author || 'Redaksi Sukabumi',
      is_featured: Boolean(article.is_featured),
      is_popular: Boolean(article.is_popular),
    });
    setImageInputMode(article.image_url ? 'url' : 'upload');
    setIsEditing(true);
  };

  // Simpan / Update Berita
  const handleSaveArticle = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.content.trim()) {
      showToast('Judul dan isi berita wajib diisi.', 'error');
      return;
    }

    setSaving(true);
    const autoExcerpt =
      formData.excerpt.trim() ||
      formData.content.replace(/\s+/g, ' ').trim().slice(0, 160) + '...';

    const payload = {
      title: formData.title.trim(),
      slug: formData.slug.trim() || generateSlug(formData.title),
      excerpt: autoExcerpt,
      content: formData.content,
      image_url: formData.image_url.trim(),
      category: formData.category,
      status: formData.status,
      location: formData.location.trim(),
      author: formData.author.trim() || 'Redaksi Sukabumi',
      is_featured: formData.is_featured,
      is_popular: formData.is_popular,
    };

    if (editingId) {
      const { error } = await supabase.from('articles').update(payload).eq('id', editingId);
      if (!error) {
        showToast('Perubahan berita berhasil disimpan!');
        setIsEditing(false);
        fetchArticles();
      } else {
        showToast(`Gagal menyimpan: ${error.message}`, 'error');
      }
    } else {
      const { error } = await supabase.from('articles').insert([payload]);
      if (!error) {
        showToast('Berita baru berhasil diterbitkan!');
        setIsEditing(false);
        fetchArticles();
      } else {
        showToast(`Gagal menerbitkan: ${error.message}`, 'error');
      }
    }
    setSaving(false);
  };

  // Hapus Berita
  const handleDeleteArticle = async (id, title) => {
    const confirmed = window.confirm(`Hapus berita "${title}" secara permanen?`);
    if (!confirmed) return;

    const { error } = await supabase.from('articles').delete().eq('id', id);
    if (!error) {
      showToast('Berita berhasil dihapus.');
      fetchArticles();
    } else {
      showToast(`Gagal menghapus: ${error.message}`, 'error');
    }
  };

  // Filter Artikel di Dashboard
  const filteredArticles = articles.filter((item) => {
    const matchSearch =
      item.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCat = filterCategory === 'Semua' || item.category === filterCategory;
    return matchSearch && matchCat;
  });

  if (authLoading) {
    return (
      <div className={`${poppins.className} min-h-screen bg-slate-50 flex items-center justify-center`}>
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  // TAMPILAN LOGIN ADMIN
  if (!session) {
    return (
      <div className={`${poppins.className} min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-slate-900 flex items-center justify-center p-4`}>
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8">
          <div className="text-center mb-8">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold mb-3">
              <Sparkles className="w-3.5 h-3.5" /> CMS REDAKSI
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Jelajah <span className="text-blue-600">Sukabumi</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Masuk ke Panel Redaksi untuk mengelola berita & rubrik
            </p>
          </div>

          {loginError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 font-medium">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">Email Admin</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@jelajahsukabumi.id"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">Kata Sandi</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {loginLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Masuk ke Panel Admin'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link href="/" className="text-xs font-semibold text-slate-400 hover:text-blue-600 transition">
              ← Kembali ke Halaman Utama Portal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // TAMPILAN PANEL ADMIN UTAMA
  return (
    <div className={`${poppins.className} min-h-screen bg-slate-50 text-slate-800 pb-16`}>
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-5 py-3.5 rounded-2xl shadow-xl text-xs sm:text-sm font-semibold text-white transition-all ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-slate-900'
          }`}
        >
          <Check className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Navbar Admin */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-extrabold shadow-xs">
              JS
            </div>
            <div>
              <h1 className="text-base font-extrabold text-slate-900 leading-none">
                Panel Redaksi <span className="text-blue-600">Sukabumi</span>
              </h1>
              <span className="text-[11px] text-slate-400">Manajemen Berita & Rubrik</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:border-blue-600 text-xs font-semibold text-slate-600 hover:text-blue-600 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lihat Portal</span>
            </Link>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {!isEditing ? (
          <>
            {/* Statistik Ringkas & Tombol Tulis Berita */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">Daftar Publikasi Berita</h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Total <span className="font-bold text-blue-600">{articles.length}</span> artikel dan{' '}
                  <span className="font-bold text-blue-600">{categories.length}</span> kategori aktif
                </p>
              </div>

              <button
                onClick={openCreateForm}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Tulis Berita Baru
              </button>
            </div>

            {/* Bar Pencarian & Filter Rubrik */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs mb-6 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari judul berita atau lokasi..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Semua">Semua Kategori</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Daftar Artikel */}
            {loadingArticles ? (
              <div className="py-16 flex justify-center">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              </div>
            ) : filteredArticles.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center">
                <Newspaper className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-800">Belum Ada Berita</h3>
                <p className="text-xs text-slate-500 mt-1 mb-5">
                  Klik tombol &ldquo;Tulis Berita Baru&rdquo; untuk mulai menerbitkan artikel pertama.
                </p>
                <button
                  onClick={openCreateForm}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Tulis Berita Baru
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {filteredArticles.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs hover:shadow-md transition flex flex-col sm:flex-row items-start sm:items-center gap-4"
                  >
                    {/* Thumbnail */}
                    <div className="w-full sm:w-32 h-40 sm:h-24 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <ImageIcon className="w-6 h-6" />
                        </div>
                      )}
                    </div>

                    {/* Info Artikel */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold">
                          {item.category}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            item.status === 'published'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {item.status === 'published' ? 'Tayang' : 'Draft'}
                        </span>
                        {item.is_featured && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-800 text-[10px] font-bold">
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" /> Utama
                          </span>
                        )}
                        {item.is_popular && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 text-[10px] font-bold">
                            <Flame className="w-3 h-3" /> Populer
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-bold text-slate-900 line-clamp-1">{item.title}</h3>
                      <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-3">
                        <span>{item.location || 'Sukabumi'}</span>
                        <span>•</span>
                        <span>Oleh {item.author || 'Redaksi'}</span>
                      </p>
                    </div>

                    {/* Tombol Aksi */}
                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <Link
                        href={`/berita/${item.slug}`}
                        target="_blank"
                        title="Lihat Berita"
                        className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-600 transition"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => openEditForm(item)}
                        title="Edit Berita"
                        className="p-2.5 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white transition cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteArticle(item.id, item.title)}
                        title="Hapus Berita"
                        className="p-2.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          /* FORM EDITOR BERITA BARU / EDIT */
          <div>
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  {editingId ? 'Edit Berita' : 'Tulis Berita Baru'}
                </h2>
                <p className="text-xs text-slate-500">
                  Lengkapi judul, foto sampul pilihan sendiri, rubrik kategori, dan isi liputan
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" /> Batal
              </button>
            </div>

            <form onSubmit={handleSaveArticle} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* KOLOM KIRI (8 Kolom): Judul, Ringkasan & Isi Berita */}
              <div className="lg:col-span-8 space-y-6">
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-5">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Judul Berita *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      placeholder="Contoh: Pesona Curug Cikaso Sukabumi yang Memikat Wisatawan..."
                      className="w-full px-4 py-3.5 rounded-2xl border border-slate-200 text-base font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Slug URL Berita
                    </label>
                    <input
                      type="text"
                      value={formData.slug}
                      onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                      placeholder="otomatis-dari-judul-berita"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Ringkasan Singkat (Opsional)
                    </label>
                    <textarea
                      rows={2}
                      value={formData.excerpt}
                      onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                      placeholder="Ringkasan pendek untuk tampilan kartu berita (otomatis diambil dari paragraf awal jika dikosongkan)..."
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Isi Berita Lengkap *
                    </label>
                    <textarea
                      rows={14}
                      required
                      value={formData.content}
                      onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                      placeholder="Tulis isi liputan lengkap di sini. Pisahkan antar paragraf dengan tombol Enter..."
                      className="w-full px-4 py-3.5 rounded-2xl border border-slate-200 text-sm sm:text-base text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>
              </div>

              {/* KOLOM KANAN (4 Kolom): Foto Mandiri, Kategori Dinamis & Pengaturan */}
              <div className="lg:col-span-4 space-y-6">
                {/* Kartu 1: Upload Foto Sampul Mandiri */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Foto Sampul Berita
                    </label>
                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setImageInputMode('upload')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                          imageInputMode === 'upload'
                            ? 'bg-white text-blue-600 shadow-xs'
                            : 'text-slate-500'
                        }`}
                      >
                        Upload File
                      </button>
                      <button
                        type="button"
                        onClick={() => setImageInputMode('url')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                          imageInputMode === 'url'
                            ? 'bg-white text-blue-600 shadow-xs'
                            : 'text-slate-500'
                        }`}
                      >
                        Tempel URL
                      </button>
                    </div>
                  </div>

                  {/* Pratinjau Foto jika sudah ada */}
                  {formData.image_url ? (
                    <div className="relative rounded-2xl overflow-hidden border border-slate-200 aspect-video bg-slate-100 mb-3 group">
                      <img
                        src={formData.image_url}
                        alt="Pratinjau Sampul"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, image_url: '' })}
                        className="absolute top-2.5 right-2.5 px-3 py-1.5 rounded-xl bg-red-600/95 hover:bg-red-700 text-white text-xs font-bold shadow-md flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> Hapus Foto
                      </button>
                    </div>
                  ) : imageInputMode === 'upload' ? (
                    /* Kotak Upload Drag & Drop / Pilih File */
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const file = e.dataTransfer.files?.[0];
                        if (file) handleImageUpload(file);
                      }}
                      className="border-2 border-dashed border-blue-300 hover:border-blue-600 bg-blue-50/40 hover:bg-blue-50 rounded-2xl p-6 text-center cursor-pointer transition mb-3"
                    >
                      {uploadingImage ? (
                        <div className="flex flex-col items-center gap-2 py-2">
                          <Loader2 className="w-7 h-7 text-blue-600 animate-spin" />
                          <span className="text-xs font-semibold text-blue-700">
                            Mengunggah foto...
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2">
                          <div className="w-11 h-11 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center">
                            <Upload className="w-5 h-5" />
                          </div>
                          <p className="text-xs font-bold text-slate-800">
                            Klik untuk Pilih Foto dari HP / Laptop
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Atau tarik & lepas file JPG, PNG, WEBP (Maks. 5MB)
                          </p>
                        </div>
                      )}
                    </div>
                  ) : null}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageUpload(file);
                    }}
                    className="hidden"
                  />

                  {/* Input URL Manual */}
                  {imageInputMode === 'url' && (
                    <div className="relative">
                      <LinkIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="url"
                        value={formData.image_url}
                        onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                        placeholder="https://contoh.com/foto-sukabumi.jpg"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  )}
                </div>

                {/* Kartu 2: Kategori Dinamis, Status & Metadata */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-5">
                  {/* Pengelola Kategori Dinamis */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Kategori / Rubrik
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>

                    {/* Tambah Kategori Baru */}
                    <div className="mt-2.5 flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Buat kategori baru..."
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-600"
                      />
                      <button
                        type="button"
                        onClick={handleAddCategory}
                        disabled={addingCategory || !newCategoryName.trim()}
                        className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer shrink-0"
                      >
                        {addingCategory ? '...' : '+ Tambah'}
                      </button>
                    </div>

                    {/* Daftar Kategori Aktif (Bisa Dihapus) */}
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {categories.map((cat) => (
                        <span
                          key={cat}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] font-medium text-slate-600"
                        >
                          {cat}
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            title={`Hapus kategori ${cat}`}
                            className="text-slate-400 hover:text-red-600 font-bold ml-0.5 cursor-pointer"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Status Publikasi */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Status Tayang
                    </label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="published">Published (Tayang)</option>
                      <option value="draft">Draft (Simpan Konsep)</option>
                    </select>
                  </div>

                  {/* Lokasi & Penulis */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Lokasi Liputan
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={formData.location}
                          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                          placeholder="Sukabumi, Jawa Barat"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Nama Penulis
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={formData.author}
                          onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                          placeholder="Redaksi Sukabumi"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Opsi Sorotan Beranda */}
                  <div className="pt-3 border-t border-slate-100 space-y-2.5">
                    <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.is_featured}
                        onChange={(e) =>
                          setFormData({ ...formData, is_featured: e.target.checked })
                        }
                        className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                      />
                      Jadikan Berita Utama (Kartu Besar Kiri)
                    </label>

                    <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.is_popular}
                        onChange={(e) =>
                          setFormData({ ...formData, is_popular: e.target.checked })
                        }
                        className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                      />
                      Tampilkan di Berita Terpopuler
                    </label>
                  </div>

                  {/* Tombol Simpan */}
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>{editingId ? 'Simpan Perubahan' : 'Terbitkan Berita'}</span>
                      </>
                    )}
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