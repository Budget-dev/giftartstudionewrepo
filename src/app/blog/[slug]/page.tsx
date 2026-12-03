import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { STARTER_BLOGS } from '@/lib/blogs-data';
import { SITE_URL, BRAND_SEO } from '@/lib/seo-config';
import { BlogArticleView } from '@/components/blog/blog-article-view';

export function generateStaticParams() {
  return STARTER_BLOGS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = STARTER_BLOGS.find((p) => p.slug === slug);
  if (!post) {
    return { title: 'Gift Guide' };
  }
  const url = `${SITE_URL}/blog/${post.slug}`;
  return {
    title: post.metaTitle || post.title,
    description: post.metaDescription || post.excerpt,
    keywords: post.focusKeywords || post.tags,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      url,
      title: post.metaTitle || post.title,
      description: post.metaDescription || post.excerpt,
      publishedTime: post.publishedAt,
      authors: [post.author],
      images: [{ url: post.coverImage || BRAND_SEO.ogImage }],
    },
  };
}

export default async function StaticBlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = STARTER_BLOGS.find((p) => p.slug === slug);
  if (!post) {
    notFound();
  }
  const related = STARTER_BLOGS.filter((p) => p.slug !== slug).slice(0, 3);
  return <BlogArticleView post={post} relatedPosts={related} />;
}
