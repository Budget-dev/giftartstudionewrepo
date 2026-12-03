'use client';

import React, { useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { BlogPost, STARTER_BLOGS } from '@/lib/blogs-data';
import { SITE_URL, BRAND_SEO } from '@/lib/seo-config';
import { Calendar, Clock, User, ArrowLeft, Sparkles, Tag, ChevronRight, Gift } from 'lucide-react';
import { Button } from '@/components/ui/button';

function renderInlineFormatting(text: string): React.ReactNode[] {
  // Parse **bold** and [label](href) inline tokens cleanly
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push(text.slice(lastIdx, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`b-${keyIdx++}`} className="font-extrabold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('[')) {
      const m = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (m) {
        parts.push(
          <Link
            key={`l-${keyIdx++}`}
            href={m[2]}
            className="font-bold text-purple-700 underline decoration-purple-300 underline-offset-2 hover:text-purple-900"
          >
            {m[1]}
          </Link>
        );
      } else {
        parts.push(token);
      }
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < text.length) {
    parts.push(text.slice(lastIdx));
  }
  return parts;
}

function ArticleBody({ content }: { content: string }) {
  const blocks = useMemo(() => {
    return (content || '')
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean);
  }, [content]);

  return (
    <div className="space-y-5 text-slate-700 leading-relaxed text-[15px] sm:text-base">
      {blocks.map((block, idx) => {
        if (block.startsWith('## ')) {
          return (
            <h2
              key={idx}
              className="text-xl sm:text-2xl font-headline font-black text-slate-900 pt-3 tracking-tight"
            >
              {block.replace(/^##\s+/, '')}
            </h2>
          );
        }
        if (block.startsWith('### ')) {
          return (
            <h3 key={idx} className="text-lg font-bold text-purple-900 pt-2">
              {block.replace(/^###\s+/, '')}
            </h3>
          );
        }

        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        const isBulletList = lines.every((l) => l.startsWith('- ') || l.startsWith('* '));
        const isNumberList = lines.every((l) => /^\d+\.\s+/.test(l));

        if (isBulletList) {
          return (
            <ul key={idx} className="space-y-2.5 pl-1">
              {lines.map((line, li) => (
                <li key={li} className="flex items-start gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-purple-500 mt-2 shrink-0" />
                  <span>{renderInlineFormatting(line.replace(/^[-*]\s+/, ''))}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (isNumberList) {
          return (
            <ol key={idx} className="space-y-2.5 pl-1">
              {lines.map((line, li) => (
                <li key={li} className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {li + 1}
                  </span>
                  <span>{renderInlineFormatting(line.replace(/^\d+\.\s+/, ''))}</span>
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={idx} className="font-medium text-slate-600 leading-[1.75]">
            {renderInlineFormatting(block)}
          </p>
        );
      })}
    </div>
  );
}

export function BlogArticleView({
  post,
  relatedPosts = [],
  articleUrl,
}: {
  post: BlogPost;
  relatedPosts?: BlogPost[];
  articleUrl?: string;
}) {
  const canonicalUrl = articleUrl || `${SITE_URL}/blog/${post.slug}`;
  const seoTitle = post.metaTitle || `${post.title} | ${BRAND_SEO.name}`;
  const seoDesc = post.metaDescription || post.excerpt;

  useEffect(() => {
    document.title = seoTitle;
    const setMeta = (selectorAttr: string, name: string, content: string) => {
      let el = document.querySelector(`meta[${selectorAttr}="${name}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(selectorAttr, name);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };
    setMeta('name', 'description', seoDesc);
    if (post.focusKeywords) setMeta('name', 'keywords', post.focusKeywords);
    setMeta('property', 'og:title', seoTitle);
    setMeta('property', 'og:description', seoDesc);
    setMeta('property', 'og:type', 'article');
    if (post.coverImage) setMeta('property', 'og:image', post.coverImage);
  }, [seoTitle, seoDesc, post.focusKeywords, post.coverImage]);

  const blogPostingSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: seoDesc,
    image: post.coverImage || BRAND_SEO.ogImage,
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    author: {
      '@type': 'Person',
      name: post.author || BRAND_SEO.name,
    },
    publisher: {
      '@type': 'Organization',
      name: BRAND_SEO.name,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/icon-512.png`,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    keywords: post.focusKeywords || (post.tags || []).join(', '),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog` },
      { '@type': 'ListItem', position: 3, name: post.title, item: canonicalUrl },
    ],
  };

  const fallbackRelated = relatedPosts.length > 0
    ? relatedPosts
    : STARTER_BLOGS.filter((p) => p.slug !== post.slug).slice(0, 3);

  const isStarterSlug = (slug: string) => STARTER_BLOGS.some((s) => s.slug === slug);

  return (
    <main className="min-h-screen bg-[#FDFBFF] flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogPostingSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Navbar />

      <article className="flex-1 pt-[96px] md:pt-[134px] pb-16">
        <div className="container mx-auto px-4 max-w-4xl space-y-8">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 text-xs font-bold text-slate-400">
            <Link href="/" className="hover:text-purple-700">Home</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href="/blog" className="hover:text-purple-700">Blog</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-purple-700 truncate max-w-[240px] sm:max-w-md">{post.title}</span>
          </nav>

          {/* Header */}
          <header className="space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-black uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              <span>{post.category}</span>
            </div>

            <h1 className="text-2xl sm:text-4xl md:text-5xl font-headline font-black text-slate-900 leading-[1.12] tracking-tight">
              {post.title}
            </h1>

            <p className="text-base sm:text-lg text-slate-500 font-medium leading-relaxed">
              {post.excerpt}
            </p>

            <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-500 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-purple-600" /> {post.author}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-purple-600" /> {post.publishedAt}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-purple-600" /> {post.readTime}
              </span>
            </div>
          </header>

          {/* Cover Image */}
          {post.coverImage && (
            <div className="relative w-full aspect-[16/9] rounded-3xl overflow-hidden shadow-lg border border-purple-100 bg-purple-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.coverImage}
                alt={post.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Article Body */}
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-purple-100/80 shadow-sm">
            <ArticleBody content={post.content} />

            {post.tags && post.tags.length > 0 && (
              <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <Tag className="w-4 h-4 text-purple-500 mr-1" />
                {post.tags.map((t) => (
                  <span
                    key={t}
                    className="px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-bold border border-purple-100"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Gift CTA Banner */}
          <div className="rounded-3xl bg-gradient-to-r from-[#5f259f] via-[#7c3aed] to-[#db2777] p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-5 shadow-xl">
            <div className="space-y-1.5 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-amber-200">
                <Gift className="w-4 h-4" /> Handcrafted in India • Free Shipping
              </div>
              <h3 className="text-xl sm:text-2xl font-headline font-black">Ready to Customize Your Perfect Gift?</h3>
              <p className="text-xs sm:text-sm text-purple-100">
                Explore personalized mugs, engraved water bottles, kids school kits &amp; festive hampers.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Button asChild className="rounded-full bg-white text-[#5f259f] hover:bg-purple-50 font-black text-xs uppercase tracking-wider px-6 h-11">
                <Link href="/collections">Shop Collections</Link>
              </Button>
              <Button asChild variant="outline" className="rounded-full border-white/40 bg-white/10 text-white hover:bg-white/20 font-bold text-xs uppercase tracking-wider px-5 h-11">
                <Link href="/contact">Contact Studio</Link>
              </Button>
            </div>
          </div>

          {/* Related Guides */}
          {fallbackRelated.length > 0 && (
            <section className="pt-4 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-headline font-black text-slate-900">More Gift Guides</h2>
                <Link href="/blog" className="text-xs font-extrabold text-purple-700 hover:underline inline-flex items-center gap-1">
                  <ArrowLeft className="w-3.5 h-3.5" /> All Articles
                </Link>
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                {fallbackRelated.map((rel) => {
                  const href = isStarterSlug(rel.slug) ? `/blog/${rel.slug}` : `/blog/read?slug=${encodeURIComponent(rel.slug)}`;
                  return (
                    <Link
                      key={rel.slug}
                      href={href}
                      className="bg-white rounded-2xl border border-purple-100/80 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
                    >
                      <div className="aspect-[16/10] bg-purple-50 overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={rel.coverImage} alt={rel.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="p-4 space-y-1.5 flex-1">
                        <span className="text-[10px] font-black uppercase tracking-wider text-purple-600">{rel.category}</span>
                        <h3 className="text-sm font-extrabold text-slate-900 line-clamp-2 leading-snug">{rel.title}</h3>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </article>

      <Footer />
    </main>
  );
}
