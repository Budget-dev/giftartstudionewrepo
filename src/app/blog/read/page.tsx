'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { BlogPost, STARTER_BLOGS } from '@/lib/blogs-data';
import { BlogArticleView } from '@/components/blog/blog-article-view';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { Loader2, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SITE_URL } from '@/lib/seo-config';

function DynamicBlogReader() {
  const searchParams = useSearchParams();
  const db = useFirestore();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);

  const slug = searchParams.get('slug') || '';
  const id = searchParams.get('id') || '';

  useEffect(() => {
    let active = true;
    async function load() {
      // Check starter blogs immediately first
      if (slug) {
        const starter = STARTER_BLOGS.find((b) => b.slug === slug);
        if (starter && !db) {
          if (active) {
            setPost(starter);
            setLoading(false);
          }
          return;
        }
      }

      if (!db) return;

      try {
        if (id) {
          const snap = await getDoc(doc(db, 'blogs', id));
          if (snap.exists() && active) {
            const data: any = snap.data();
            setPost({ ...data, id: snap.id } as BlogPost);
            setLoading(false);
            return;
          }
        }
        if (slug) {
          const snap = await getDocs(
            query(collection(db, 'blogs'), where('slug', '==', slug), where('published', '==', true))
          );
          if (!snap.empty && active) {
            const d = snap.docs[0];
            setPost({ ...(d.data() as any), id: d.id } as BlogPost);
            setLoading(false);
            return;
          }
          const starter = STARTER_BLOGS.find((b) => b.slug === slug);
          if (starter && active) {
            setPost(starter);
            setLoading(false);
            return;
          }
        }
      } catch (e) {
        console.warn('Blog lookup note:', e);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [db, slug, id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FDFBFF] flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center pt-28">
          <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-[#FDFBFF] flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center px-4 text-center space-y-4 pt-28 pb-16">
          <BookOpen className="w-12 h-12 text-purple-300" />
          <h1 className="text-2xl font-black text-slate-900">Article Not Found</h1>
          <p className="text-xs text-slate-500 max-w-sm">
            The gifting guide you are looking for may have moved or been updated.
          </p>
          <Button asChild className="rounded-full bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-6">
            <Link href="/blog">Browse All Blog Guides</Link>
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <BlogArticleView
      post={post}
      articleUrl={`${SITE_URL}/blog/read?slug=${encodeURIComponent(post.slug)}`}
    />
  );
}

export default function DynamicBlogReadPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FDFBFF]">
          <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
        </div>
      }
    >
      <DynamicBlogReader />
    </Suspense>
  );
}
