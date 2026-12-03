'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { BlogPost, BLOG_CATEGORIES, STARTER_BLOGS } from '@/lib/blogs-data';
import { Search, Sparkles, Clock, Calendar, ArrowRight, BookOpen } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export default function BlogIndexPage() {
  const db = useFirestore();
  const [selectedCat, setSelectedCat] = useState('All Guides');
  const [searchTerm, setSearchTerm] = useState('');

  const blogsQuery = useMemo(() => {
    if (!db) return null;
    return query(collection(db, 'blogs'), where('published', '==', true));
  }, [db]);

  const { data: firestoreBlogs } = useCollection<any>(blogsQuery, 'published_blogs');

  const allPosts: BlogPost[] = useMemo(() => {
    const map = new Map<string, BlogPost>();
    STARTER_BLOGS.forEach((p) => map.set(p.slug, p));
    (firestoreBlogs || []).forEach((doc: any) => {
      if (doc.published !== false && doc.slug) {
        map.set(doc.slug, {
          id: doc.id,
          slug: doc.slug,
          title: doc.title || 'Untitled Guide',
          excerpt: doc.excerpt || '',
          content: doc.content || '',
          coverImage: doc.coverImage || STARTER_BLOGS[0].coverImage,
          category: doc.category || 'Personalised Gifts',
          tags: Array.isArray(doc.tags) ? doc.tags : [],
          author: doc.author || 'GiftArtStudio Editorial',
          readTime: doc.readTime || '4 min read',
          published: true,
          publishedAt: doc.publishedAt || '2026-12-03',
          metaTitle: doc.metaTitle,
          metaDescription: doc.metaDescription,
          focusKeywords: doc.focusKeywords,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  }, [firestoreBlogs]);

  const filteredPosts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allPosts.filter((p) => {
      if (selectedCat !== 'All Guides' && p.category !== selectedCat) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        (p.focusKeywords || '').toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [allPosts, selectedCat, searchTerm]);

  const getPostHref = (post: BlogPost) => {
    const isStaticStarter = STARTER_BLOGS.some((s) => s.slug === post.slug);
    return isStaticStarter ? `/blog/${post.slug}` : `/blog/read?slug=${encodeURIComponent(post.slug)}`;
  };

  const featured = filteredPosts[0];
  const rest = filteredPosts.slice(1);

  return (
    <main className="min-h-screen bg-[#FDFBFF] flex flex-col">
      <Navbar />

      <div className="flex-1 pt-[88px] md:pt-[124px] pb-16">
        {/* Hero Header */}
        <section className="container mx-auto px-4 max-w-6xl">
          <div className="rounded-[2.2rem] bg-gradient-to-br from-[#f3e8ff] via-[#fce7f3] to-[#f5f3ff] border border-purple-100 p-6 sm:p-10 md:p-12 text-center space-y-4 shadow-sm">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white text-purple-700 border border-purple-200 text-[11px] font-black uppercase tracking-widest">
              <BookOpen className="w-3.5 h-3.5 text-purple-600" />
              <span>GiftArtStudio Journal</span>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-headline font-black text-[#2E1065] tracking-tight">
              Gifting Ideas, Guides &amp;{' '}
              <span className="text-[#7c3aed]">Stories</span>
            </h1>
            <p className="text-xs sm:text-sm md:text-base text-slate-600 font-medium max-w-2xl mx-auto">
              Curated inspiration from GiftArtStudio (gift.studio) — personalized gifts near you, Christmas Secret Santa ideas, kids school kits &amp; corporate hampers across India.
            </p>

            {/* Search & Category Filter */}
            <div className="max-w-md mx-auto pt-2 relative">
              <Search className="w-4 h-4 text-purple-500 absolute left-4 top-1/2 -translate-y-1/2 mt-1" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search gift guides, Christmas, kids, corporate..."
                className="pl-11 h-12 rounded-full bg-white border-purple-200 focus-visible:ring-purple-500 font-medium text-sm shadow-xs"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {BLOG_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCat(cat)}
                  className={cn(
                    'px-4 py-1.5 rounded-full text-xs font-extrabold transition-all',
                    selectedCat === cat
                      ? 'bg-[#7c3aed] text-white shadow-sm'
                      : 'bg-white/90 text-slate-600 border border-purple-100 hover:bg-purple-50 hover:text-purple-700'
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Featured + Articles Grid */}
        <section className="container mx-auto px-4 max-w-6xl pt-8 sm:pt-10 space-y-8">
          {!featured ? (
            <div className="bg-white rounded-3xl border border-purple-100 p-12 text-center space-y-3">
              <Sparkles className="w-10 h-10 text-purple-400 mx-auto" />
              <h2 className="text-lg font-black text-slate-900">No Matching Articles Found</h2>
              <p className="text-xs text-slate-500">Try clearing your search filter or picking another topic.</p>
            </div>
          ) : (
            <>
              {/* Featured Guide */}
              <Link
                href={getPostHref(featured)}
                className="group grid md:grid-cols-12 gap-6 bg-white rounded-[2rem] border border-purple-100/90 shadow-sm hover:shadow-xl transition-all overflow-hidden p-4 sm:p-6 items-center"
              >
                <div className="md:col-span-6 aspect-[16/10] rounded-2xl overflow-hidden bg-purple-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={featured.coverImage}
                    alt={featured.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="md:col-span-6 space-y-3.5 px-1 sm:px-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-[10px] font-black uppercase tracking-widest border border-purple-100">
                    Featured Guide • {featured.category}
                  </span>
                  <h2 className="text-xl sm:text-2xl md:text-3xl font-headline font-black text-slate-900 group-hover:text-[#7c3aed] transition-colors leading-tight">
                    {featured.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed line-clamp-3">
                    {featured.excerpt}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-[11px] font-bold text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-purple-500" /> {featured.publishedAt}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-purple-500" /> {featured.readTime}
                    </span>
                  </div>
                  <div className="pt-1 inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#7c3aed]">
                    <span>Read Full Guide</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>

              {/* Remaining Guides Grid */}
              {rest.length > 0 && (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {rest.map((post) => (
                    <Link
                      key={post.slug}
                      href={getPostHref(post)}
                      className="group bg-white rounded-[1.8rem] border border-purple-100/80 shadow-xs hover:shadow-xl transition-all overflow-hidden flex flex-col"
                    >
                      <div className="aspect-[16/10] bg-purple-50 overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={post.coverImage}
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                        <div className="space-y-2">
                          <span className="inline-block text-[10px] font-black uppercase tracking-widest text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-100">
                            {post.category}
                          </span>
                          <h3 className="text-base sm:text-lg font-headline font-black text-slate-900 group-hover:text-[#7c3aed] transition-colors leading-snug line-clamp-2">
                            {post.title}
                          </h3>
                          <p className="text-xs text-slate-500 font-medium line-clamp-2 leading-relaxed">
                            {post.excerpt}
                          </p>
                        </div>
                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-400">
                          <span>{post.readTime}</span>
                          <span className="text-[#7c3aed] inline-flex items-center gap-1 font-black uppercase">
                            Read <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <Footer />
    </main>
  );
}
