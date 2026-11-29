"use client";

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Play, Eye, ChevronRight, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import Link from 'next/link';
import Image from 'next/image';
import { useFirestore, useDoc } from '@/firebase';
import { doc } from 'firebase/firestore';
import { getOptimizedImageUrl } from '@/lib/image-optimizer';

export interface MagicalReelItem {
  id: string;
  title: string;
  thumbnailUrl: string;
  url: string;
  viewsLabel?: string;
  productUrl?: string;
  active?: boolean;
}

export const DEFAULT_MAGICAL_REELS: MagicalReelItem[] = [
  {
    id: 'reel-1',
    title: "Handcrafting Your Gifts",
    thumbnailUrl: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=500&auto=format&fit=crop&q=80",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    viewsLabel: "1.2K",
    active: true
  },
  {
    id: 'reel-2',
    title: "Studio Magic & Engraving",
    thumbnailUrl: "https://images.unsplash.com/photo-1513885535751-8b9238bd345a?w=500&auto=format&fit=crop&q=80",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    viewsLabel: "2.4K",
    active: true
  },
  {
    id: 'reel-3',
    title: "Festive Hamper Unboxing",
    thumbnailUrl: "https://images.unsplash.com/photo-1513201099705-a9746e1e201f?w=500&auto=format&fit=crop&q=80",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    viewsLabel: "1.8K",
    active: true
  },
  {
    id: 'reel-4',
    title: "Personalized Travel Preview",
    thumbnailUrl: "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=500&auto=format&fit=crop&q=80",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    viewsLabel: "3.1K",
    active: true
  }
];

export function MagicalMedia({ cms }: { cms?: any }) {
  const db = useFirestore();
  const [selectedReel, setSelectedReel] = useState<MagicalReelItem | null>(null);

  const reelsDocRef = useMemo(() => {
    if (!db) return null;
    return doc(db, 'homepage_sections', 'magical_reels');
  }, [db]);

  const { data: cmsDoc } = useDoc<{ title?: string; subtitle?: string; reels?: MagicalReelItem[] }>(reelsDocRef);

  const reels = useMemo(() => {
    if (cmsDoc?.reels && Array.isArray(cmsDoc.reels)) {
      const active = cmsDoc.reels.filter((r) => r.active !== false && r.thumbnailUrl);
      if (active.length > 0) return active.slice(0, 8);
    }
    if (cms?.cards && Array.isArray(cms.cards) && cms.cards.length > 0) {
      return cms.cards.slice(0, 8);
    }
    return DEFAULT_MAGICAL_REELS;
  }, [cmsDoc, cms]);

  return (
    <section className="hidden md:block py-12 bg-white overflow-hidden">
      <div className="container mx-auto px-4">
        <div className="text-center mb-10 space-y-3">
          <h2 className="font-headline font-black text-4xl md:text-5xl text-slate-800 tracking-tight">
            {cmsDoc?.title || cms?.title || "Magical Reels"}
          </h2>
          <p className="text-slate-400 font-medium text-sm md:text-base max-w-2xl mx-auto">
            {cmsDoc?.subtitle || "See our products in action through the eyes of happy little hearts."}
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8 max-w-7xl mx-auto">
          {reels.map((reel: any, i: number) => (
            <motion.div
              key={reel.id || i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              viewport={{ once: true }}
              whileHover={{ y: -8 }}
              className="relative aspect-[9/16] rounded-[2.5rem] md:rounded-[3.5rem] overflow-hidden group cursor-pointer shadow-xl bg-slate-50 border-4 border-white"
              onClick={() => (reel.url || reel.videoUrl) && setSelectedReel(reel)}
            >
              <Image
                src={getOptimizedImageUrl(reel.thumbnailUrl, 450, 78)}
                alt={reel.title}
                fill
                sizes="(max-width: 1024px) 50vw, 25vw"
                loading="lazy"
                className="object-cover transition-transform duration-1000 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />
              <div className="absolute top-4 left-4 md:top-6 md:left-6">
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 backdrop-blur-md rounded-full border border-white/30 text-white">
                  <Eye className="h-3 w-3" />
                  <span className="text-[10px] font-black uppercase tracking-widest">{reel.viewsLabel || '1.2K'}</span>
                </div>
              </div>
              <div className="absolute bottom-6 left-6 right-6">
                <h3 className="text-white font-black text-xs md:text-sm leading-tight uppercase tracking-tight">
                  {reel.title}
                </h3>
              </div>
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 scale-75 group-hover:scale-100">
                <div className="w-14 h-14 bg-white/95 rounded-full flex items-center justify-center shadow-2xl">
                  <Play className="h-5 w-5 text-sky-400 fill-sky-400 ml-1" />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="text-center mt-12">
          <Button asChild className="rounded-full px-12 py-8 h-auto bg-sky-600 text-white font-black uppercase tracking-widest text-xs shadow-xl active:scale-95 group">
            <Link href="/collections" className="flex items-center gap-3">
              View All Media <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Button>
        </div>
      </div>

      <Dialog open={!!selectedReel} onOpenChange={() => setSelectedReel(null)}>
        <DialogContent className="max-w-sm p-0 overflow-hidden bg-black border-none rounded-[3rem] aspect-[9/16] shadow-2xl">
          <DialogTitle className="sr-only">Magical Reel Player</DialogTitle>
          <div className="relative h-full w-full flex flex-col justify-between">
            {selectedReel && (
              <video
                src={selectedReel.url || (selectedReel as any).videoUrl}
                className="w-full h-full object-cover"
                controls
                autoPlay
                loop
                playsInline
              />
            )}
            {selectedReel?.productUrl && (
              <div className="absolute bottom-5 left-5 right-5 z-20 pointer-events-auto">
                <Button asChild className="w-full rounded-2xl bg-white text-slate-900 hover:bg-slate-100 font-black text-xs h-11 shadow-xl gap-2">
                  <Link href={selectedReel.productUrl} onClick={() => setSelectedReel(null)}>
                    <ShoppingBag className="w-4 h-4 text-purple-600" />
                    Shop This Product
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
