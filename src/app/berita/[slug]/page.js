'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Poppins } from 'next/font/google';
import { createClient } from '@supabase/supabase-js';
import {
  ArrowLeft,
  Share2,
  Calendar,
  MapPin,
  Clock,
  Tag,
  Compass,
  ChevronRight,
  Check,
  Newspaper,
  BookOpen,
  Flame,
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
  { name: 'Berita Utama' },
  { name: 'Wisata & Alam' },
  { name: 'Kuliner' },
  { name: 'Budaya & Seni' },
  { name: 'Ekonomi & UMKM' },
  { name: 'Pemerintahan' },
  { name: 'Olahraga' },
  { name: 'Teknologi' },
];

// Fungsi cerdas merapikan teks panjang yang menumpuk menjadi paragraf & subjudul
function formatSmartArticleContent(rawText) {
  if (!rawText) return [];

  // 1. Jika sudah ada enter/baris baru dari editor, pisahkan per baris
  let blocks = rawText
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  // 2. Jika ternyata teks menumpuk jadi 1 paragraf raksasa (> 500 karakter)
  if (blocks.length === 1 && blocks[0].length > 500) {
    const text = blocks[0];
    // Pisahkan jika ada pola Subjudul Title Case di tengah kalimat (misal: "...pegunungan. Favorit Para Pegowes Sepeda Gunung (Mountain Bike) Selain...")
    const withSubheadings = text.replace(
      /([.!?])\s+([A-Z][a-zA-Z0-9\s()/-]{12,75}?)\s+(?=[A-Z][a-z])/g,
      '$1\n### $2\n'
    );

    const tempLines = withSubheadings
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    blocks = [];
    tempLines.forEach((line) => {
      if (line.startsWith('### ')) {
        blocks.push(line);
      } else {
        // Pecah paragraf panjang setiap 3 kalimat agar nyaman dibaca di HP & Desktop
        const sentences = line.match(/[^.!?]+[.!?]+(\s|$)/g) || [line];
        for (let i = 0; i < sentences.length; i += 3) {
          const chunk = sentences.slice(i, i + 3).join('').trim();
          if (chunk) blocks.push(chunk);
        }
      }
    });
  }

  return blocks;
}

function ArticleDetailContent() {
  const params = useParams();
  const slug = params?.slug;

  const [article, setArticle] = useState(null);
  const [relatedArticles, setRelatedArticles] = useState([]);
  const [popularArticles, setPopularArticles] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!slug) return;

    async function fetchData() {
      setLoading(true);

      const { data: mainArticle } = await supabase
        .from('articles')
        .select('*')
        .eq('slug', slug)
        .single();

      if (mainArticle) {
        setArticle(mainArticle);

        const { data: related } = await supabase
          .from('articles')
          .select('id, title, slug, image_url, category, created_at, location')
          .eq('status', 'published')
          .neq('id', mainArticle.id)
          .order('created_at', { ascending: false })
          .limit(6);

        if (related) {
          const sameCat = related.filter((a) => a.category === mainArticle.category);
          const others = related.filter((a) => a.category !== mainArticle.category);
          setRelatedArticles([...sameCat, ...others].slice(0, 3));
          setPopularArticles(related.slice(0, 5));
        }
      }

      const { data: catData } = await supabase
        .from('categories')
        .select('*')
        .order('created_at', { ascending: true });

      if (catData && catData.length > 0) {
        setCategories(catData);
      }

      setLoading(false);
    }

    fetchData();
  }, [slug]);

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    if (navigator.share) {
      try {
        await navigator.share({
          title: article?.title || 'Jelajah Sukabumi',
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback copy
      }
    }
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const estimateReadTime = (text) => {
    if (!text) return '2 menit baca';
    const words = text.trim().split(/\s+/).length;
    const minutes = Math.max(1, Math.ceil(words / 200));
    return `${minutes} menit baca`;
  };

  if (loading) {
    return (
      <div className={`${poppins.className} min-h-screen bg-slate-50 flex items-center justify-center`}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-slate-500">Memuat berita...</p>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className={`${poppins.className} min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center`}>
        <h1 className="text-2xl font-bold text-slate-800 mb-2">Berita Tidak Ditemukan</h1>
        <p className="text-slate-500 mb-6">Artikel yang Anda cari mungkin telah dipindahkan atau dihapus.</p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-full font-semibold hover:bg-blue-700 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const formattedBlocks = formatSmartArticleContent(article.content);

  return (
    <div className={`${poppins.className} min-h-screen bg-slate-50 text-slate-800 flex flex-col`}>
      {/* Top Bar Navigasi */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </Link>
            <span className="hidden md:inline-block text-slate-300">|</span>
            <Link href="/" className="hidden md:flex items-center gap-2 font-extrabold text-slate-900 text-base">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              Jelajah <span className="text-blue-600">Sukabumi</span>
            </Link>
          </div>

          <button
            onClick={handleShare}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            <span>{copied ? 'Link Disalin!' : 'Bagikan'}</span>
          </button>
        </div>
      </header>

      {/* Breadcrumb */}
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 pb-2">
        <nav className="flex items-center flex-wrap gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-blue-600 transition">
            Beranda
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <Link
            href={`/?kategori=${encodeURIComponent(article.category || 'Semua')}`}
            className="font-semibold text-blue-600 hover:underline"
          >
            {article.category || 'Berita'}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-400 truncate max-w-[220px] sm:max-w-md">{article.title}</span>
        </nav>
      </div>

      {/* Konten Utama 2 Kolom */}
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-4 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* KOLOM KIRI (8 Kolom): Isi Berita */}
          <article className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-6 sm:p-8 lg:p-10 pb-0">
              <div className="flex flex-wrap items-center gap-2.5 mb-4">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-100">
                  {article.category || 'Berita Sukabumi'}
                </span>
                {article.location && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                    <MapPin className="w-3.5 h-3.5 text-blue-600" />
                    {article.location}
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 leading-tight mb-5">
                {article.title}
              </h1>

              {/* Meta Penulis & Waktu */}
              <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-slate-100 text-xs sm:text-sm text-slate-500">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                    {(article.author || 'R')[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800 leading-none">
                      {article.author || 'Redaksi Sukabumi'}
                    </p>
                    <span className="text-[11px] text-slate-400">Jurnalis Jelajah Sukabumi</span>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    {formatDate(article.created_at)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                    {estimateReadTime(article.content)}
                  </span>
                </div>
              </div>
            </div>

            {/* Foto Utama Artikel */}
            {article.image_url && (
              <div className="px-6 sm:px-8 lg:px-10 pt-6">
                <div className="relative rounded-2xl overflow-hidden bg-slate-100 aspect-video shadow-xs">
                  <img
                    src={article.image_url}
                    alt={article.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                {article.location && (
                  <p className="text-xs text-slate-400 mt-2 italic">
                    Dokumentasi lapangan: {article.location} — Jelajah Sukabumi
                  </p>
                )}
              </div>
            )}

            {/* Isi Paragraf Berita yang Sudah Dirapikan */}
            <div className="p-6 sm:p-8 lg:p-10 space-y-5 text-slate-700 text-[15px] sm:text-[17px] leading-[1.85]">
              {formattedBlocks.map((block, idx) => {
                if (block.startsWith('### ')) {
                  return (
                    <h2
                      key={idx}
                      className="text-lg sm:text-xl font-extrabold text-slate-900 pt-3 pb-1 border-l-4 border-blue-600 pl-3.5"
                    >
                      {block.replace('### ', '')}
                    </h2>
                  );
                }

                return (
                  <p
                    key={idx}
                    className={
                      idx === 0
                        ? 'first-letter:text-4xl first-letter:font-extrabold first-letter:text-blue-600 first-letter:mr-2 first-letter:float-left first-letter:leading-none'
                        : ''
                    }
                  >
                    {block}
                  </p>
                );
              })}

              {/* Bagian Bawah Artikel: Topik / Tag & Share */}
              <div className="pt-8 mt-8 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 mr-1">
                    <Tag className="w-3.5 h-3.5 text-blue-600" />
                    Topik:
                  </span>
                  <Link
                    href={`/?kategori=${encodeURIComponent(article.category || 'Semua')}`}
                    className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-xs font-medium text-slate-600 transition"
                  >
                    #{article.category || 'Sukabumi'}
                  </Link>
                  {article.location && (
                    <span className="px-3 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-600">
                      #{article.location.split(',')[0].trim()}
                    </span>
                  )}
                  <span className="px-3 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-600">
                    #JelajahSukabumi
                  </span>
                </div>

                <button
                  onClick={handleShare}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-200 hover:border-blue-600 hover:text-blue-600 text-xs font-semibold text-slate-600 transition cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  {copied ? 'Tautan Tersalin' : 'Bagikan Berita Ini'}
                </button>
              </div>
            </div>
          </article>

          {/* KOLOM KANAN (4 Kolom): Sidebar Rubrik & Berita Terpopuler */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-22">
            {/* Widget 1: Jelajah Rubrik */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Compass className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Jelajah Rubrik</h2>
                  <p className="text-[11px] text-slate-400">Pilih kategori berita Sukabumi</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const isCurrent = cat.name === article.category;
                  return (
                    <Link
                      key={cat.name}
                      href={`/?kategori=${encodeURIComponent(cat.name)}`}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                        isCurrent
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200/70'
                      }`}
                    >
                      {cat.name}
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Widget 2: Bacaan Populer */}
            {popularArticles.length > 0 && (
              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6">
                <div className="flex items-center gap-2.5 mb-5">
                  <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <Flame className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Bacaan Populer</h2>
                    <p className="text-[11px] text-slate-400">Kabar hangat pilihan pembaca</p>
                  </div>
                </div>

                <div className="space-y-4">
                  {popularArticles.map((item, index) => (
                    <Link
                      key={item.id}
                      href={`/berita/${item.slug}`}
                      className="group flex items-start gap-3.5 pb-4 border-b border-slate-100 last:border-none last:pb-0"
                    >
                      <span className="text-lg font-extrabold text-blue-600/30 group-hover:text-blue-600 transition w-5 shrink-0">
                        0{index + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                          {item.category}
                        </span>
                        <h3 className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-blue-600 transition line-clamp-2 leading-snug mt-0.5">
                          {item.title}
                        </h3>
                        <span className="text-[11px] text-slate-400 mt-1 block">
                          {formatDate(item.created_at)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Widget 3: Banner Ajakan Jelajah */}
            <div className="rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 p-6 text-white shadow-md">
              <span className="inline-block px-3 py-1 rounded-full bg-amber-400 text-slate-900 text-[11px] font-extrabold mb-3">
                EXPLORE SUKABUMI
              </span>
              <h3 className="text-lg font-extrabold leading-snug mb-2">
                Temukan Pesona Alam & Kuliner Sukabumi
              </h3>
              <p className="text-xs text-blue-100 leading-relaxed mb-4">
                Dari Geopark Ciletuh hingga jalur hutan pegunungan, ikuti liputan lengkap destinasi terbaik setiap hari.
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-blue-700 text-xs font-bold hover:bg-amber-300 hover:text-slate-900 transition"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Lihat Semua Berita
              </Link>
            </div>
          </aside>
        </div>

        {/* Section Bawah: Berita Terkait */}
        {relatedArticles.length > 0 && (
          <section className="mt-12 pt-8 border-t border-slate-200/80">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2.5">
                <span className="w-1.5 h-6 rounded-full bg-blue-600" />
                <h2 className="text-xl font-extrabold text-slate-900">Berita Terkait Lainnya</h2>
              </div>
              <Link
                href="/"
                className="text-xs sm:text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                Semua Berita <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedArticles.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/berita/${rel.slug}`}
                  className="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
                >
                  <div className="aspect-video bg-slate-100 overflow-hidden relative">
                    {rel.image_url ? (
                      <img
                        src={rel.image_url}
                        alt={rel.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <Newspaper className="w-8 h-8" />
                      </div>
                    )}
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-blue-600/90 text-white text-[11px] font-bold">
                      {rel.category}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <h3 className="font-bold text-slate-900 group-hover:text-blue-600 transition line-clamp-2 text-base leading-snug mb-3">
                      {rel.title}
                    </h3>
                    <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-100">
                      <span>{rel.location || 'Sukabumi'}</span>
                      <span>{formatDate(rel.created_at)}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Footer Portal */}
      <footer className="mt-14 bg-slate-900 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <Link href="/" className="text-lg font-extrabold text-white flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              Jelajah <span className="text-blue-400">Sukabumi</span>
            </Link>
            <p className="text-xs text-slate-400 mt-1">
              Portal berita, wisata alam, kuliner, dan informasi terkini Kabupaten & Kota Sukabumi.
            </p>
          </div>
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} Jelajah Sukabumi. Hak Cipta Dilindungi.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default function ArticleDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Memuat halaman berita...
        </div>
      }
    >
      <ArticleDetailContent />
    </Suspense>
  );
}