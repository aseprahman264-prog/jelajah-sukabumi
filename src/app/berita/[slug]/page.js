'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Poppins } from 'next/font/google';
import { supabase, formatViews, formatDateIndo } from '../../../../lib/supabase';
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
  Eye,
  MessageSquare,
  Send,
  User
} from 'lucide-react';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap'
});

function formatSmartArticleContent(rawText) {
  if (!rawText) return [];

  let blocks = rawText
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (blocks.length === 1 && blocks[0].length > 450) {
    const text = blocks[0];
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

  /** @type {[any, React.Dispatch<React.SetStateAction<any>>]} */
  const [article, setArticle] = useState(null);
  /** @type {[any[], React.Dispatch<React.SetStateAction<any[]>>]} */
  const [relatedArticles, setRelatedArticles] = useState([]);
  /** @type {[any[], React.Dispatch<React.SetStateAction<any[]>>]} */
  const [popularArticles, setPopularArticles] = useState([]);
  /** @type {[any[], React.Dispatch<React.SetStateAction<any[]>>]} */
  const [categories, setCategories] = useState([]);

  // State Komentar
  /** @type {[any[], React.Dispatch<React.SetStateAction<any[]>>]} */
  const [comments, setComments] = useState([]);
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [commentSuccess, setCommentSuccess] = useState(false);

  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const viewIncrementedRef = useRef(false);

  useEffect(() => {
    if (!slug) return;

    async function fetchData() {
      setLoading(true);

      // 1. Tambah views_count secara real-time di database (1x per kunjungan)
      if (!viewIncrementedRef.current) {
        viewIncrementedRef.current = true;
        await supabase.rpc('increment_article_views', { article_slug: slug });
      }

      // 2. Ambil artikel terbaru setelah views bertambah
      const { data: mainArticle } = await supabase
        .from('articles')
        .select('*')
        .eq('slug', slug)
        .single();

      if (mainArticle) {
        setArticle(mainArticle);

        // 3. Ambil komentar untuk artikel ini
        const { data: commentsData } = await supabase
          .from('comments')
          .select('*')
          .eq('article_id', mainArticle.id)
          .order('created_at', { ascending: false });

        if (commentsData) {
          setComments(commentsData);
        }

        // 4. Ambil artikel terkait & populer berdasarkan views_count terbanyak
        const { data: related } = await supabase
          .from('articles')
          .select('id, title, slug, image_url, category, created_at, location, views_count')
          .eq('status', 'Published')
          .neq('id', mainArticle.id)
          .order('views_count', { ascending: false })
          .limit(8);

        if (related) {
          const sameCat = related.filter((a) => a.category === mainArticle.category);
          const others = related.filter((a) => a.category !== mainArticle.category);
          setRelatedArticles([...sameCat, ...others].slice(0, 3));
          setPopularArticles(related.slice(0, 5));
        }
      }

      // 5. Ambil 100% kategori murni dari database
      const { data: catData } = await supabase
        .from('categories')
        .select('*')
        .order('created_at', { ascending: true });

      if (catData) {
        setCategories(catData);
      }

      setLoading(false);
    }

    fetchData();
  }, [slug]);

  /** @param {React.FormEvent} e */
  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!article || !commentAuthor.trim() || !commentText.trim()) return;

    setSubmittingComment(true);
    const { data, error } = await supabase
      .from('comments')
      .insert([
        {
          article_id: article.id,
          author_name: commentAuthor.trim(),
          content: commentText.trim()
        }
      ])
      .select()
      .single();

    if (!error && data) {
      setComments((prev) => [data, ...prev]);
      setCommentAuthor('');
      setCommentText('');
      setCommentSuccess(true);
      setTimeout(() => setCommentSuccess(false), 3000);
    }
    setSubmittingComment(false);
  };

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    if (navigator.share) {
      try {
        await navigator.share({
          title: article?.title || 'Jelajah Sukabumi',
          url: shareUrl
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

  const estimateReadTime = (text) => {
    if (!text) return '2 menit baca';
    const words = text.trim().split(/\s+/).length;
    const minutes = Math.max(1, Math.ceil(words / 200));
    return `${minutes} menit baca`;
  };

  if (loading) {
    return (
      <div className={`${poppins.className} min-h-screen bg-[#F4F7FB] flex items-center justify-center`}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-[#0B63E5] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-bold text-slate-500">Memuat liputan...</p>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className={`${poppins.className} min-h-screen bg-[#F4F7FB] flex flex-col items-center justify-center p-6 text-center`}>
        <h1 className="text-2xl font-extrabold text-[#0F294A] mb-2">Berita Tidak Ditemukan</h1>
        <p className="text-xs text-slate-500 mb-6">Artikel yang Anda cari mungkin telah dipindahkan atau dihapus.</p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B63E5] text-white rounded-full text-xs font-bold hover:bg-blue-700 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const formattedBlocks = formatSmartArticleContent(article.content);

  return (
<div className={`${poppins.className} min-h-screen bg-[#F4F7FB] text-slate-800 flex flex-col`}>
      {/* Header Navigasi */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0B63E5] hover:text-blue-700 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </Link>
            <span className="hidden md:inline-block text-slate-300">|</span>
            <Link href="/" className="hidden md:flex items-center select-none">
              <img
                src="/jelajah-sukabumi.png"
                alt="Jelajah Sukabumi"
                className="h-10 w-auto object-contain"
              />
            </Link>
          </div>

          <button
            onClick={handleShare}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0B63E5] hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            <span>{copied ? 'Link Disalin!' : 'Bagikan'}</span>
          </button>
        </div>
      </header>

      {/* Breadcrumb */}
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 pb-2">
        <nav className="flex items-center flex-wrap gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-[#0B63E5] font-medium transition">
            Beranda
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <Link
            href={`/?kategori=${encodeURIComponent(article.category || '')}`}
            className="font-bold text-[#0B63E5] hover:underline"
          >
            {article.category}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-400 truncate max-w-[200px] sm:max-w-md">{article.title}</span>
        </nav>
      </div>

      {/* Konten Utama 2 Kolom */}
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-4 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* KOLOM KIRI (8 Kolom): Artikel & Kolom Komentar */}
          <div className="lg:col-span-8 space-y-8">
            <article className="bg-white rounded-[28px] border border-slate-200/80 shadow-sm overflow-hidden">
              {/* Header Artikel */}
              <div className="p-6 sm:p-9 lg:p-10 pb-0">
                <div className="flex flex-wrap items-center gap-2.5 mb-4">
                  <span className="px-3.5 py-1 rounded-full text-xs font-extrabold bg-[#0B63E5] text-white shadow-xs">
                    {article.category}
                  </span>
                  {article.location && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1 rounded-full">
                      <MapPin className="w-3.5 h-3.5 text-[#0B63E5]" />
                      {article.location}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200/70 px-3 py-1 rounded-full">
                    <Eye className="w-3.5 h-3.5 text-amber-600" />
                    {formatViews(article.views_count)} kali dibaca
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl lg:text-[36px] font-black text-[#0F294A] leading-[1.25] mb-6">
                  {article.title}
                </h1>

                {/* Info Penulis & Tanggal */}
                <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-slate-100 text-xs text-slate-500">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[#0B63E5] text-white flex items-center justify-center font-black text-sm shadow-xs">
                      {(article.author || 'R')[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="font-extrabold text-[#0F294A] text-xs sm:text-sm">
                        {article.author || 'Redaksi Sukabumi'}
                      </p>
                      <span className="text-[11px] text-slate-400">Jurnalis Jelajah Sukabumi</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#0B63E5]" />
                      {formatDateIndo(article.created_at)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-500" />
                      {estimateReadTime(article.content)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Foto Utama */}
              {article.image_url && (
                <div className="px-6 sm:px-9 lg:px-10 pt-6">
                  <div className="relative rounded-2xl overflow-hidden bg-slate-100 aspect-video shadow-sm border border-slate-200/60">
                    <img
                      src={article.image_url}
                      alt={article.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {article.location && (
                    <p className="text-[11px] text-slate-400 mt-2.5 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0B63E5]" />
                      Dokumentasi: {article.location} — Portal Jelajah Sukabumi
                    </p>
                  )}
                </div>
              )}

              {/* Isi Paragraf Berita — RATA KIRI KANAN (text-justify) */}
              <div className="p-6 sm:p-9 lg:p-10 space-y-5 text-slate-700 text-[15px] sm:text-[16.5px] leading-[1.9] text-justify">
                {formattedBlocks.map((block, idx) => {
                  if (block.startsWith('### ')) {
                    return (
                      <h2
                        key={idx}
                        className="text-lg sm:text-xl font-extrabold text-[#0F294A] text-left pt-3 pb-1 border-l-4 border-[#0B63E5] pl-3.5"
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
                          ? 'first-letter:text-4xl first-letter:font-black first-letter:text-[#0B63E5] first-letter:mr-2 first-letter:float-left first-letter:leading-none'
                          : ''
                      }
                    >
                      {block}
                    </p>
                  );
                })}

                {/* Footer Artikel: Topik & Share */}
                <div className="pt-8 mt-8 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left">
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-500 mr-1">
                      <Tag className="w-3.5 h-3.5 text-[#0B63E5]" />
                      Topik:
                    </span>
                    <Link
                      href={`/?kategori=${encodeURIComponent(article.category || '')}`}
                      className="px-3 py-1 rounded-xl bg-blue-50 hover:bg-[#0B63E5] text-[#0B63E5] hover:text-white text-xs font-bold transition"
                    >
                      #{article.category}
                    </Link>
                    {article.location && (
                      <span className="px-3 py-1 rounded-xl bg-slate-100 text-xs font-semibold text-slate-600">
                        #{article.location.split(',')[0].trim()}
                      </span>
                    )}
                  </div>

                  <button
                    onClick={handleShare}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-200 hover:border-[#0B63E5] hover:text-[#0B63E5] text-xs font-bold text-slate-600 transition cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    {copied ? 'Tautan Tersalin!' : 'Bagikan Artikel'}
                  </button>
                </div>
              </div>
            </article>

            {/* KOLOM KOMENTAR PEMBACA */}
            <section className="bg-white rounded-[28px] border border-slate-200/80 shadow-sm p-6 sm:p-9">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#0B63E5] flex items-center justify-center">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-[#0F294A]">
                      Komentar Pembaca ({comments.length})
                    </h2>
                    <p className="text-xs text-slate-400">
                      Bagikan tanggapan atau pengalaman Anda mengenai berita ini
                    </p>
                  </div>
                </div>
              </div>

              {commentSuccess && (
                <div className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  Terima kasih! Komentar Anda telah dipublikasikan.
                </div>
              )}

              {/* Form Tulis Komentar */}
              <form onSubmit={handlePostComment} className="space-y-4 mb-8 bg-[#F4F7FB] p-5 rounded-2xl border border-slate-200/70">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    Nama Anda *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={commentAuthor}
                      onChange={(e) => setCommentAuthor(e.target.value)}
                      placeholder="Masukkan nama Anda..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium outline-none focus:border-[#0B63E5]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    Tulis Komentar *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Tulis pendapat atau pertanyaan Anda seputar artikel ini..."
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm outline-none focus:border-[#0B63E5]"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingComment}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B63E5] hover:bg-blue-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {submittingComment ? 'Mengirim...' : 'Kirim Komentar'}
                  </button>
                </div>
              </form>

              {/* Daftar Komentar */}
              {comments.length === 0 ? (
                <div className="text-center py-8 border border-dashed border-slate-200 rounded-2xl">
                  <p className="text-xs font-semibold text-slate-400">
                    Belum ada komentar. Jadilah yang pertama mengomentari berita ini!
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {comments.map((c) => (
                    <div
                      key={c.id}
                      className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 flex items-start gap-3.5"
                    >
                      <div className="w-9 h-9 rounded-full bg-[#0F294A] text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                        {c.author_name?.charAt(0).toUpperCase() || 'P'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                          <span className="text-xs sm:text-sm font-extrabold text-[#0F294A]">
                            {c.author_name}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {formatDateIndo(c.created_at)}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {c.content}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* KOLOM KANAN (4 Kolom): Sidebar Kategori & Berita Terpopuler */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-22">
            {/* Widget Kategori dari Database */}
            <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-sm p-6">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0B63E5] flex items-center justify-center">
                  <Compass className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[#0F294A]">Kategori Berita</h2>
                  <p className="text-[11px] text-slate-400">Eksplorasi topik pilihan Sukabumi</p>
                </div>
              </div>

              {categories.length === 0 ? (
                <p className="text-xs text-slate-400">Belum ada kategori tersedia.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const isCurrent = cat.name === article.category;
                    return (
                      <Link
                        key={cat.id}
                        href={`/?kategori=${encodeURIComponent(cat.name)}`}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                          isCurrent
                            ? 'bg-[#0B63E5] text-white shadow-xs'
                            : 'bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-[#0B63E5] border border-slate-200/70'
                        }`}
                      >
                        {cat.name}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Widget Berita Terpopuler (Berdasarkan Real-Time Views) */}
            {popularArticles.length > 0 && (
              <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-sm p-6">
                <div className="flex items-center gap-2.5 mb-5">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <Flame className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-[#0F294A]">Paling Banyak Dibaca</h2>
                    <p className="text-[11px] text-slate-400">Statistik pembaca real-time</p>
                  </div>
                </div>

                <div className="space-y-4">
                  {popularArticles.map((item, index) => (
                    <Link
                      key={item.id}
                      href={`/berita/${item.slug}`}
                      className="group flex items-start gap-3.5 pb-4 border-b border-slate-100 last:border-none last:pb-0"
                    >
                      <span className="text-lg font-black text-[#0B63E5]/30 group-hover:text-[#0B63E5] transition w-6 shrink-0">
                        0{index + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0B63E5]">
                          {item.category}
                        </span>
                        <h3 className="text-xs sm:text-sm font-bold text-[#0F294A] group-hover:text-[#0B63E5] transition line-clamp-2 leading-snug mt-0.5">
                          {item.title}
                        </h3>
                        <span className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                          <Eye className="w-3 h-3" /> {formatViews(item.views_count)} dibaca
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Banner Ajakan Jelajah */}
            <div className="rounded-[28px] bg-gradient-to-br from-[#0B4F9F] via-[#0B63E5] to-indigo-700 p-6 text-white shadow-md">
              <span className="inline-block px-3 py-1 rounded-full bg-[#FACC15] text-[#0F294A] text-[11px] font-black mb-3">
                EXPLORE SUKABUMI
              </span>
              <h3 className="text-lg font-extrabold leading-snug mb-2">
                Jelajahi Keindahan & Kabar Terkini Sukabumi
              </h3>
              <p className="text-xs text-blue-100 leading-relaxed mb-4">
                Ikuti perkembangan wisata alam, kuliner lokal, dan informasi publik terpercaya setiap hari.
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#0B63E5] text-xs font-extrabold hover:bg-[#FACC15] hover:text-[#0F294A] transition"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Ke Beranda Utama
              </Link>
            </div>
          </aside>
        </div>

        {/* Section Berita Terkait */}
        {relatedArticles.length > 0 && (
          <section className="mt-14 pt-8 border-t border-slate-200/80">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2.5">
                <span className="w-1.5 h-6 rounded-full bg-[#0B63E5]" />
                <h2 className="text-xl font-black text-[#0F294A]">Berita Terkait Lainnya</h2>
              </div>
              <Link
                href="/"
                className="text-xs sm:text-sm font-bold text-[#0B63E5] hover:text-blue-700 flex items-center gap-1"
              >
                Lihat Semua <ChevronRight className="w-4 h-4" />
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
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#0B63E5] text-white text-[11px] font-bold">
                      {rel.category}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <h3 className="font-bold text-[#0F294A] group-hover:text-[#0B63E5] transition line-clamp-2 text-base leading-snug mb-3">
                      {rel.title}
                    </h3>
                    <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-100">
                      <span>{formatViews(rel.views_count)} dibaca</span>
                      <span>{formatDateIndo(rel.created_at)}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

     {/* Footer Portal */}
      <footer className="mt-14 bg-[#0F294A] text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="inline-flex items-center bg-white/95 px-3.5 py-2 rounded-2xl shadow-xs mb-2"
            >
              <img
                src="/jelajah-sukabumi.png"
                alt="Jelajah Sukabumi"
                className="h-10 w-auto object-contain"
              />
            </Link>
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

export default function ArticleDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center text-xs font-bold text-slate-500">
          Memuat halaman berita...
        </div>
      }
    >
      <ArticleDetailContent />
    </Suspense>
  );
}