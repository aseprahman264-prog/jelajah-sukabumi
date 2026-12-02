/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Poppins } from 'next/font/google';
import { supabase, formatViews, formatDateIndo } from '../../lib/supabase';
import {
  Home,
  Search,
  Moon,
  Sun,
  MapPin,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Newspaper,
  Mountain,
  Landmark,
  GraduationCap,
  Trophy,
  Laptop,
  Handshake,
  LayoutGrid,
  Calendar,
  Eye,
  Flame,
  Send,
  Camera,
  Lock,
  Menu,
  X,
  Loader2,
  Compass,
  Utensils
} from 'lucide-react';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap'
});

const HERO_SLIDES = [
  {
    badge: 'Sukabumi, Jawa Barat',
    titleWhite: 'Jelajah',
    titleYellow: 'Sukabumi',
    subtitle: 'Berita Terkini, Informasi Terpercaya, dan Pesona Negeri di Sukabumi',
    bgImage:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=80',
    showcaseImage:
      'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=1000&q=80'
  },
  {
    badge: 'Destinasi Unggulan',
    titleWhite: 'Pesona',
    titleYellow: 'Alam & Budaya',
    subtitle: 'Menyusuri Keindahan Curug, Pantai Selatan, hingga Kearifan Lokal Tatar Sunda',
    bgImage:
      'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1600&q=80',
    showcaseImage:
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1000&q=80'
  },
  {
    badge: 'Kabar Daerah Terkini',
    titleWhite: 'Informasi',
    titleYellow: 'Aktual & Akurat',
    subtitle: 'Update Pembangunan, Pendidikan, Ekonomi, dan Olahraga Kabupaten & Kota Sukabumi',
    bgImage:
      'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1600&q=80',
    showcaseImage:
      'https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&w=1000&q=80'
  }
];

const CATEGORY_STYLES = [
  {
    activeBg: 'bg-[#0B63E5]',
    iconBox: 'bg-[#0B63E5] text-white shadow-md shadow-blue-600/25',
    badge: 'bg-[#0B63E5] text-white'
  },
  {
    activeBg: 'bg-emerald-600',
    iconBox: 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25',
    badge: 'bg-emerald-600 text-white'
  },
  {
    activeBg: 'bg-orange-600',
    iconBox: 'bg-orange-600 text-white shadow-md shadow-orange-600/25',
    badge: 'bg-orange-600 text-white'
  },
  {
    activeBg: 'bg-violet-600',
    iconBox: 'bg-violet-600 text-white shadow-md shadow-violet-600/25',
    badge: 'bg-violet-600 text-white'
  },
  {
    activeBg: 'bg-rose-600',
    iconBox: 'bg-rose-600 text-white shadow-md shadow-rose-600/25',
    badge: 'bg-rose-600 text-white'
  },
  {
    activeBg: 'bg-sky-600',
    iconBox: 'bg-sky-600 text-white shadow-md shadow-sky-600/25',
    badge: 'bg-sky-600 text-white'
  },
  {
    activeBg: 'bg-amber-600',
    iconBox: 'bg-amber-600 text-white shadow-md shadow-amber-600/25',
    badge: 'bg-amber-600 text-white'
  },
  {
    activeBg: 'bg-indigo-600',
    iconBox: 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25',
    badge: 'bg-indigo-600 text-white'
  }
];

const getCategoryVisual = (name, index = 0) => {
  const lower = (name || '').toLowerCase();
  let IconComp = Compass;

  if (lower.includes('berita utama') || lower.includes('berita')) IconComp = Newspaper;
  else if (lower.includes('wisata') || lower.includes('alam')) IconComp = Mountain;
  else if (lower.includes('budaya') || lower.includes('seni')) IconComp = Landmark;
  else if (lower.includes('pendidikan') || lower.includes('sekolah')) IconComp = GraduationCap;
  else if (lower.includes('olahraga') || lower.includes('sport')) IconComp = Trophy;
  else if (lower.includes('teknologi') || lower.includes('digital')) IconComp = Laptop;
  else if (lower.includes('ekonomi') || lower.includes('umkm')) IconComp = Handshake;
  else if (lower.includes('kuliner') || lower.includes('makan')) IconComp = Utensils;
  else if (lower.includes('pemerintah')) IconComp = Landmark;
  else IconComp = LayoutGrid;

  const style = CATEGORY_STYLES[index % CATEGORY_STYLES.length];
  return { IconComp, ...style };
};

const getCategoryBadgeColor = (category) => {
  if (!category) return 'bg-[#0B63E5] text-white';
  let hash = 0;
  for (let i = 0; i < category.length; i++) {
    hash = category.charCodeAt(i) + ((hash << 5) - hash);
  }
  return CATEGORY_STYLES[Math.abs(hash) % CATEGORY_STYLES.length].badge;
};

function JelajahSukabumiLogo() {
  return (
    <div className="flex items-center select-none">
      <img
        src="/jelajah-sukabumi.png"
        alt="Jelajah Sukabumi"
        className="h-9 sm:h-11 w-auto object-contain"
      />
    </div>
  );
}

function HomeContent() {
  const searchParams = useSearchParams();
  const initialCategoryFromUrl = searchParams?.get('kategori') || 'Semua';

  const [articles, setArticles] = useState([]);
  const [dbCategories, setDbCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [activeNav, setActiveNav] = useState(initialCategoryFromUrl);
  const [searchQuery, setSearchQuery] = useState('');
  const [heroIndex, setHeroIndex] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSuccess, setNewsletterSuccess] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreDropdownOpen, setMoreDropdownOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function fetchData() {
      const [articlesRes, categoriesRes] = await Promise.all([
        supabase
          .from('articles')
          .select('*')
          .eq('status', 'Published')
          .order('created_at', { ascending: false }),
        supabase
          .from('categories')
          .select('*')
          .order('created_at', { ascending: true })
      ]);

      if (!isMounted) return;
      if (!articlesRes.error && articlesRes.data) setArticles(articlesRes.data);
      if (!categoriesRes.error && categoriesRes.data) setDbCategories(categoriesRes.data);
      setLoading(false);
    }

    fetchData();

    return () => {
      isMounted = false;
    };
  }, []);

  const floatingCategories = dbCategories.map((cat, idx) => ({
    id: cat.name,
    name: cat.name,
    ...getCategoryVisual(cat.name, idx)
  }));

  const primaryDesktopNavs = dbCategories.slice(0, 5);
  const extraDesktopNavs = dbCategories.slice(5);

  const filteredArticles = articles.filter((art) => {
    const matchesSearch =
      art.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      art.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      art.location?.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (activeNav === 'Semua' || activeNav.toLowerCase() === 'berita utama') return true;
    return art.category?.toLowerCase() === activeNav.toLowerCase();
  });

  const mainFeaturedArticle =
    filteredArticles.length === 0
      ? null
      : filteredArticles.find((a) => a.featured) || filteredArticles[0];

  const middleStackedArticles = !mainFeaturedArticle
    ? []
    : filteredArticles.filter((a) => a.id !== mainFeaturedArticle.id).slice(0, 3);

  const extraGridArticles = (() => {
    if (!mainFeaturedArticle) return [];
    const usedIds = new Set([
      mainFeaturedArticle.id,
      ...middleStackedArticles.map((a) => a.id)
    ]);
    return filteredArticles.filter((a) => !usedIds.has(a.id));
  })();

  const popularArticles = (() => {
    const ranked = articles
      .filter((a) => a.popular_rank !== null && a.popular_rank !== undefined)
      .sort((a, b) => a.popular_rank - b.popular_rank);
    if (ranked.length >= 3) return ranked.slice(0, 3);
    return [...articles]
      .sort((a, b) => (b.views_count || 0) - (a.views_count || 0))
      .slice(0, 3);
  })();

  const currentHero = HERO_SLIDES[heroIndex];

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterSuccess(true);
    setNewsletterEmail('');
    setTimeout(() => setNewsletterSuccess(false), 4000);
  };

  return (
    <div
      className={`${poppins.className} min-h-screen flex flex-col overflow-x-hidden transition-colors duration-200 ${
        darkMode ? 'bg-slate-950 text-slate-100' : 'bg-[#F4F7FB] text-slate-900'
      }`}
    >
      {/* NAVBAR */}
      <header
        className={`sticky top-0 z-40 border-b transition-colors ${
          darkMode
            ? 'bg-slate-900/95 border-slate-800 backdrop-blur'
            : 'bg-white border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.04)]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-3">
          <button
            onClick={() => {
              setActiveNav('Semua');
              setSearchQuery('');
              setMobileMenuOpen(false);
            }}
            className="cursor-pointer shrink-0"
          >
            <JelajahSukabumiLogo />
          </button>

          {/* Menu Desktop */}
          <nav className="hidden lg:flex items-center gap-1">
            <button
              onClick={() => setActiveNav('Semua')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeNav === 'Semua'
                  ? 'bg-[#0B63E5] text-white shadow-sm shadow-blue-600/25'
                  : darkMode
                  ? 'text-slate-300 hover:text-white hover:bg-slate-800'
                  : 'text-[#0F294A] hover:text-[#0B63E5] hover:bg-blue-50/70'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>Beranda</span>
            </button>

            {primaryDesktopNavs.map((cat) => {
              const isActive = activeNav === cat.name;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveNav(cat.name)}
                  className={`px-3.5 py-2 rounded-full text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#0B63E5] text-white shadow-sm shadow-blue-600/25'
                      : darkMode
                      ? 'text-slate-300 hover:text-white hover:bg-slate-800'
                      : 'text-[#0F294A] hover:text-[#0B63E5] hover:bg-blue-50/70'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}

            {extraDesktopNavs.length > 0 && (
              <div
                className="relative"
                onMouseEnter={() => setMoreDropdownOpen(true)}
                onMouseLeave={() => setMoreDropdownOpen(false)}
              >
                <button
                  onClick={() => setMoreDropdownOpen(!moreDropdownOpen)}
                  className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    extraDesktopNavs.some((c) => c.name === activeNav)
                      ? 'bg-[#0B63E5] text-white'
                      : darkMode
                      ? 'text-slate-300 hover:bg-slate-800'
                      : 'text-[#0F294A] hover:bg-blue-50/70'
                  }`}
                >
                  <span>Lainnya</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>

                {moreDropdownOpen && (
                  <div className="absolute right-0 top-full pt-1.5 w-48 z-50">
                    <div
                      className={`rounded-2xl border shadow-xl p-1.5 space-y-0.5 ${
                        darkMode
                          ? 'bg-slate-900 border-slate-800'
                          : 'bg-white border-slate-100'
                      }`}
                    >
                      {extraDesktopNavs.map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => {
                            setActiveNav(cat.name);
                            setMoreDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                            activeNav === cat.name
                              ? 'bg-[#0B63E5] text-white'
                              : darkMode
                              ? 'text-slate-300 hover:bg-slate-800'
                              : 'text-slate-700 hover:bg-blue-50 hover:text-[#0B63E5]'
                          }`}
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Aksi Kanan */}
          <div className="flex items-center gap-2">
            <div className="relative hidden md:block w-44 xl:w-52">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari berita..."
                className={`w-full pl-3.5 pr-8 py-2 rounded-full text-xs outline-none border transition-all ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-400 focus:border-blue-500'
                    : 'bg-[#F4F7FB] border-slate-200 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-[#0B57D0]'
                }`}
              />
              <Search
                className={`w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              />
            </div>

            {/* Ikon Gembok Rahasia untuk Admin */}
            <Link
              href="/admin"
              title="Akses Redaksi"
              aria-label="Akses Redaksi"
              className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all shrink-0 ${
                darkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-amber-400 hover:border-amber-400/50'
                  : 'bg-[#F4F7FB] border-slate-200 text-slate-600 hover:text-[#0B63E5] hover:border-blue-300 hover:bg-blue-50'
              }`}
            >
              <Lock className="w-4 h-4" />
            </Link>

            <button
              onClick={() => setDarkMode(!darkMode)}
              title={darkMode ? 'Mode Terang' : 'Mode Gelap'}
              className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                darkMode
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-[#0F172A] text-white hover:bg-[#0B57D0]'
              }`}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-white absolute -bottom-0.5 -right-0.5" />
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Buka Menu"
              className={`lg:hidden w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                darkMode
                  ? 'border-slate-700 text-slate-200 bg-slate-800'
                  : 'border-slate-200 text-slate-700 bg-slate-50'
              }`}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Drawer Menu Mobile */}
        {mobileMenuOpen && (
          <div
            className={`lg:hidden px-4 py-4 border-t space-y-3.5 shadow-lg ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'
            }`}
          >
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari berita atau wisata Sukabumi..."
                className={`w-full pl-4 pr-10 py-2.5 rounded-full text-sm border outline-none ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              />
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  setActiveNav('Semua');
                  setMobileMenuOpen(false);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                  activeNav === 'Semua'
                    ? 'bg-[#0B63E5] text-white shadow-xs'
                    : darkMode
                    ? 'bg-slate-800 text-slate-300'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                Beranda
              </button>
              {dbCategories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setActiveNav(cat.name);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                    activeNav === cat.name
                      ? 'bg-[#0B63E5] text-white shadow-xs'
                      : darkMode
                      ? 'bg-slate-800 text-slate-300'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1">
        {/* 1. HERO BANNER */}
        <section className="relative overflow-hidden bg-slate-900 rounded-b-[24px] sm:rounded-b-[36px] shadow-md">
          <div className="absolute inset-0 lg:w-[74%]">
            <img
              src={currentHero.bgImage}
              alt="Panorama Sukabumi"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/45 to-slate-950/20 lg:from-slate-950/65 lg:via-slate-950/25 lg:to-transparent" />
          </div>

          <div
            className="hidden lg:block absolute top-0 right-0 bottom-0 w-[38%] overflow-hidden"
            style={{ clipPath: 'polygon(18% 0, 100% 0, 100% 100%, 0% 100%)' }}
          >
            <img
              src={currentHero.showcaseImage}
              alt="Destinasi Sukabumi"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-sky-900/15" />
            <div
              className="absolute inset-y-0 left-0 w-7 bg-[#0B63E5]/90"
              style={{ clipPath: 'polygon(72% 0, 100% 0, 28% 100%, 0% 100%)' }}
            />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[300px] sm:min-h-[370px] lg:h-[400px] pt-7 pb-14 sm:pt-10 sm:pb-16 lg:py-0 flex items-center">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center w-full">
              <div className="lg:col-span-8 text-white z-10 lg:pr-8">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0B63E5] text-[11px] sm:text-xs font-semibold text-white mb-3 sm:mb-4 shadow-md">
                  <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  {currentHero.badge}
                </div>

                <h1 className="text-[30px] sm:text-5xl lg:text-[56px] font-black tracking-tight leading-[1.08] mb-2.5 sm:mb-3.5 drop-shadow-[0_3px_12px_rgba(0,0,0,0.65)]">
                  <span className="text-white">{currentHero.titleWhite} </span>
                  <span className="text-[#FACC15]">{currentHero.titleYellow}</span>
                </h1>

                <p className="text-xs sm:text-[18px] lg:text-[19px] font-medium text-slate-100 max-w-xl leading-relaxed mb-5 sm:mb-7 drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]">
                  {currentHero.subtitle}
                </p>

                <button
                  onClick={() => {
                    document
                      .getElementById('berita-section')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#0F294A] font-extrabold text-xs sm:text-[15px] shadow-lg shadow-slate-950/35 transition-all cursor-pointer"
                >
                  <span>Eksplor Berita</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            </div>

            <div className="absolute bottom-9 sm:bottom-12 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
              {HERO_SLIDES.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setHeroIndex(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    heroIndex === idx
                      ? 'w-6 bg-white shadow'
                      : 'w-2 bg-white/50 hover:bg-white/80'
                  }`}
                  aria-label={`Slide ${idx + 1}`}
                />
              ))}
            </div>

            <div className="hidden sm:flex items-center gap-2.5 absolute bottom-12 right-6 lg:right-8 z-20">
              <button
                onClick={() =>
                  setHeroIndex((prev) =>
                    prev === 0 ? HERO_SLIDES.length - 1 : prev - 1
                  )
                }
                className="w-9 h-9 rounded-full bg-slate-950/55 hover:bg-slate-950/80 text-white border border-white/30 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() =>
                  setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length)
                }
                className="w-9 h-9 rounded-full bg-slate-950/55 hover:bg-slate-950/80 text-white border border-white/30 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* 2. BAR KATEGORI MENGAMBANG */}
        {floatingCategories.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-7 sm:-mt-10 relative z-20">
            <div
              className={`rounded-2xl shadow-[0_12px_32px_rgba(15,23,42,0.09)] border p-2.5 sm:p-2 grid grid-cols-4 lg:grid-cols-8 gap-1.5 ${
                darkMode
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-100'
              }`}
            >
              {floatingCategories.map((cat) => {
                const IconComp = cat.IconComp;
                const isSelected =
                  activeNav.toLowerCase() === cat.id.toLowerCase() ||
                  (activeNav === 'Semua' && cat.id.toLowerCase() === 'berita utama');

                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveNav(cat.id)}
                    className={`flex flex-col lg:flex-row items-center justify-center text-center lg:text-left gap-1.5 lg:gap-2 px-1.5 py-2 lg:px-2.5 lg:py-2.5 rounded-xl transition-all cursor-pointer group ${
                      isSelected
                        ? `${cat.activeBg} text-white shadow-md`
                        : darkMode
                        ? 'hover:bg-slate-800/80 text-slate-200'
                        : 'hover:bg-slate-50 text-[#0F294A]'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                        isSelected
                          ? 'bg-white/20 text-white ring-1 ring-white/40'
                          : cat.iconBox
                      }`}
                    >
                      <IconComp className="w-4 h-4 stroke-[2.2]" />
                    </div>
                    <span className="text-[10.5px] sm:text-[11.5px] font-extrabold leading-[1.2] line-clamp-2">
                      {cat.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. GRID BERITA 3 KOLOM */}
        <section
          id="berita-section"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-7 pb-10"
        >
          {((activeNav !== 'Semua' && activeNav.toLowerCase() !== 'berita utama') || searchQuery) && (
            <div className="mb-5 flex items-center justify-between gap-2 bg-blue-50 border border-blue-200 px-3.5 py-2.5 rounded-xl text-slate-900">
              <p className="text-xs font-semibold truncate">
                Kategori:{' '}
                <span className="font-extrabold text-[#0B57D0]">{activeNav}</span>
                {searchQuery && (
                  <>
                    {' '}
                    • Cari: <span className="font-bold">&ldquo;{searchQuery}&rdquo;</span>
                  </>
                )}
              </p>
              <button
                onClick={() => {
                  setActiveNav('Semua');
                  setSearchQuery('');
                }}
                className="text-xs font-extrabold text-[#0B57D0] hover:underline shrink-0 cursor-pointer"
              >
                Reset
              </button>
            </div>
          )}

          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-[#0B63E5] mb-2" />
              <p className="text-sm font-semibold">Memuat berita Jelajah Sukabumi...</p>
            </div>
          ) : filteredArticles.length === 0 ? (
            <div
              className={`rounded-2xl p-8 sm:p-12 text-center border ${
                darkMode
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <Newspaper className="w-10 h-10 text-[#0B57D0] mx-auto mb-2.5" />
              <h3 className="font-bold text-base">
                Belum ada berita pada kategori ini
              </h3>
              <p className="text-xs text-slate-500 mt-1 mb-5 max-w-md mx-auto">
                Artikel untuk kategori atau kata kunci pencarian tersebut belum tersedia saat ini.
              </p>
              <button
                onClick={() => {
                  setActiveNav('Semua');
                  setSearchQuery('');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0B63E5] hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                Lihat Semua Berita
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* KOLOM KIRI: BERITA UTAMA BESAR */}
              {mainFeaturedArticle && (
                <div className="lg:col-span-5 flex">
                  <Link
                    href={`/berita/${mainFeaturedArticle.slug}`}
                    className="relative w-full h-[300px] sm:h-[400px] lg:h-[440px] rounded-2xl overflow-hidden shadow-md group bg-slate-900 block"
                  >
                    <img
                      src={mainFeaturedArticle.image_url}
                      alt={mainFeaturedArticle.title}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />

                    <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold shadow ${getCategoryBadgeColor(
                          mainFeaturedArticle.category
                        )}`}
                      >
                        <Mountain className="w-3.5 h-3.5" />
                        {mainFeaturedArticle.category}
                      </span>
                    </div>

                    <div className="absolute bottom-4 left-4 right-4 sm:bottom-5 sm:left-5 sm:right-5 flex items-end justify-between gap-3">
                      <div className="text-white">
                        <h2 className="text-lg sm:text-[22px] font-extrabold leading-snug mb-2 group-hover:text-[#FACC15] transition-colors line-clamp-3">
                          {mainFeaturedArticle.title}
                        </h2>
                        <div className="flex items-center gap-2.5 text-[11px] sm:text-xs text-slate-200 font-medium">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-300" />
                            {formatDateIndo(mainFeaturedArticle.created_at)}
                          </span>
                          <span className="opacity-50">|</span>
                          <span className="inline-flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5 text-slate-300" />
                            {formatViews(mainFeaturedArticle.views_count)}
                          </span>
                        </div>
                      </div>

                      <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-white/70 bg-white/10 group-hover:bg-[#FACC15] group-hover:border-[#FACC15] group-hover:text-[#0F294A] text-white flex items-center justify-center shrink-0 transition-all">
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    </div>
                  </Link>
                </div>
              )}

              {/* KOLOM TENGAH: 3 KARTU BERITA STACKED */}
              <div className="lg:col-span-4 flex flex-col justify-between gap-3 sm:gap-3.5">
                {middleStackedArticles.map((item) => (
                  <Link
                    key={item.id}
                    href={`/berita/${item.slug}`}
                    className={`p-2.5 sm:p-3 rounded-2xl border shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-md transition-all flex items-center gap-3 sm:gap-3.5 group ${
                      darkMode
                        ? 'bg-slate-900 border-slate-800 hover:border-blue-700'
                        : 'bg-white border-slate-100 hover:border-blue-200'
                    }`}
                  >
                    <div className="w-[96px] h-[86px] sm:w-[125px] sm:h-[105px] rounded-xl overflow-hidden shrink-0 bg-slate-200">
                      <img
                        src={item.image_url}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span
                        className={`inline-block px-2 py-0.5 sm:px-2.5 rounded-full text-[10px] sm:text-[11px] font-bold mb-1 sm:mb-1.5 ${getCategoryBadgeColor(
                          item.category
                        )}`}
                      >
                        {item.category}
                      </span>
                      <h3
                        className={`text-[12.5px] sm:text-[13px] font-extrabold leading-snug line-clamp-2 mb-1.5 sm:mb-2 group-hover:text-[#0B63E5] transition-colors ${
                          darkMode ? 'text-slate-100' : 'text-[#0F294A]'
                        }`}
                      >
                        {item.title}
                      </h3>
                      <div className="flex items-center gap-2 text-[10.5px] sm:text-[11px] text-slate-400 font-medium">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDateIndo(item.created_at)}
                        </span>
                        <span>|</span>
                        <span className="inline-flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {formatViews(item.views_count)}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {/* KOLOM KANAN: BERITA TERPOPULER + NEWSLETTER */}
              <div className="lg:col-span-3 flex flex-col justify-between gap-4">
                <div
                  className={`rounded-2xl overflow-hidden border shadow-[0_4px_16px_rgba(15,23,42,0.05)] ${
                    darkMode
                      ? 'bg-slate-900 border-slate-800'
                      : 'bg-white border-slate-100'
                  }`}
                >
                  <div className="bg-[#0B4F9F] px-4 py-3 flex items-center justify-between text-white">
                    <div className="flex items-center gap-1.5 font-extrabold text-sm">
                      <Flame className="w-4 h-4 text-orange-400 fill-orange-400" />
                      <span>Berita Terpopuler</span>
                    </div>
                    <button
                      onClick={() => setActiveNav('Semua')}
                      className="text-[11px] font-semibold text-blue-100 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      Lihat Semua
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="p-3.5 space-y-3">
                    {popularArticles.map((pop, idx) => (
                      <Link
                        key={pop.id}
                        href={`/berita/${pop.slug}`}
                        className="flex items-center gap-2.5 group"
                      >
                        <span className="w-5 h-5 rounded-full bg-blue-100 text-[#0B63E5] font-extrabold text-[11px] flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <img
                          src={pop.image_url}
                          alt={pop.title}
                          className="w-14 h-11 rounded-lg object-cover shrink-0 bg-slate-200"
                        />
                        <div className="min-w-0 flex-1">
                          <h4
                            className={`text-xs font-bold leading-snug line-clamp-2 group-hover:text-[#0B63E5] transition-colors ${
                              darkMode ? 'text-slate-100' : 'text-[#0F294A]'
                            }`}
                          >
                            {pop.title}
                          </h4>
                          <p className="text-[10.5px] text-slate-400 font-medium mt-0.5">
                            {formatViews(pop.views_count)} dibaca
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Newsletter */}
                <div
                  className={`rounded-2xl p-4 border relative overflow-hidden ${
                    darkMode
                      ? 'bg-slate-900 border-slate-800'
                      : 'bg-[#EFF6FF] border-blue-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-[#0B63E5] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                        <Send className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h4
                          className={`text-sm font-extrabold leading-tight ${
                            darkMode ? 'text-white' : 'text-[#0F294A]'
                          }`}
                        >
                          Berlangganan Newsletter
                        </h4>
                        <p
                          className={`text-[11px] leading-snug mt-0.5 ${
                            darkMode ? 'text-slate-400' : 'text-slate-600'
                          }`}
                        >
                          Dapatkan update berita terbaru dari Jelajah Sukabumi langsung ke email Anda.
                        </p>
                      </div>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-[#0B63E5] flex items-center justify-center shrink-0">
                      <Camera className="w-5 h-5" />
                    </div>
                  </div>

                  {newsletterSuccess ? (
                    <p className="text-xs font-bold text-emerald-600 py-2">
                      Berhasil berlangganan! Terima kasih.
                    </p>
                  ) : (
                    <form onSubmit={handleNewsletterSubmit} className="flex items-center gap-1.5">
                      <input
                        type="email"
                        required
                        value={newsletterEmail}
                        onChange={(e) => setNewsletterEmail(e.target.value)}
                        placeholder="Masukkan email Anda..."
                        className={`flex-1 min-w-0 px-3 py-2 rounded-xl text-xs outline-none border ${
                          darkMode
                            ? 'bg-slate-800 border-slate-700 text-white'
                            : 'bg-white border-blue-200/80 text-slate-800'
                        }`}
                      />
                      <button
                        type="submit"
                        aria-label="Kirim"
                        className="w-9 h-9 rounded-xl bg-[#0B63E5] hover:bg-blue-700 text-white flex items-center justify-center shrink-0 shadow-sm cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ARTIKEL TAMBAHAN */}
          {extraGridArticles.length > 0 && (
            <div className="mt-8">
              <h3 className="text-base sm:text-lg font-extrabold mb-4">
                Kabar & Destinasi Lainnya
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {extraGridArticles.map((art) => (
                  <Link
                    key={art.id}
                    href={`/berita/${art.slug}`}
                    className={`rounded-2xl overflow-hidden border shadow-sm hover:shadow-md transition-all group block ${
                      darkMode
                        ? 'bg-slate-900 border-slate-800'
                        : 'bg-white border-slate-100'
                    }`}
                  >
                    <div className="aspect-[16/9] overflow-hidden bg-slate-200 relative">
                      <img
                        src={art.image_url}
                        alt={art.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span
                        className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getCategoryBadgeColor(
                          art.category
                        )}`}
                      >
                        {art.category}
                      </span>
                    </div>
                    <div className="p-4">
                      <h4 className="font-extrabold text-sm line-clamp-2 mb-1.5 group-hover:text-[#0B57D0]">
                        {art.title}
                      </h4>
                      <p className="text-xs text-slate-500 line-clamp-2 mb-3">
                        {art.excerpt}
                      </p>
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>{formatDateIndo(art.created_at)}</span>
                        <span>{formatViews(art.views_count)} dibaca</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* BOTTOM PROMO BANNER */}
          <div className="mt-6 rounded-2xl overflow-hidden bg-[#0B57D0] relative h-auto sm:h-[84px] px-5 py-5 sm:px-8 sm:py-0 flex flex-col sm:flex-row items-center justify-between gap-3.5 shadow-md text-center sm:text-left">
            <img
              src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1400&q=80"
              alt="Panorama Sukabumi"
              className="absolute inset-0 w-full h-full object-cover opacity-25 mix-blend-luminosity"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B57D0]/95 via-[#0B63E5]/85 to-[#06398A]/95" />

            <div className="flex items-center gap-4 text-white z-10">
              <p className="text-[15px] sm:text-[20px] font-bold italic tracking-tight">
                Sukabumi, Lebih dari Sekadar Destinasi
              </p>
            </div>

            <button
              onClick={() => {
                if (dbCategories.length > 0) setActiveNav(dbCategories[0].name);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#0F294A] font-extrabold text-xs sm:text-sm shadow transition-all cursor-pointer z-10 shrink-0"
            >
              <span>Jelajahi Sekarang</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </section>
      </main>

      {/* FOOTER PORTAL */}
      <footer
        className={`mt-10 border-t transition-colors ${
          darkMode
            ? 'bg-slate-900 border-slate-800 text-slate-300'
            : 'bg-[#0F294A] border-slate-800 text-slate-300'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <button
              onClick={() => {
                setActiveNav('Semua');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center bg-white/95 px-3.5 py-2 rounded-2xl shadow-xs mb-2 cursor-pointer"
            >
              <img
                src="/jelajah-sukabumi.png"
                alt="Jelajah Sukabumi"
                className="h-10 w-auto object-contain"
              />
            </button>
            <p className="text-xs text-slate-400 mt-1">
              Portal berita, wisata alam, kuliner, dan informasi terkini Kabupaten & Kota Sukabumi.
            </p>
          </div>
          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} Jelajah Sukabumi. Hak Cipta Dilindungi.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center text-xs font-bold text-slate-500">
          Memuat portal Jelajah Sukabumi...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}