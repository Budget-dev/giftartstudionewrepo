'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, ShoppingBag } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import Link from 'next/link';
import { useFirestore, useDoc } from '@/firebase';
import { doc } from 'firebase/firestore';
import { getOptimizedImageUrl } from '@/lib/image-optimizer';
import { DEFAULT_MAGICAL_REELS, MagicalReelItem } from './magical-media';

export function MagicalPicksMobile({ cms }: { cms?: any }) {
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
      if (active.length > 0) return active;
    }
    if (cms?.data?.reels && Array.isArray(cms.data.reels)) {
      return cms.data.reels;
    }
    return DEFAULT_MAGICAL_REELS;
  }, [cmsDoc, cms]);

  return (
    <section className="md:hidden py-6 bg-white overflow-hidden">
      <div className="container mx-auto px-4">
        {/* Header Section */}
        <div className="text-center mb-5 space-y-1.5">
          <h2 className="font-headline font-black text-2xl text-slate-800 tracking-tight">
            {cmsDoc?.title || "Magical"} <span className="text-sky-400">Reels</span>
          </h2>
          <p className="text-slate-400 font-medium text-xs max-w-[280px] mx-auto leading-relaxed">
            {cmsDoc?.subtitle || cms?.subtitle || "See our products in action through the eyes of happy little hearts."}
          </p>
        </div>

        {/* Reels Row */}
        <div className="flex gap-2 w-full">
          {reels.slice(0, 4).map((reel: any, i: number) => {
            const videoSrc = reel.url || reel.videoUrl;
            const thumbSrc = reel.thumbnailUrl
              ? getOptimizedImageUrl(reel.thumbnailUrl, 360, 75)
              : 'https://images.unsplash.com/photo-1512909006721-3d6018887383?w=500&auto=format&fit=crop&q=80';
            return (
              <motion.div
                key={reel.id || i}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                viewport={{ once: true }}
                className="relative flex-1 aspect-[9/16] rounded-[18px] overflow-hidden group cursor-pointer shadow-md bg-gradient-to-br from-purple-100 to-sky-100"
                onClick={() => videoSrc && setSelectedReel(reel)}
              >
                <img
                  src={thumbSrc}
                  alt={reel.title}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.src =
                      'https://images.unsplash.com/photo-1512909006721-3d6018887383?w=500&auto=format&fit=crop&q=80';
                  }}
                  className="w-full h-full object-cover"
                />

                <div className="absolute top-2 left-2 w-5 h-5 bg-white/20 backdrop-blur-md rounded-full border border-white/30 flex items-center justify-center">
                  <Sparkles className="h-2.5 w-2.5 text-white fill-white" />
                </div>

                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <div className="absolute bottom-2 left-2 right-2">
                  <h3 className="text-white font-black text-[9px] leading-tight uppercase tracking-tighter">
                    {reel.title}
                  </h3>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Video Player Modal */}
      <Dialog open={!!selectedReel} onOpenChange={() => setSelectedReel(null)}>
        <DialogContent className="max-w-sm p-0 overflow-hidden bg-black border-none rounded-[3rem] aspect-[9/16] shadow-2xl">
          <DialogTitle className="sr-only">Magical Reels Player</DialogTitle>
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
