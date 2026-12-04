/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Poppins } from 'next/font/google';
import { supabase, slugify, formatViews, formatDateIndo } from '../../../lib/supabase';
import {
  LayoutDashboard,
  FileText,
  PlusCircle,
  Search,
  Edit3,
  Trash2,
  Eye,
  Star,
  Flame,
  ExternalLink,
  X,
  CheckCircle2,
  AlertCircle,
  Lock,
  LogOut,
  Mail,
  KeyRound,
  Image as ImageIcon,
  MapPin,
  Tag,
  TrendingUp,
  Upload,
  Loader2,
  FolderPlus,
  Images,
  BarChart3,
  Award,
  UserCheck,
  Users,
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Heading2,
  Quote,
  RemoveFormatting
} from 'lucide-react';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap'
});

const CHART_BAR_COLORS = [
  'from-[#0B63E5] to-sky-400',
  'from-emerald-600 to-teal-400',
  'from-amber-500 to-yellow-400',
  'from-violet-600 to-purple-400',
  'from-rose-600 to-pink-400',
  'from-cyan-600 to-blue-400',
  'from-orange-600 to-amber-400'
];

function BrandLogo({ light = false }) {
  return (
    <div
      className={`inline-flex items-center select-none ${
        light ? 'bg-white/95 px-3.5 py-2 rounded-2xl shadow-sm' : ''
      }`}
    >
      <img
        src="/jelajah-sukabumi.png"
        alt="Jelajah Sukabumi"
        className="h-10 sm:h-11 w-auto object-contain"
      />
    </div>
  );
}

// Konversi konten teks lama (plain text) ke HTML saat dibuka di editor Word-style
function normalizeContentToHtml(raw) {
  if (!raw) return '';
  if (/<[a-z][\s\S]*>/i.test(raw)) return raw;
  return raw
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => `<p>${line}</p>`)
    .join('');
}

export default function AdminDashboardPage() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('Semua');
  const [toast, setToast] = useState(null);

  const [newCategoryName, setNewCategoryName] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [galleryUrlInput, setGalleryUrlInput] = useState('');

  const fileInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const editorRef = useRef(null);

  const [formData, setFormData] = useState({
    title: '',
    category: '',
    location: '',
    published_by: 'Redaksi Jelajah Sukabumi',
    source_person: '',
    image_url: '',
    gallery_images: [],
    excerpt: '',
    content: '',
    status: 'Published',
    featured: false,
    popular_rank: ''
  });

  // Sinkronkan isi editor visual setiap kali modal dibuka
  useEffect(() => {
    if (isFormModalOpen && editorRef.current) {
      editorRef.current.innerHTML = normalizeContentToHtml(formData.content);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFormModalOpen, editingArticle]);

  const showToast = useCallback((type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const fetchAllData = useCallback(async () => {
    setLoadingData(true);
    const [articlesRes, categoriesRes] = await Promise.all([
      supabase.from('articles').select('*').order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('created_at', { ascending: true })
    ]);

    if (articlesRes.error) {
      showToast('error', `Gagal mengambil berita: ${articlesRes.error.message}`);
    } else {
      setArticles(articlesRes.data || []);
    }

    if (!categoriesRes.error && categoriesRes.data) {
      setCategories(categoriesRes.data);
    }
    setLoadingData(false);
  }, [showToast]);

  useEffect(() => {
    let isMounted = true;

    async function initAuthAndData() {
      const {
        data: { session: currentSession }
      } = await supabase.auth.getSession();

      if (!isMounted) return;
      setSession(currentSession);
      setAuthLoading(false);

      if (currentSession) {
        setLoadingData(true);
        const [articlesRes, categoriesRes] = await Promise.all([
          supabase.from('articles').select('*').order('created_at', { ascending: false }),
          supabase.from('categories').select('*').order('created_at', { ascending: true })
        ]);
        if (!isMounted) return;
        if (!articlesRes.error) setArticles(articlesRes.data || []);
        if (!categoriesRes.error && categoriesRes.data) setCategories(categoriesRes.data);
        setLoadingData(false);
      }
    }

    initAuthAndData();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      if (newSession) {
        fetchAllData();
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [fetchAllData]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password: loginPassword
    });

    if (error) {
      setLoginError('Email atau kata sandi salah. Pastikan akun sudah dibuat di Supabase.');
    } else {
      showToast('success', 'Berhasil masuk ke Panel Admin Redaksi!');
    }
    setIsLoggingIn(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSession(null);
  };

  // Perintah format teks ala Microsoft Word
  const applyEditorCommand = (command, value = null) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, value);
    setFormData((prev) => ({
      ...prev,
      content: editorRef.current?.innerHTML || ''
    }));
  };

  const handleEditorInput = () => {
    if (!editorRef.current) return;
    setFormData((prev) => ({
      ...prev,
      content: editorRef.current.innerHTML
    }));
  };

  const uploadSingleFileToStorage = async (file) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
    const filePath = `berita/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('article-images')
      .upload(filePath, file, { cacheControl: '3600', upsert: false });

    if (uploadError) throw uploadError;

    const { data: publicUrlData } = supabase.storage
      .from('article-images')
      .getPublicUrl(filePath);

    return publicUrlData.publicUrl;
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingImage(true);
    try {
      const publicUrl = await uploadSingleFileToStorage(file);
      setFormData((prev) => ({ ...prev, image_url: publicUrl }));
      showToast('success', 'Foto sampul utama berhasil di-upload!');
    } catch (err) {
      showToast('error', `Gagal upload foto: ${err.message}`);
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleMultipleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsUploadingGallery(true);
    try {
      const uploadedUrls = await Promise.all(
        files.map((file) => uploadSingleFileToStorage(file))
      );
      setFormData((prev) => ({
        ...prev,
        gallery_images: [...(prev.gallery_images || []), ...uploadedUrls]
      }));
      showToast('success', `${uploadedUrls.length} foto galeri berhasil di-upload!`);
    } catch (err) {
      showToast('error', `Gagal upload galeri: ${err.message}`);
    } finally {
      setIsUploadingGallery(false);
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const handleAddGalleryUrl = () => {
    if (!galleryUrlInput.trim()) return;
    setFormData((prev) => ({
      ...prev,
      gallery_images: [...(prev.gallery_images || []), galleryUrlInput.trim()]
    }));
    setGalleryUrlInput('');
  };

  const handleRemoveGalleryImage = (indexToRemove) => {
    setFormData((prev) => ({
      ...prev,
      gallery_images: (prev.gallery_images || []).filter((_, idx) => idx !== indexToRemove)
    }));
  };

  // Sisipkan tag [FOTO_X] di posisi kursor editor
  const handleInsertPhotoTag = (index) => {
    const tagText = `[FOTO_${index + 1}]`;
    const editor = editorRef.current;

    if (editor) {
      editor.focus();
      const selection = window.getSelection();
      if (
        selection &&
        selection.rangeCount > 0 &&
        editor.contains(selection.anchorNode)
      ) {
        const range = selection.getRangeAt(0);
        range.deleteContents();
        const p = document.createElement('p');
        p.textContent = tagText;
        range.insertNode(p);
        range.setStartAfter(p);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
      } else {
        editor.innerHTML += `<p>${tagText}</p><p><br></p>`;
      }
      setFormData((prev) => ({ ...prev, content: editor.innerHTML }));
    }

    showToast(
      'success',
      `Tag ${tagText} disisipkan! Bisa ditambah keterangan seperti [FOTO_${index + 1}: Keterangan].`
    );
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    setSavingCategory(true);
    const cleanName = newCategoryName.trim();
    const { data, error } = await supabase
      .from('categories')
      .insert([{ name: cleanName, slug: slugify(cleanName) }])
      .select()
      .single();

    if (error) {
      showToast('error', 'Kategori sudah ada atau gagal ditambahkan.');
    } else if (data) {
      setCategories((prev) => [...prev, data]);
      setNewCategoryName('');
      showToast('success', `Kategori "${data.name}" berhasil ditambahkan!`);
    }
    setSavingCategory(false);
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Hapus kategori "${cat.name}"?`)) return;
    const { error } = await supabase.from('categories').delete().eq('id', cat.id);
    if (error) {
      showToast('error', error.message);
    } else {
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      showToast('success', `Kategori "${cat.name}" dihapus.`);
    }
  };

  const openCreateModal = () => {
    if (categories.length === 0) {
      showToast('error', 'Buat minimal 1 kategori terlebih dahulu di menu Kelola Kategori!');
      setActiveTab('categories');
      return;
    }
    setEditingArticle(null);
    setGalleryUrlInput('');
    setFormData({
      title: '',
      category: categories[0].name,
      location: 'Sukabumi',
      published_by: 'Redaksi Jelajah Sukabumi',
      source_person: '',
      image_url: '',
      gallery_images: [],
      excerpt: '',
      content: '',
      status: 'Published',
      featured: false,
      popular_rank: ''
    });
    setIsFormModalOpen(true);
  };

  const openEditModal = (article) => {
    setEditingArticle(article);
    setGalleryUrlInput('');
    setFormData({
      title: article.title || '',
      category: article.category || (categories[0]?.name || ''),
      location: article.location || '',
      published_by: article.published_by || 'Redaksi Jelajah Sukabumi',
      source_person: article.source_person || '',
      image_url: article.image_url || '',
      gallery_images: Array.isArray(article.gallery_images) ? article.gallery_images : [],
      excerpt: article.excerpt || '',
      content: article.content || '',
      status: article.status || 'Published',
      featured: Boolean(article.featured),
      popular_rank: article.popular_rank ? String(article.popular_rank) : ''
    });
    setIsFormModalOpen(true);
  };

  const handleSaveArticle = async (e) => {
    e.preventDefault();
    if (!formData.image_url) {
      showToast('error', 'Silakan upload atau masukkan URL foto sampul berita!');
      return;
    }

    const latestHtml = editorRef.current
      ? editorRef.current.innerHTML.trim()
      : formData.content.trim();
    const plainTextCheck = editorRef.current
      ? editorRef.current.innerText.trim()
      : latestHtml.replace(/<[^>]*>/g, '').trim();

    if (!plainTextCheck) {
      showToast('error', 'Isi lengkap berita tidak boleh kosong!');
      return;
    }

    setIsSubmitting(true);

    const payload = {
      title: formData.title.trim(),
      slug: editingArticle
        ? editingArticle.slug
        : `${slugify(formData.title)}-${Math.floor(100 + Math.random() * 900)}`,
      category: formData.category,
      location: formData.location.trim(),
      published_by: formData.published_by.trim() || 'Redaksi Jelajah Sukabumi',
      source_person: formData.source_person.trim() || null,
      image_url: formData.image_url.trim(),
      gallery_images: formData.gallery_images || [],
      excerpt: formData.excerpt.trim(),
      content: latestHtml,
      status: formData.status,
      featured: formData.featured,
      popular_rank: formData.popular_rank ? Number(formData.popular_rank) : null
    };

    if (formData.featured) {
      await supabase.from('articles').update({ featured: false }).neq('id', 0);
    }

    if (editingArticle) {
      const { error } = await supabase
        .from('articles')
        .update(payload)
        .eq('id', editingArticle.id);
      if (error) {
        showToast('error', `Gagal memperbarui berita: ${error.message}`);
      } else {
        showToast('success', 'Berita berhasil diperbarui!');
        setIsFormModalOpen(false);
        fetchAllData();
      }
    } else {
      const { error } = await supabase.from('articles').insert([payload]);
      if (error) {
        showToast('error', `Gagal menerbitkan berita: ${error.message}`);
      } else {
        showToast('success', 'Berita baru berhasil diterbitkan ke halaman utama!');
        setIsFormModalOpen(false);
        fetchAllData();
      }
    }
    setIsSubmitting(false);
  };

  const handleDeleteArticle = async (article) => {
    if (!window.confirm(`Hapus permanen berita "${article.title}"?`)) return;
    const { error } = await supabase.from('articles').delete().eq('id', article.id);
    if (error) {
      showToast('error', `Gagal menghapus: ${error.message}`);
    } else {
      setArticles((prev) => prev.filter((item) => item.id !== article.id));
      showToast('success', 'Berita berhasil dihapus.');
    }
  };

  const handleToggleFeatured = async (article) => {
    const nextState = !article.featured;
    if (nextState) {
      await supabase.from('articles').update({ featured: false }).neq('id', 0);
    }
    await supabase.from('articles').update({ featured: nextState }).eq('id', article.id);
    fetchAllData();
    showToast(
      'success',
      nextState ? 'Dijadikan Berita Utama!' : 'Dihapus dari Berita Utama.'
    );
  };

  if (authLoading) {
    return (
      <div
        className={`${poppins.className} min-h-screen bg-[#0F294A] flex items-center justify-center text-white`}
      >
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#FACC15] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold">Memeriksa sesi Redaksi...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div
        className={`${poppins.className} min-h-screen bg-gradient-to-br from-[#0F294A] via-[#0B4F9F] to-[#0B63E5] flex items-center justify-center p-4`}
      >
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/20">
          <div className="bg-[#0F294A] px-8 py-7 text-center">
            <div className="flex justify-center mb-3">
              <BrandLogo light />
            </div>
            <p className="text-xs font-medium text-blue-200">
              Portal Content Management System (CMS) Redaksi
            </p>
          </div>

          <form onSubmit={handleLogin} className="p-8 space-y-5">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Login Admin Redaksi</h2>
              <p className="text-xs text-slate-500 mt-1">
                Masuk menggunakan akun Administrator Supabase untuk mengelola berita.
              </p>
            </div>

            {loginError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Email Redaksi
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@jelajahsukabumi.id"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#0B63E5] text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#0B63E5] text-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3 rounded-xl bg-[#0B63E5] hover:bg-blue-700 text-white font-extrabold text-sm shadow-lg shadow-blue-600/30 transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{isLoggingIn ? 'Memverifikasi...' : 'Masuk ke Dashboard'}</span>
            </button>

            <div className="pt-2 text-center">
              <Link
                href="/"
                className="text-xs font-bold text-slate-500 hover:text-[#0B63E5]"
              >
                ← Kembali ke Halaman Utama Portal
              </Link>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const totalViews = articles.reduce((sum, item) => sum + (item.views_count || 0), 0);
  const publishedCount = articles.filter((a) => a.status === 'Published').length;
  const featuredArticle = articles.find((a) => a.featured);

  const categoryChartData = (() => {
    const statsMap = {};

    categories.forEach((cat) => {
      statsMap[cat.name] = {
        name: cat.name,
        views: 0,
        articleCount: 0
      };
    });

    articles.forEach((art) => {
      const catName = art.category || 'Lainnya';
      if (!statsMap[catName]) {
        statsMap[catName] = {
          name: catName,
          views: 0,
          articleCount: 0
        };
      }
      statsMap[catName].views += art.views_count || 0;
      statsMap[catName].articleCount += 1;
    });

    return Object.values(statsMap).sort((a, b) => b.views - a.views);
  })();

  const maxCategoryViews = Math.max(...categoryChartData.map((d) => d.views), 1);
  const topCategory = categoryChartData[0] || null;

  const filteredArticles = articles.filter((item) => {
    const matchSearch =
      item.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCat = filterCategory === 'Semua' || item.category === filterCategory;
    return matchSearch && matchCat;
  });

  return (
    <div className={`${poppins.className} min-h-screen bg-[#F4F7FB] text-slate-800 flex`}>
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl text-sm font-bold text-white ${
            toast.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5" />
          ) : (
            <AlertCircle className="w-5 h-5" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* SIDEBAR */}
      <aside className="hidden lg:flex w-64 bg-[#0F294A] text-white flex-col justify-between shrink-0 sticky top-0 h-screen">
        <div>
          <div className="h-20 px-5 flex items-center border-b border-white/10">
            <BrandLogo light />
          </div>

          <div className="p-4 space-y-1.5">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-blue-300/70 mb-2">
              Menu Utama Redaksi
            </p>
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-[#0B63E5] text-white shadow-md'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Ringkasan & Statistik</span>
            </button>

            <button
              onClick={() => setActiveTab('articles')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                activeTab === 'articles'
                  ? 'bg-[#0B63E5] text-white shadow-md'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Kelola Berita ({articles.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('categories')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                activeTab === 'categories'
                  ? 'bg-[#0B63E5] text-white shadow-md'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <FolderPlus className="w-4 h-4" />
              <span>Kelola Kategori ({categories.length})</span>
            </button>

            <button
              onClick={openCreateModal}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold bg-[#FACC15] hover:bg-[#EAB308] text-[#0F294A] transition mt-4 shadow-md cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Tulis Berita Baru</span>
            </button>
          </div>
        </div>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex items-center gap-2.5 px-2">
            <div className="w-9 h-9 rounded-full bg-white p-1 flex items-center justify-center shrink-0 shadow-xs">
              <img
                src="/icon.png"
                alt="Redaksi Admin"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold truncate">Redaksi Admin</p>
              <p className="text-[11px] text-blue-300 truncate">{session.user?.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/"
              className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Portal</span>
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500 text-rose-200 hover:text-white text-xs font-semibold transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </aside>

      {/* KONTEN UTAMA */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 sm:h-20 bg-white border-b border-slate-200/80 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-[#0F294A]">
              {activeTab === 'dashboard'
                ? 'Dashboard Redaksi'
                : activeTab === 'categories'
                ? 'Kelola Kategori Berita'
                : 'Manajemen Berita & Wisata'}
            </h1>
            <p className="text-xs text-slate-500 hidden sm:block">
              Terhubung langsung ke Supabase & Portal Publik Jelajah Sukabumi
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#0B63E5]" />
              <span className="hidden sm:inline">Lihat Website</span>
            </Link>

            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B63E5] hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Tambah Berita</span>
            </button>

            <button
              onClick={handleLogout}
              title="Keluar"
              className="lg:hidden p-2 rounded-xl bg-rose-50 text-rose-600"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Mobile Tab Switcher */}
        <div className="lg:hidden flex items-center gap-2 px-4 pt-3 overflow-x-auto">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 ${
              activeTab === 'dashboard'
                ? 'bg-[#0B63E5] text-white'
                : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            Statistik
          </button>
          <button
            onClick={() => setActiveTab('articles')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 ${
              activeTab === 'articles'
                ? 'bg-[#0B63E5] text-white'
                : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            Berita ({articles.length})
          </button>
          <button
            onClick={() => setActiveTab('categories')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 ${
              activeTab === 'categories'
                ? 'bg-[#0B63E5] text-white'
                : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            Kategori ({categories.length})
          </button>
        </div>

        <main className="p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* TAB 1: DASHBOARD STATISTIK */}
          {activeTab === 'dashboard' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-500">Total Artikel</span>
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0B63E5] flex items-center justify-center">
                      <FileText className="w-5 h-5" />
                    </div>
                  </div>
                  <p className="text-2xl font-black text-slate-900">{articles.length}</p>
                  <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                    {publishedCount} Tayang • {articles.length - publishedCount} Draft
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-500">Total Pembaca</span>
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <TrendingUp className="w-5 h-5" />
                    </div>
                  </div>
                  <p className="text-2xl font-black text-slate-900">
                    {formatViews(totalViews)}
                  </p>
                  <p className="text-[11px] text-slate-400 font-medium mt-1">
                    Akumulasi klik real-time pembaca
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-500">Berita Utama</span>
                    <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center">
                      <Star className="w-5 h-5 fill-amber-400" />
                    </div>
                  </div>
                  <p className="text-sm font-extrabold text-slate-900 line-clamp-2">
                    {featuredArticle ? featuredArticle.title : 'Belum dipilih'}
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-500">Kategori Aktif</span>
                    <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
                      <Tag className="w-5 h-5" />
                    </div>
                  </div>
                  <p className="text-2xl font-black text-slate-900">{categories.length}</p>
                  <button
                    onClick={() => setActiveTab('categories')}
                    className="text-[11px] text-[#0B63E5] font-bold mt-1 hover:underline cursor-pointer"
                  >
                    + Tambah Kategori Baru
                  </button>
                </div>
              </div>

              {/* GRAFIK PEMBACA PER KATEGORI */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-100 shadow-xs p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0B63E5] flex items-center justify-center">
                        <BarChart3 className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="font-extrabold text-base text-[#0F294A]">
                          Grafik Pembaca Berdasarkan Kategori
                        </h2>
                        <p className="text-xs text-slate-500">
                          Perbandingan jumlah tayangan (views) pada setiap kategori berita
                        </p>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">
                      Total: {formatViews(totalViews)} views
                    </span>
                  </div>

                  {categoryChartData.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400">
                      Belum ada data kategori atau artikel untuk ditampilkan di grafik.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {categoryChartData.map((item, idx) => {
                        const widthPercent =
                          item.views > 0
                            ? Math.max(6, Math.round((item.views / maxCategoryViews) * 100))
                            : 2;
                        const sharePercent =
                          totalViews > 0
                            ? ((item.views / totalViews) * 100).toFixed(1)
                            : '0.0';
                        const gradientColor =
                          CHART_BAR_COLORS[idx % CHART_BAR_COLORS.length];

                        return (
                          <div key={item.name} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-5 h-5 rounded-md bg-slate-100 text-slate-700 font-extrabold text-[11px] flex items-center justify-center shrink-0">
                                  {idx + 1}
                                </span>
                                <span className="font-extrabold text-[#0F294A] truncate">
                                  {item.name}
                                </span>
                                <span className="text-[11px] text-slate-400 shrink-0">
                                  ({item.articleCount} berita)
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="font-extrabold text-slate-900">
                                  {formatViews(item.views)} views
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#0B63E5] text-[10.5px] font-bold">
                                  {sharePercent}%
                                </span>
                              </div>
                            </div>

                            <div className="w-full h-3.5 rounded-full bg-slate-100 overflow-hidden p-0.5">
                              <div
                                style={{ width: `${widthPercent}%` }}
                                className={`h-full rounded-full bg-gradient-to-r ${gradientColor} transition-all duration-700`}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* KARTU HIGHLIGHT KATEGORI TERPOPULER */}
                <div className="lg:col-span-4 bg-gradient-to-br from-[#0F294A] via-[#0B4F9F] to-[#0B63E5] text-white rounded-2xl p-6 shadow-md flex flex-col justify-between">
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[#FACC15] text-xs font-extrabold mb-4">
                      <Award className="w-4 h-4" />
                      <span>Kategori Paling Diminati</span>
                    </div>

                    {topCategory ? (
                      <>
                        <h3 className="text-2xl font-black tracking-tight mb-1">
                          {topCategory.name}
                        </h3>
                        <p className="text-xs text-blue-100 leading-relaxed mb-6">
                          Kategori dengan jumlah pembaca tertinggi saat ini di portal Jelajah Sukabumi.
                        </p>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15">
                            <p className="text-[11px] text-blue-200 font-medium">
                              Total Pembaca
                            </p>
                            <p className="text-xl font-black text-[#FACC15] mt-0.5">
                              {formatViews(topCategory.views)}
                            </p>
                          </div>
                          <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15">
                            <p className="text-[11px] text-blue-200 font-medium">
                              Jumlah Berita
                            </p>
                            <p className="text-xl font-black text-white mt-0.5">
                              {topCategory.articleCount}
                            </p>
                          </div>
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-blue-100">
                        Belum ada data pembaca yang tercatat.
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      if (topCategory) {
                        setFilterCategory(topCategory.name);
                        setActiveTab('articles');
                      }
                    }}
                    className="mt-6 w-full py-2.5 px-4 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#0F294A] font-extrabold text-xs transition cursor-pointer"
                  >
                    Lihat Daftar Berita Kategori Ini →
                  </button>
                </div>
              </div>

              {/* BERITA TERBARU DI DATABASE */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="font-extrabold text-base text-[#0F294A]">
                    Berita Terbaru di Database
                  </h2>
                  <button
                    onClick={() => setActiveTab('articles')}
                    className="text-xs font-bold text-[#0B63E5] hover:underline cursor-pointer"
                  >
                    Kelola Semua Berita →
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {articles.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={item.image_url}
                          alt={item.title}
                          className="w-14 h-11 rounded-xl object-cover shrink-0 bg-slate-100"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#0B63E5] text-[10px] font-bold">
                              {item.category}
                            </span>
                            {item.featured && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                                ★ Berita Utama
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {item.title}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-semibold text-slate-500 hidden sm:inline">
                          {formatViews(item.views_count)} views
                        </span>
                        <button
                          onClick={() => openEditModal(item)}
                          className="p-2 rounded-lg hover:bg-blue-50 text-[#0B63E5] cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* TAB 2: KELOLA KATEGORI */}
          {activeTab === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5">
                <form
                  onSubmit={handleAddCategory}
                  className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-4"
                >
                  <div>
                    <h2 className="text-base font-extrabold text-[#0F294A]">
                      Buat Kategori Baru
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Kategori yang dibuat akan langsung tampil di pilihan form berita dan halaman pembaca.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Nama Kategori *
                    </label>
                    <input
                      type="text"
                      required
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Contoh: Wisata Alam, Kuliner, Pemerintahan..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#0B63E5]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingCategory}
                    className="w-full py-2.5 rounded-xl bg-[#0B63E5] hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm cursor-pointer disabled:opacity-60"
                  >
                    {savingCategory ? 'Menyimpan...' : '+ Simpan Kategori'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7">
                <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-100">
                    <h3 className="text-sm font-extrabold text-[#0F294A]">
                      Daftar Kategori Tersedia ({categories.length})
                    </h3>
                  </div>

                  {categories.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      Belum ada kategori. Silakan buat kategori pertama Anda di formulir samping!
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {categories.map((cat, index) => (
                        <div
                          key={cat.id}
                          className="px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50"
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-6 h-6 rounded-full bg-blue-50 text-[#0B63E5] text-xs font-extrabold flex items-center justify-center">
                              {index + 1}
                            </span>
                            <div>
                              <p className="text-sm font-bold text-slate-900">{cat.name}</p>
                              <p className="text-[11px] text-slate-400">slug: {cat.slug}</p>
                            </div>
                          </div>

                          <button
                            onClick={() => handleDeleteCategory(cat)}
                            className="p-2 rounded-xl hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                            title="Hapus Kategori"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: KELOLA BERITA */}
          {activeTab === 'articles' && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row gap-3 justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari judul atau lokasi Sukabumi..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#0B63E5]"
                  />
                </div>

                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 outline-none focus:border-[#0B63E5]"
                >
                  <option value="Semua">Semua Kategori</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {loadingData ? (
                <div className="p-12 text-center text-sm text-slate-500">
                  Memuat data dari Supabase...
                </div>
              ) : filteredArticles.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <p className="font-bold text-slate-700">Belum ada berita ditemukan</p>
                  <button
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B63E5] text-white text-xs font-bold cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    Buat Berita Pertama
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 border-b border-slate-200/70">
                        <th className="py-3.5 px-5">Artikel</th>
                        <th className="py-3.5 px-4">Kategori</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4">Statistik</th>
                        <th className="py-3.5 px-5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredArticles.map((article) => (
                        <tr key={article.id} className="hover:bg-slate-50/70 transition">
                          <td className="py-3.5 px-5 max-w-md">
                            <div className="flex items-center gap-3.5">
                              <img
                                src={article.image_url}
                                alt={article.title}
                                className="w-16 h-12 rounded-xl object-cover shrink-0 bg-slate-100"
                              />
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 line-clamp-1">
                                  {article.title}
                                </p>
                                <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                                  <span>{formatDateIndo(article.created_at)}</span>
                                  {Array.isArray(article.gallery_images) &&
                                    article.gallery_images.length > 0 && (
                                      <span className="inline-flex items-center gap-1 text-[#0B63E5] font-semibold">
                                        • +{article.gallery_images.length} foto galeri
                                      </span>
                                    )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#0B63E5] text-xs font-bold">
                              {article.category}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-col gap-1 items-start">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                  article.status === 'Published'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {article.status}
                              </span>
                              {article.featured && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-600">
                                  <Star className="w-3 h-3 fill-amber-400" /> Berita Utama
                                </span>
                              )}
                              {article.popular_rank && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-orange-600">
                                  <Flame className="w-3 h-3" /> Populer #{article.popular_rank}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-semibold text-slate-600">
                            <span className="inline-flex items-center gap-1">
                              <Eye className="w-3.5 h-3.5 text-slate-400" />
                              {formatViews(article.views_count)}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={() => handleToggleFeatured(article)}
                                title="Jadikan Berita Utama"
                                className={`p-2 rounded-lg transition cursor-pointer ${
                                  article.featured
                                    ? 'bg-amber-50 text-amber-500'
                                    : 'hover:bg-slate-100 text-slate-400'
                                }`}
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    article.featured ? 'fill-amber-400' : ''
                                  }`}
                                />
                              </button>
                              <button
                                onClick={() => openEditModal(article)}
                                title="Edit Berita"
                                className="p-2 rounded-lg hover:bg-blue-50 text-[#0B63E5] transition cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteArticle(article)}
                                title="Hapus Berita"
                                className="p-2 rounded-lg hover:bg-rose-50 text-rose-600 transition cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* MODAL TAMBAH / EDIT BERITA */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden my-8">
            <div className="px-6 py-4 bg-[#0F294A] text-white flex items-center justify-between">
              <h3 className="font-extrabold text-base">
                {editingArticle ? 'Edit Berita' : 'Tulis & Terbitkan Berita Baru'}
              </h3>
              <button
                onClick={() => setIsFormModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveArticle}
              className="p-6 space-y-4 max-h-[82vh] overflow-y-auto"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Judul Berita *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Contoh: Pesona Tersembunyi Curug Cimarinjung..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#0B63E5]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kategori *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#0B63E5]"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Lokasi di Sukabumi
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={formData.location}
                      onChange={(e) =>
                        setFormData({ ...formData, location: e.target.value })
                      }
                      placeholder="Contoh: Geopark Ciletuh, Sukabumi"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#0B63E5]"
                    />
                  </div>
                </div>
              </div>

              {/* DIPUBLIKASIKAN OLEH & NARASUMBER */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Dipublikasikan Oleh
                  </label>
                  <div className="relative">
                    <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={formData.published_by}
                      onChange={(e) =>
                        setFormData({ ...formData, published_by: e.target.value })
                      }
                      placeholder="Contoh: Redaksi Jelajah Sukabumi"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#0B63E5]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Narasumber (Opsional)
                  </label>
                  <div className="relative">
                    <Users className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={formData.source_person}
                      onChange={(e) =>
                        setFormData({ ...formData, source_person: e.target.value })
                      }
                      placeholder="Contoh: Dinas Pariwisata Kab. Sukabumi"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#0B63E5]"
                    />
                  </div>
                </div>
              </div>

              {/* 1. FOTO SAMPUL UTAMA */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <label className="block text-xs font-bold text-slate-700">
                  Foto Sampul Utama Berita *
                </label>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isUploadingImage}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B63E5] hover:bg-blue-700 text-white text-xs font-extrabold shadow-xs transition cursor-pointer shrink-0 disabled:opacity-60"
                  >
                    {isUploadingImage ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Mengunggah...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        <span>Upload Foto Utama</span>
                      </>
                    )}
                  </button>

                  <div className="relative flex-1">
                    <ImageIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      required
                      value={formData.image_url}
                      onChange={(e) =>
                        setFormData({ ...formData, image_url: e.target.value })
                      }
                      placeholder="Atau tempel URL gambar utama..."
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs outline-none focus:border-[#0B63E5]"
                    />
                  </div>
                </div>

                {formData.image_url && (
                  <div className="relative w-full h-36 rounded-xl overflow-hidden border border-slate-200 bg-white">
                    <img
                      src={formData.image_url}
                      alt="Preview Sampul"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              {/* 2. GALERI FOTO TAMBAHAN */}
              <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200/70 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-extrabold text-[#0F294A]">
                    <Images className="w-4 h-4 text-[#0B63E5]" />
                    <span>Galeri Foto Tambahan (Bisa Disisipkan di Tengah Teks)</span>
                  </label>
                  <span className="text-[11px] font-bold text-[#0B63E5]">
                    {(formData.gallery_images || []).length} foto
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleMultipleGalleryUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isUploadingGallery}
                    onClick={() => galleryInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#0F294A] hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition cursor-pointer shrink-0 disabled:opacity-60"
                  >
                    {isUploadingGallery ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Mengunggah Galeri...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5" />
                        <span>Pilih Banyak Foto</span>
                      </>
                    )}
                  </button>

                  <div className="flex flex-1 gap-1.5">
                    <input
                      type="url"
                      value={galleryUrlInput}
                      onChange={(e) => setGalleryUrlInput(e.target.value)}
                      placeholder="Atau tempel URL foto tambahan..."
                      className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs outline-none focus:border-[#0B63E5]"
                    />
                    <button
                      type="button"
                      onClick={handleAddGalleryUrl}
                      className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-blue-50 text-[#0B63E5] text-xs font-bold cursor-pointer shrink-0"
                    >
                      + Tambah
                    </button>
                  </div>
                </div>

                {(formData.gallery_images || []).length > 0 && (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                      {formData.gallery_images.map((url, idx) => (
                        <div
                          key={idx}
                          className="relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-white group"
                        >
                          <img
                            src={url}
                            alt={`Galeri ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md bg-slate-950/75 text-white text-[10px] font-extrabold">
                            #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveGalleryImage(idx)}
                            title="Hapus Foto Ini"
                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInsertPhotoTag(idx)}
                            className="absolute bottom-1.5 inset-x-1.5 py-1 rounded-lg bg-[#0B63E5]/95 hover:bg-blue-700 text-white text-[10.5px] font-extrabold text-center shadow cursor-pointer transition"
                          >
                            + Sisipkan [FOTO_{idx + 1}]
                          </button>
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-600">
                      💡 Klik posisi di dalam kolom <strong>Isi Lengkap Berita</strong> di bawah, lalu tekan tombol <strong>+ Sisipkan [FOTO_1]</strong> untuk meletakkan foto tepat di tengah paragraf tersebut.
                    </p>
                  </>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Ringkasan Singkat (Excerpt) *
                </label>
                <textarea
                  rows={2}
                  required
                  value={formData.excerpt}
                  onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                  placeholder="Ringkasan 1-2 kalimat..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#0B63E5]"
                />
              </div>

              {/* EDITOR ISI LENGKAP BERITA ALA WORD */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Isi Lengkap Berita * (Editor Format Word)
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Shortcut: Ctrl+B (Tebal), Ctrl+I (Miring), Ctrl+U (Garis Bawah)
                  </span>
                </div>

                <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white focus-within:border-[#0B63E5]">
                  {/* Toolbar ala Word */}
                  <div className="flex flex-wrap items-center gap-1 p-2 bg-slate-50 border-b border-slate-200">
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyEditorCommand('bold')}
                      title="Tebal / Bold (Ctrl+B)"
                      className="p-2 rounded-lg hover:bg-white hover:text-[#0B63E5] text-slate-700 transition cursor-pointer"
                    >
                      <Bold className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyEditorCommand('italic')}
                      title="Miring / Italic (Ctrl+I)"
                      className="p-2 rounded-lg hover:bg-white hover:text-[#0B63E5] text-slate-700 transition cursor-pointer"
                    >
                      <Italic className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyEditorCommand('underline')}
                      title="Garis Bawah / Underline (Ctrl+U)"
                      className="p-2 rounded-lg hover:bg-white hover:text-[#0B63E5] text-slate-700 transition cursor-pointer"
                    >
                      <Underline className="w-4 h-4" />
                    </button>

                    <span className="w-px h-5 bg-slate-200 mx-1" />

                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyEditorCommand('formatBlock', 'H3')}
                      title="Subjudul / Heading"
                      className="p-2 rounded-lg hover:bg-white hover:text-[#0B63E5] text-slate-700 transition cursor-pointer"
                    >
                      <Heading2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyEditorCommand('formatBlock', 'BLOCKQUOTE')}
                      title="Kutipan / Quote"
                      className="p-2 rounded-lg hover:bg-white hover:text-[#0B63E5] text-slate-700 transition cursor-pointer"
                    >
                      <Quote className="w-4 h-4" />
                    </button>

                    <span className="w-px h-5 bg-slate-200 mx-1" />

                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyEditorCommand('insertUnorderedList')}
                      title="Daftar Poin (Bullet List)"
                      className="p-2 rounded-lg hover:bg-white hover:text-[#0B63E5] text-slate-700 transition cursor-pointer"
                    >
                      <List className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyEditorCommand('insertOrderedList')}
                      title="Daftar Bernomor (Numbered List)"
                      className="p-2 rounded-lg hover:bg-white hover:text-[#0B63E5] text-slate-700 transition cursor-pointer"
                    >
                      <ListOrdered className="w-4 h-4" />
                    </button>

                    <span className="w-px h-5 bg-slate-200 mx-1" />

                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyEditorCommand('justifyLeft')}
                      title="Rata Kiri"
                      className="p-2 rounded-lg hover:bg-white hover:text-[#0B63E5] text-slate-700 transition cursor-pointer"
                    >
                      <AlignLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyEditorCommand('justifyCenter')}
                      title="Rata Tengah"
                      className="p-2 rounded-lg hover:bg-white hover:text-[#0B63E5] text-slate-700 transition cursor-pointer"
                    >
                      <AlignCenter className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyEditorCommand('justifyRight')}
                      title="Rata Kanan"
                      className="p-2 rounded-lg hover:bg-white hover:text-[#0B63E5] text-slate-700 transition cursor-pointer"
                    >
                      <AlignRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyEditorCommand('justifyFull')}
                      title="Rata Kiri-Kanan (Justify)"
                      className="p-2 rounded-lg hover:bg-white hover:text-[#0B63E5] text-slate-700 transition cursor-pointer"
                    >
                      <AlignJustify className="w-4 h-4" />
                    </button>

                    <span className="w-px h-5 bg-slate-200 mx-1" />

                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyEditorCommand('removeFormat')}
                      title="Hapus Format Teks"
                      className="p-2 rounded-lg hover:bg-rose-50 hover:text-rose-600 text-slate-500 transition cursor-pointer"
                    >
                      <RemoveFormatting className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Area Tulis WYSIWYG */}
                  <div
                    ref={editorRef}
                    contentEditable
                    suppressContentEditableWarning
                    onInput={handleEditorInput}
                    data-placeholder="Tulis paragraf berita lengkap di sini... Blok teks lalu tekan Bold / Italic di atas. Gunakan [FOTO_1] di baris baru untuk menampilkan foto ke-1 di tengah berita."
                    className="min-h-[220px] max-h-[380px] overflow-y-auto px-4 py-3 text-sm text-slate-800 leading-relaxed outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400 [&_h3]:text-lg [&_h3]:font-extrabold [&_h3]:text-[#0F294A] [&_h3]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:my-2 [&_blockquote]:border-l-4 [&_blockquote]:border-[#0B63E5] [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-slate-600 [&_blockquote]:my-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Status Publikasi
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                  >
                    <option value="Published">Published (Tayang)</option>
                    <option value="Draft">Draft (Simpan Dulu)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Urutan Terpopuler
                  </label>
                  <select
                    value={formData.popular_rank}
                    onChange={(e) =>
                      setFormData({ ...formData, popular_rank: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                  >
                    <option value="">Otomatis (Views Terbanyak)</option>
                    <option value="1">Peringkat #1</option>
                    <option value="2">Peringkat #2</option>
                    <option value="3">Peringkat #3</option>
                  </select>
                </div>

                <div className="flex items-center pt-4">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={formData.featured}
                      onChange={(e) =>
                        setFormData({ ...formData, featured: e.target.checked })
                      }
                      className="w-4 h-4 rounded text-[#0B63E5]"
                    />
                    <span>Jadikan Berita Utama</span>
                  </label>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isUploadingImage || isUploadingGallery}
                  className="px-6 py-2.5 rounded-xl bg-[#0B63E5] hover:bg-blue-700 text-white text-xs font-extrabold shadow-lg shadow-blue-600/25 disabled:opacity-60 cursor-pointer"
                >
                  {isSubmitting
                    ? 'Menyimpan...'
                    : editingArticle
                    ? 'Simpan Perubahan'
                    : 'Terbitkan Berita'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}