'use client';

import React, { useCallback, useEffect, useState, useMemo } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, where, limit } from 'firebase/firestore';
import { cacheProduct, cacheProducts } from '@/lib/product-cache';
import { getOptimizedImageUrl, getImageTransformStyle } from '@/lib/image-optimizer';
import { BannerSlideStack, useBannerSlider } from '@/components/ui/banner-slide-stack';

interface MobileBestSellersProps {
  cms?: any;
}

const DEFAULT_COLLECTION_BANNERS = [
  {
    id: 'default-collection-desktop-fallback',
    imageUrl: "https://res.cloudinary.com/drjrbb4yn/image/upload/v1782027359/kids-image_pn17nh.png",
    title: "Best Sellers Of Every Season",
  }
];

export function MobileBestSellers({ cms }: MobileBestSellersProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    align: 'start',
    skipSnaps: false
  });

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([]);

  const db = useFirestore();

  const bestSellersQuery = useMemo(() => {
    if (!db) return null;
    return query(
      collection(db, 'products'),
      where('isBestSeller', '==', true),
      limit(9)
    );
  }, [db]);

  const bannersQuery = useMemo(() => {
    if (!db) return null;
    return query(collection(db, 'banners'), where('placement', '==', 'collection'));
  }, [db]);

  const { data: products, loading } = useCollection<any>(bestSellersQuery, 'home_best_sellers_mobile');
  const { data: rawBanners } = useCollection<any>(bannersQuery, 'home_collection_banners');

  // Use the exact desktop collection banner (e.g. Christmas Santa banner) on mobile too
  const collectionBanners = useMemo(() => {
    if (rawBanners && rawBanners.length > 0) {
      const active = rawBanners
        .filter((b) => b.placement === 'collection' && b.active !== false && (b.imageUrl || b.mobileImageUrl))
        .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
      if (active.length > 0) return active;
    }
    return DEFAULT_COLLECTION_BANNERS;
  }, [rawBanners]);

  const {
    currentIndex: bannerIdx,
    prevIndex: prevBannerIdx,
    touchHandlers: bannerTouchHandlers,
  } = useBannerSlider(collectionBanners.length, 5000);

  useEffect(() => {
    if (products?.length) {
      cacheProducts(products);
    }
  }, [products]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    setScrollSnaps(emblaApi.scrollSnapList());
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);

    const autoScroll = setInterval(() => {
      emblaApi.scrollNext();
    }, 4500);

    return () => clearInterval(autoScroll);
  }, [emblaApi, onSelect]);

  const slides = useMemo(() => {
    const s = [];
    if (products) {
      for (let i = 0; i < products.length; i += 3) {
        s.push(products.slice(i, i + 3));
      }
    }
    return s;
  }, [products]);

  const currentBanner = collectionBanners[bannerIdx % collectionBanners.length] || collectionBanners[0];

  return (
    <section className="md:hidden py-4 bg-[#F0F9FF] overflow-hidden">
      <div className="relative w-full">
        {/* Full-Width Desktop Christmas / Collection Banner (Keep both Santa faces 100% visible on mobile) */}
        <div
          onTouchStart={bannerTouchHandlers.onTouchStart}
          onTouchEnd={bannerTouchHandlers.onTouchEnd}
          className="relative w-full h-[180px] sm:h-[220px] overflow-hidden bg-[radial-gradient(ellipse_at_center,#9e151a_0%,#6b080c_100%)] touch-pan-y"
        >
          <BannerSlideStack
            slides={collectionBanners}
            currentIndex={bannerIdx}
            prevIndex={prevBannerIdx}
            isMobile={false}
            desktopWidth={800}
            quality={75}
            forceFullBleed
            imageClassName="object-contain object-top"
          />

          <div className="absolute top-[7%] left-0 right-0 z-20 flex flex-col items-center pointer-events-none px-4 text-center">
            <h2 className="font-headline font-black text-white text-base sm:text-xl drop-shadow-md tracking-tight">
              {currentBanner?.title || cms?.title || "Best Sellers Of Every Season"}
            </h2>
          </div>
        </div>

        {/* Half-Overlapping Auto-Sliding Product Cards (overlap bottom edge without covering Santa faces) */}
        <div className="relative -mt-8 z-20 px-3">
          {loading ? (
            <div className="grid grid-cols-3 gap-2 animate-pulse">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="bg-white rounded-2xl overflow-hidden shadow-md space-y-2">
                  <div className="aspect-square w-full bg-slate-100" />
                  <div className="p-2 space-y-1">
                    <div className="h-2.5 w-3/4 bg-slate-200 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : products && products.length > 0 ? (
            <div className="overflow-hidden" ref={emblaRef}>
              <div className="flex">
                {slides.map((group, groupIdx) => (
                  <div key={groupIdx} className="flex-[0_0_100%] min-w-0 grid grid-cols-3 gap-2">
                    {group.map((p: any) => (
                      <Link
                        key={p.id}
                        href={`/product?id=${p.id}`}
                        as={`/product/${p.id}`}
                        prefetch={false}
                        onMouseEnter={() => cacheProduct(p)}
                        onTouchStart={() => cacheProduct(p)}
                        className="block"
                      >
                        <div className="bg-white rounded-2xl overflow-hidden shadow-[0_10px_28px_rgba(15,23,42,0.12)] border border-white flex flex-col h-full">
                          <div className="relative aspect-square w-full overflow-hidden bg-slate-50">
                            <img
                              src={getOptimizedImageUrl(p.image, 360, 80)}
                              alt={p.name}
                              loading="lazy"
                              style={getImageTransformStyle(p.imageTransform)}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="p-2 space-y-0.5 text-center">
                            <h3 className="text-[10px] font-bold text-slate-800 leading-tight line-clamp-2 min-h-[24px]">
                              {p.name}
                            </h3>
                            <p className="text-[11px] font-black text-rose-600">
                              ₹{Number(p.price || 0).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 bg-white rounded-2xl shadow-sm text-slate-400 text-xs font-bold uppercase tracking-widest">
              Best sellers arriving...
            </div>
          )}
        </div>

        {/* Dots + View All */}
        <div className="flex items-center justify-between px-4 pt-3">
          <div className="flex gap-1.5">
            {scrollSnaps.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => emblaApi?.scrollTo(i)}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  selectedIndex === i ? "w-6 bg-rose-500" : "w-1.5 bg-slate-300"
                )}
                aria-label={`Go to slide group ${i + 1}`}
              />
            ))}
          </div>
          <Link href="/shop/new/best-sellers" className="text-[11px] font-black text-purple-700 uppercase tracking-wider">
            View All →
          </Link>
        </div>
      </div>
    </section>
  );
}
