'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { Poppins } from 'next/font/google';
import { useParams } from 'next/navigation';
import { supabase, formatViews, formatDateIndo } from '../../../../lib/supabase';
import {
  ArrowLeft,
  Calendar,
  Eye,
  MapPin,
  Share2,
  Loader2,
  Check
} from 'lucide-react';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap'
});

function ArticleDetailContent() {
  const params = useParams();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;

  /** @type {[any, React.Dispatch<React.SetStateAction<any>>]} */
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!slug) return;

    async function fetchArticle() {
      setLoading(true);
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .eq('slug', slug)
        .single();

      if (!error && data) {
        setArticle(data);
        await supabase
          .from('articles')
          .update({ views_count: (data.views_count || 0) + 1 })
          .eq('id', data.id);
      }
      setLoading(false);
    }

    fetchArticle();
  }, [slug]);

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  if (loading) {
    return (
      <div className={`${poppins.className} min-h-screen bg-[#F4F7FB] flex items-center justify-center`}>
        <Loader2 className="w-8 h-8 animate-spin text-[#0B63E5]" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className={`${poppins.className} min-h-screen bg-[#F4F7FB] flex flex-col items-center justify-center p-4 text-center`}>
        <h1 className="text-xl font-extrabold text-slate-900 mb-2">
          Berita Tidak Ditemukan
        </h1>
        <p className="text-sm text-slate-500 mb-5">
          Artikel yang Anda cari mungkin sudah dihapus atau tautannya keliru.
        </p>
        <Link
          href="/"
          className="px-5 py-2.5 rounded-full bg-[#0B63E5] text-white text-sm font-bold"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  return (
    <div className={`${poppins.className} min-h-screen bg-[#F4F7FB] text-slate-900 pb-16`}>
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-bold text-[#0B63E5] hover:underline"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Kembali ke Beranda</span>
          </Link>

          <button
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 rounded-full bg-[#0B63E5] hover:bg-blue-700 text-white text-[11px] sm:text-xs font-bold cursor-pointer shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
            {copied ? 'Tautan Disalin!' : 'Bagikan'}
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-3.5 sm:px-6 pt-5 sm:pt-8">
        <article className="bg-white rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200/80 shadow-sm">
          <div className="aspect-[16/9] max-h-[450px] w-full overflow-hidden bg-slate-200">
            <img
              src={
                article.image_url ||
                'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1200&q=80'
              }
              alt={article.title}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="p-5 sm:p-10">
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 mb-3.5 sm:mb-4">
              <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-[#0B63E5] text-white text-[11px] sm:text-xs font-bold">
                {article.category}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-slate-500">
                <MapPin className="w-3.5 h-3.5 text-[#0B63E5]" />
                {article.location}
              </span>
              <span className="text-slate-300 hidden sm:inline">|</span>
              <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs text-slate-500">
                <Calendar className="w-3.5 h-3.5" />
                {formatDateIndo(article.created_at)}
              </span>
              <span className="text-slate-300 hidden sm:inline">|</span>
              <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs text-slate-500">
                <Eye className="w-3.5 h-3.5" />
                {formatViews((article.views_count || 0) + 1)} dibaca
              </span>
            </div>

            <h1 className="text-xl sm:text-3xl font-extrabold text-[#0F294A] leading-snug mb-4 sm:mb-5">
              {article.title}
            </h1>

            <div className="flex items-center gap-3 pb-5 mb-5 sm:pb-6 sm:mb-6 border-b border-slate-100">
              <div className="w-9 h-9 rounded-full bg-[#0B63E5] text-white font-bold flex items-center justify-center text-sm shrink-0">
                {article.author?.charAt(0) || 'R'}
              </div>
              <div>
                <p className="text-xs sm:text-sm font-bold text-[#0F294A]">
                  {article.author || 'Redaksi Sukabumi'}
                </p>
                <p className="text-[11px] sm:text-xs text-slate-500">
                  Jurnalis Jelajah Sukabumi
                </p>
              </div>
            </div>

            <div className="space-y-4 leading-relaxed text-[14.5px] sm:text-base text-slate-700">
              {article.content?.split('\n\n').map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}

export default function ArticleDetailPage() {
  return (
    <Suspense
      fallback={
        <div className={`${poppins.className} min-h-screen bg-[#F4F7FB] flex items-center justify-center`}>
          <Loader2 className="w-8 h-8 animate-spin text-[#0B63E5]" />
        </div>
      }
    >
      <ArticleDetailContent />
    </Suspense>
  );
}