/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Poppins } from 'next/font/google';
import { supabase, formatViews, formatDateIndo } from '../../../../lib/supabase';
import {
  ArrowLeft,
  ArrowUp,
  Calendar,
  Eye,
  MapPin,
  Share2,
  Check,
  Flame,
  Newspaper,
  Clock,
  Tag,
  MessageSquare,
  Send,
  User,
  Loader2,
  Images,
  X,
  ZoomIn,
  Mail,
  Globe
} from 'lucide-react';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap'
});

function ArticleDetailContent() {
  const params = useParams();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;

  const [article, setArticle] = useState(null);
  const [relatedArticles, setRelatedArticles] = useState([]);
  const [popularArticles, setPopularArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  // Lightbox perbesar gambar
  const [lightboxImage, setLightboxImage] = useState(null);

  // Form komentar pembaca
  const [commentName, setCommentName] = useState('');
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [commentNotice, setCommentNotice] = useState('');

  const viewIncrementedRef = useRef(false);

  useEffect(() => {
    if (!slug) return;
    viewIncrementedRef.current = false;

    async function loadArticleAndMeta() {
      setLoading(true);

      const { data: currentArticle, error } = await supabase
        .from('articles')
        .select('*')
        .eq('slug', slug)
        .single();

      if (error || !currentArticle) {
        setArticle(null);
        setLoading(false);
        return;
      }

      setArticle(currentArticle);

      if (!viewIncrementedRef.current) {
        viewIncrementedRef.current = true;
        const [{ data: newViews, error: rpcError }] = await Promise.all([
          supabase.rpc('increment_article_views', { article_slug: slug }),
          supabase.rpc('track_and_get_visit_stats', { increment_by: 1 })
        ]);

        if (!rpcError && typeof newViews === 'number') {
          setArticle((prev) => (prev ? { ...prev, views_count: newViews } : prev));
        } else {
          const fallbackViews = (currentArticle.views_count || 0) + 1;
          await supabase
            .from('articles')
            .update({ views_count: fallbackViews })
            .eq('id', currentArticle.id);
          setArticle((prev) =>
            prev ? { ...prev, views_count: fallbackViews } : prev
          );
        }
      }

      const [relatedRes, popularRes, categoriesRes, commentsRes] =
        await Promise.all([
          supabase
            .from('articles')
            .select('id, title, slug, category, image_url, created_at, views_count')
            .eq('status', 'Published')
            .neq('id', currentArticle.id)
            .order('created_at', { ascending: false })
            .limit(4),
          supabase
            .from('articles')
            .select('id, title, slug, image_url, views_count')
            .eq('status', 'Published')
            .order('views_count', { ascending: false })
            .limit(4),
          supabase
            .from('categories')
            .select('*')
            .order('created_at', { ascending: true }),
          supabase
            .from('comments')
            .select('*')
            .eq('article_id', currentArticle.id)
            .order('created_at', { ascending: false })
        ]);

      if (relatedRes.data) setRelatedArticles(relatedRes.data);
      if (popularRes.data) setPopularArticles(popularRes.data);
      if (categoriesRes.data) setCategories(categoriesRes.data);
      if (commentsRes.data) setComments(commentsRes.data);

      setLoading(false);
    }

    loadArticleAndMeta();
  }, [slug]);

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentName.trim() || !commentText.trim() || !article) return;

    setSubmittingComment(true);
    setCommentNotice('');

    const { data, error } = await supabase
      .from('comments')
      .insert([
        {
          article_id: article.id,
          author_name: commentName.trim(),
          content: commentText.trim()
        }
      ])
      .select()
      .single();

    if (error) {
      setCommentNotice('Gagal mengirim komentar. Coba sesaat lagi.');
    } else if (data) {
      setComments((prev) => [data, ...prev]);
      setCommentName('');
      setCommentText('');
      setCommentNotice('Terima kasih! Komentar Anda telah dipublikasikan.');
      setTimeout(() => setCommentNotice(''), 3500);
    }

    setSubmittingComment(false);
  };

  if (loading) {
    return (
      <div
        className={`${poppins.className} min-h-screen bg-[#F4F7FB] flex flex-col items-center justify-center text-slate-600`}
      >
        <Loader2 className="w-9 h-9 animate-spin text-[#0B63E5] mb-3" />
        <p className="text-sm font-bold">Memuat berita lengkap...</p>
      </div>
    );
  }

  if (!article) {
    return (
      <div
        className={`${poppins.className} min-h-screen bg-[#F4F7FB] flex flex-col items-center justify-center p-6 text-center`}
      >
        <Newspaper className="w-14 h-14 text-slate-400 mb-3" />
        <h1 className="text-xl font-extrabold text-slate-900 mb-1">
          Berita Tidak Ditemukan
        </h1>
        <p className="text-sm text-slate-500 mb-5">
          Artikel yang Anda cari mungkin telah dipindahkan atau belum dipublikasikan.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0B63E5] text-white text-sm font-bold shadow"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const galleryList = Array.isArray(article.gallery_images)
    ? article.gallery_images.filter((url) => url && url.trim() !== '')
    : [];

  const rawContent = article.content || '';
  const isHtmlContent = /<[a-z][\s\S]*>/i.test(rawContent);

  const plainTextForCount = rawContent.replace(/<[^>]*>/g, ' ');
  const estimatedReadMinutes = Math.max(
    1,
    Math.ceil(plainTextForCount.trim().split(/\s+/).length / 200)
  );

  return (
    <div
      className={`${poppins.className} min-h-screen bg-[#F4F7FB] text-slate-800 flex flex-col`}
    >
      {/* Modal Lightbox Perbesar Gambar */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-4 cursor-zoom-out"
        >
          <button
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImage}
            alt="Tampilan Penuh"
            className="max-w-full max-h-[88vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}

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
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#0B63E5] text-xs font-bold transition cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-600">Tautan Disalin</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span>Bagikan Berita</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* KOLOM UTAMA ARTIKEL (8 Kolom) */}
          <div className="lg:col-span-8 space-y-6">
            <article className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-5 sm:p-8 lg:p-10">
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  <span className="px-3.5 py-1 rounded-full bg-[#0B63E5] text-white text-xs font-bold shadow-xs">
                    {article.category}
                  </span>
                  {article.location && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 text-xs font-semibold">
                      <MapPin className="w-3.5 h-3.5 text-amber-600" />
                      {article.location}
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl lg:text-[36px] font-black text-[#0F294A] leading-[1.2] tracking-tight mb-5">
                  {article.title}
                </h1>

                {/* Meta Info dengan Avatar Logo */}
                <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 px-4 rounded-2xl bg-[#F4F7FB] border border-slate-200/60 text-xs text-slate-600 mb-6">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-white border border-slate-200 p-1 flex items-center justify-center shadow-xs shrink-0">
                      <img
                        src="/icon.png"
                        alt="Redaksi Sukabumi"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">
                        {article.published_by || 'Redaksi Sukabumi'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Jurnalis Jelajah Sukabumi
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-[11.5px] font-semibold text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#0B63E5]" />
                      {formatDateIndo(article.created_at)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#0B63E5]" />
                      {estimatedReadMinutes} mnt baca
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#0B63E5] font-bold">
                      <Eye className="w-3.5 h-3.5" />
                      {formatViews(article.views_count)} dibaca
                    </span>
                  </div>
                </div>

                {/* Gambar Sampul Utama */}
                <div
                  onClick={() => setLightboxImage(article.image_url)}
                  className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-slate-100 mb-7 shadow-sm group cursor-zoom-in"
                >
                  <img
                    src={article.image_url}
                    alt={article.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  <span className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-slate-950/65 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <ZoomIn className="w-3.5 h-3.5" />
                    Perbesar Foto
                  </span>
                </div>

                {/* Ringkasan / Excerpt */}
                {article.excerpt && (
                  <p className="text-base sm:text-[17px] font-semibold text-[#0F294A] leading-relaxed text-justify bg-blue-50/70 border-l-4 border-[#0B63E5] p-4 rounded-r-xl mb-6">
                    {article.excerpt}
                  </p>
                )}

                {/* Isi Berita (Mendukung Rich Text Bold/Italic/List + Sisipan [FOTO_1]) */}
                {(() => {
                  const usedGalleryIndexes = new Set();

                  const renderPhotoFigure = (photoIdx, caption, key) => {
                    const imgUrl = galleryList[photoIdx];
                    if (!imgUrl) return null;
                    usedGalleryIndexes.add(photoIdx);
                    return (
                      <figure
                        key={key}
                        onClick={() => setLightboxImage(imgUrl)}
                        className="my-7 rounded-2xl overflow-hidden border border-slate-200/80 bg-slate-50 shadow-xs group cursor-zoom-in"
                      >
                        <div className="relative aspect-[16/9] overflow-hidden">
                          <img
                            src={imgUrl}
                            alt={caption || `Dokumentasi ${photoIdx + 1}`}
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                          />
                          <span className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-slate-950/65 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <ZoomIn className="w-3.5 h-3.5" />
                            Perbesar Foto
                          </span>
                        </div>
                        {caption && (
                          <figcaption className="px-4 py-2.5 text-xs text-slate-600 font-medium bg-slate-50 border-t border-slate-100 text-center">
                            {caption}
                          </figcaption>
                        )}
                      </figure>
                    );
                  };

                  let renderedContent;

                  if (isHtmlContent) {
                    const segments = rawContent.split(/(\[FOTO_\d+(?::\s*[^\]]+)?\])/gi);
                    renderedContent = (
                      <div className="space-y-4">
                        {segments.map((seg, idx) => {
                          const match = seg.trim().match(/^\[FOTO_(\d+)(?::\s*(.+))?\]$/i);
                          if (match) {
                            const photoIdx = parseInt(match[1], 10) - 1;
                            const caption = match[2] || '';
                            return renderPhotoFigure(photoIdx, caption, `photo-${idx}`);
                          }
                          const cleanedHtml = seg
                            .replace(/<p>\s*<\/p>/gi, '')
                            .trim();
                          if (!cleanedHtml) return null;
                          return (
                            <div
                              key={`html-${idx}`}
                              dangerouslySetInnerHTML={{ __html: cleanedHtml }}
                              className="text-[15px] sm:text-base text-slate-700 leading-[1.85] text-justify space-y-4 [&_p]:mb-4 [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:text-[#0F294A] [&_h2]:mt-6 [&_h2]:mb-2 [&_h3]:text-lg [&_h3]:font-extrabold [&_h3]:text-[#0F294A] [&_h3]:mt-5 [&_h3]:mb-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-1.5 [&_blockquote]:border-l-4 [&_blockquote]:border-[#0B63E5] [&_blockquote]:bg-slate-50 [&_blockquote]:py-2.5 [&_blockquote]:px-4 [&_blockquote]:rounded-r-xl [&_blockquote]:italic [&_blockquote]:text-slate-600 [&_strong]:font-extrabold [&_strong]:text-slate-900 [&_b]:font-extrabold [&_b]:text-slate-900"
                            />
                          );
                        })}
                      </div>
                    );
                  } else {
                    const paragraphs = rawContent
                      .split('\n')
                      .filter((p) => p.trim() !== '');

                    renderedContent = (
                      <div className="space-y-4">
                        {paragraphs.map((paragraph, index) => {
                          const trimmed = paragraph.trim();
                          const photoMatch = trimmed.match(
                            /^\[FOTO_(\d+)(?::\s*(.+))?\]$/i
                          );
                          if (photoMatch) {
                            const photoIdx = parseInt(photoMatch[1], 10) - 1;
                            const caption = photoMatch[2] || '';
                            return renderPhotoFigure(photoIdx, caption, `p-photo-${index}`);
                          }
                          return (
                            <p
                              key={index}
                              className="text-[15px] sm:text-base text-slate-700 leading-[1.85] text-justify"
                            >
                              {paragraph}
                            </p>
                          );
                        })}
                      </div>
                    );
                  }

                  const remainingGallery = galleryList
                    .map((url, idx) => ({ url, idx }))
                    .filter((item) => !usedGalleryIndexes.has(item.idx));

                  return (
                    <>
                      {renderedContent}

                      {remainingGallery.length > 0 && (
                        <div className="mt-8 pt-6 border-t border-slate-100">
                          <div className="flex items-center gap-2 mb-3.5">
                            <Images className="w-4 h-4 text-[#0B63E5]" />
                            <h3 className="text-sm sm:text-base font-extrabold text-[#0F294A]">
                              Galeri Dokumentasi ({remainingGallery.length} Foto)
                            </h3>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {remainingGallery.map(({ url, idx }) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setLightboxImage(url)}
                                className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/70 group cursor-zoom-in"
                              >
                                <img
                                  src={url}
                                  alt={`Dokumentasi ${idx + 1}`}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                <div className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/25 transition-colors flex items-center justify-center">
                                  <ZoomIn className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}

                {/* Footer Artikel: Topik Hashtag, Dipublikasikan oleh, Narasumber & Tombol Bagikan */}
                <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4 text-[#0B63E5]" />
                      <span className="text-slate-500">Topik:</span>
                      <Link
                        href={`/?kategori=${encodeURIComponent(article.category)}`}
                        className="px-3 py-1 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-[#0B63E5] font-bold text-slate-700 transition"
                      >
                        #{article.category}
                      </Link>
                    </div>

                    <span className="hidden sm:inline text-slate-300">•</span>

                    <div>
                      <span className="text-slate-500">Dipublikasikan oleh : </span>
                      <span className="font-bold text-[#0F294A]">
                        {article.published_by || 'Redaksi Jelajah Sukabumi'}
                      </span>
                    </div>

                    {article.source_person && (
                      <>
                        <span className="hidden sm:inline text-slate-300">•</span>
                        <div>
                          <span className="text-slate-500">Narasumber : </span>
                          <span className="font-bold text-[#0F294A]">
                            {article.source_person}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <button
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0B63E5] hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition cursor-pointer shrink-0"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    {copied ? 'Link Berhasil Disalin!' : 'Bagikan Artikel Ini'}
                  </button>
                </div>
              </div>
            </article>

            {/* SECTION KOMENTAR PEMBACA */}
            <section className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 sm:p-8">
              <div className="flex items-center gap-2.5 mb-5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0B63E5] flex items-center justify-center">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0F294A]">
                    Komentar Pembaca ({comments.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Sampaikan tanggapan atau informasi tambahan Anda secara santun.
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleAddComment}
                className="bg-[#F4F7FB] p-4 sm:p-5 rounded-2xl border border-slate-200/70 space-y-3.5 mb-6"
              >
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={commentName}
                    onChange={(e) => setCommentName(e.target.value)}
                    placeholder="Contoh: Kang Dedi Sukabumi"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm outline-none focus:border-[#0B63E5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tulis Komentar
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Tulis pendapat Anda mengenai berita ini..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm outline-none focus:border-[#0B63E5]"
                  />
                </div>

                {commentNotice && (
                  <p className="text-xs font-bold text-emerald-600">{commentNotice}</p>
                )}

                <button
                  type="submit"
                  disabled={submittingComment}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B63E5] hover:bg-blue-700 text-white text-xs font-extrabold shadow-xs transition disabled:opacity-60 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submittingComment ? 'Mengirim...' : 'Kirim Komentar'}
                </button>
              </form>

              {comments.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-6">
                  Belum ada komentar. Jadilah yang pertama berkomentar!
                </p>
              ) : (
                <div className="space-y-3.5">
                  {comments.map((c) => (
                    <div
                      key={c.id}
                      className="p-4 rounded-2xl border border-slate-100 bg-slate-50/70 flex items-start gap-3"
                    >
                      <div className="w-9 h-9 rounded-full bg-blue-100 text-[#0B63E5] flex items-center justify-center shrink-0 mt-0.5">
                        <User className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                          <h4 className="text-xs sm:text-sm font-extrabold text-[#0F294A]">
                            {c.author_name}
                          </h4>
                          <span className="text-[11px] text-slate-400">
                            {formatDateIndo(c.created_at)}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed text-justify">
                          {c.content}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* SIDEBAR KANAN (4 Kolom) */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="bg-[#0B4F9F] px-5 py-3.5 flex items-center gap-2 text-white">
                <Flame className="w-4 h-4 text-orange-400 fill-orange-400" />
                <h3 className="font-extrabold text-sm">Berita Terpopuler</h3>
              </div>
              <div className="p-4 space-y-3.5">
                {popularArticles.map((pop, idx) => (
                  <Link
                    key={pop.id}
                    href={`/berita/${pop.slug}`}
                    className="flex items-center gap-3 group"
                  >
                    <span className="w-6 h-6 rounded-full bg-blue-100 text-[#0B63E5] font-extrabold text-xs flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <img
                      src={pop.image_url}
                      alt={pop.title}
                      className="w-16 h-12 rounded-xl object-cover shrink-0 bg-slate-100"
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-bold text-[#0F294A] leading-snug line-clamp-2 group-hover:text-[#0B63E5] transition-colors">
                        {pop.title}
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {formatViews(pop.views_count)} dibaca
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {categories.length > 0 && (
              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5">
                <h3 className="font-extrabold text-sm text-[#0F294A] mb-3.5">
                  Kategori Berita
                </h3>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/?kategori=${encodeURIComponent(cat.name)}`}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                        cat.name === article.category
                          ? 'bg-[#0B63E5] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-[#0B63E5]'
                      }`}
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>

        {/* Baca Juga */}
        {relatedArticles.length > 0 && (
          <section className="mt-10">
            <h2 className="text-lg sm:text-xl font-black text-[#0F294A] mb-4">
              Baca Berita Lainnya
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {relatedArticles.map((item) => (
                <Link
                  key={item.id}
                  href={`/berita/${item.slug}`}
                  className="bg-white rounded-2xl border border-slate-100 shadow-xs hover:shadow-md transition overflow-hidden group block"
                >
                  <div className="aspect-[16/10] bg-slate-100 overflow-hidden relative">
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#0B63E5] text-white text-[10px] font-bold">
                      {item.category}
                    </span>
                  </div>
                  <div className="p-3.5">
                    <h3 className="text-xs sm:text-[13px] font-extrabold text-[#0F294A] line-clamp-2 group-hover:text-[#0B63E5] transition-colors mb-2">
                      {item.title}
                    </h3>
                    <div className="flex items-center justify-between text-[10.5px] text-slate-400">
                      <span>{formatDateIndo(item.created_at)}</span>
                      <span>{formatViews(item.views_count)} dibaca</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Footer Portal Lengkap */}
      <footer className="mt-16 bg-[#0F294A] text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 pb-10 border-b border-slate-800/90">
            {/* Kolom 1: Brand & Deskripsi (4 Kolom) */}
            <div className="lg:col-span-4 space-y-4">
              <Link
                href="/"
                className="inline-flex items-center bg-white/95 px-4 py-2.5 rounded-2xl shadow-sm"
              >
                <img
                  src="/jelajah-sukabumi.png"
                  alt="Jelajah Sukabumi"
                  className="h-10 w-auto object-contain"
                />
              </Link>
              <p className="text-xs sm:text-[13px] text-slate-300/90 leading-relaxed text-justify">
                Portal berita digital, panduan destinasi wisata alam, kekayaan kuliner lokal, dan informasi pembangunan terkini dari seluruh penjuru Kabupaten & Kota Sukabumi.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-amber-300">
                  <Globe className="w-3.5 h-3.5" />
                  Media Informasi & Pariwisata Sukabumi
                </span>
              </div>
            </div>

            {/* Kolom 2: Rubrik & Kategori (3 Kolom) */}
            <div className="lg:col-span-3 space-y-3">
              <h4 className="text-sm font-extrabold text-white tracking-wide uppercase">
                Rubrik & Kategori
              </h4>
              <ul className="space-y-2 text-xs text-slate-300">
                <li>
                  <Link href="/" className="hover:text-[#FACC15] transition-colors">
                    Semua Berita Terkini
                  </Link>
                </li>
                {categories.slice(0, 6).map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={`/?kategori=${encodeURIComponent(cat.name)}`}
                      className="hover:text-[#FACC15] transition-colors"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Kolom 3: Tentang & Navigasi (2 Kolom) */}
            <div className="lg:col-span-2 space-y-3">
              <h4 className="text-sm font-extrabold text-white tracking-wide uppercase">
                Informasi
              </h4>
              <ul className="space-y-2 text-xs text-slate-300">
                <li>
                  <Link href="/" className="hover:text-[#FACC15] transition-colors">
                    Beranda Utama
                  </Link>
                </li>
                <li>
                  <Link href="/#berita-section" className="hover:text-[#FACC15] transition-colors">
                    Berita Terpopuler
                  </Link>
                </li>
                <li>
                  <span className="text-slate-400">Redaksi & Kontributor</span>
                </li>
                <li>
                  <span className="text-slate-400">Pedoman Media Siber</span>
                </li>
                <li>
                  <span className="text-slate-400">Kerja Sama & Liputan</span>
                </li>
              </ul>
            </div>

            {/* Kolom 4: Kontak Redaksi (3 Kolom) */}
            <div className="lg:col-span-3 space-y-3">
              <h4 className="text-sm font-extrabold text-white tracking-wide uppercase">
                Kontak Redaksi
              </h4>
              <ul className="space-y-2.5 text-xs text-slate-300">
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#FACC15] shrink-0 mt-0.5" />
                  <span>
                    Sukabumi - Jawa Barat
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#FACC15] shrink-0" />
                  <a
                    href="mailto:redaksi@jelajahsukabumi.id"
                    className="no-underline hover:text-[#FACC15] transition-colors"
                  >
                    redaksi@jelajahsukabumi.id
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="w-4 h-4 text-emerald-400 shrink-0"
                  >
                    <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.758.458 3.475 1.328 4.991L2 22l5.188-1.361a9.936 9.936 0 0 0 4.843 1.253h.004c5.515 0 9.968-4.453 9.968-9.969 0-2.663-1.037-5.167-2.92-7.05A9.903 9.903 0 0 0 12.031 2zm5.822 14.129c-.244.688-1.416 1.316-1.959 1.397-.502.075-1.137.107-1.834-.114-.423-.134-.965-.313-1.66-.613-2.922-1.262-4.83-4.205-4.976-4.399-.145-.195-1.188-1.58-1.188-3.014 0-1.434.752-2.139 1.019-2.43.267-.292.583-.365.777-.365.195 0 .389.002.559.01.179.009.42-.068.656.501.244.584.826 2.016.899 2.162.073.146.122.316.024.511-.097.195-.146.316-.292.487-.146.17-.307.38-.438.511-.146.146-.298.304-.128.596.17.292.756 1.247 1.624 2.02 1.116.995 2.057 1.303 2.349 1.449.292.146.462.122.632-.073.17-.195.729-.851.924-1.143.195-.292.389-.243.656-.146.268.097 1.701.802 1.993.948.292.146.486.219.559.341.073.121.073.705-.171 1.393z" />
                  </svg>
                  <a
                    href="https://wa.me/6285177884220?text=Halo%20Redaksi%20Jelajah%20Sukabumi%2C%20saya%20ingin%20berbagi%20info%20liputan."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="no-underline hover:text-emerald-400 transition-colors"
                  >
                    +62 85177884220 (Info Liputan 1)
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="w-4 h-4 text-emerald-400 shrink-0"
                  >
                    <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.758.458 3.475 1.328 4.991L2 22l5.188-1.361a9.936 9.936 0 0 0 4.843 1.253h.004c5.515 0 9.968-4.453 9.968-9.969 0-2.663-1.037-5.167-2.92-7.05A9.903 9.903 0 0 0 12.031 2zm5.822 14.129c-.244.688-1.416 1.316-1.959 1.397-.502.075-1.137.107-1.834-.114-.423-.134-.965-.313-1.66-.613-2.922-1.262-4.83-4.205-4.976-4.399-.145-.195-1.188-1.58-1.188-3.014 0-1.434.752-2.139 1.019-2.43.267-.292.583-.365.777-.365.195 0 .389.002.559.01.179.009.42-.068.656.501.244.584.826 2.016.899 2.162.073.146.122.316.024.511-.097.195-.146.316-.292.487-.146.17-.307.38-.438.511-.146.146-.298.304-.128.596.17.292.756 1.247 1.624 2.02 1.116.995 2.057 1.303 2.349 1.449.292.146.462.122.632-.073.17-.195.729-.851.924-1.143.195-.292.389-.243.656-.146.268.097 1.701.802 1.993.948.292.146.486.219.559.341.073.121.073.705-.171 1.393z" />
                  </svg>
                  <a
                    href="https://wa.me/6288901727171?text=Halo%20Redaksi%20Jelajah%20Sukabumi%2C%20saya%20ingin%20menghubungi%20admin."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="no-underline hover:text-emerald-400 transition-colors"
                  >
                    +62 88901727171 (Info Liputan 2)
                  </a>
                </li>
              </ul>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-[#0B63E5] text-white text-xs font-bold transition cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span>Kembali ke Atas</span>
                </button>
              </div>
            </div>
          </div>

          {/* Copyright Bar */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11.5px] text-slate-400 text-center sm:text-left">
            <p>
              © {new Date().getFullYear()} <span className="text-white font-bold">Jelajah Sukabumi</span>. Hak Cipta Dilindungi Undang-Undang.
            </p>
            <p>
              Portal Informasi & Pariwisata Kabupaten & Kota Sukabumi
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function ArticleDetailPage() {
  return (
    <Suspense
      fallback={
        <div
          className={`${poppins.className} min-h-screen bg-[#F4F7FB] flex flex-col items-center justify-center text-slate-600`}
        >
          <Loader2 className="w-9 h-9 animate-spin text-[#0B63E5] mb-3" />
          <p className="text-sm font-bold">Memuat berita lengkap...</p>
        </div>
      }
    >
      <ArticleDetailContent />
    </Suspense>
  );
}