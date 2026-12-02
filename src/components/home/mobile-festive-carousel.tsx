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

interface MobileFestiveCarouselProps {
  cms?: any;
}

const DEFAULT_SEASONAL_BANNERS = [
  {
    id: 'default-seasonal-mobile',
    imageUrl: "https://res.cloudinary.com/dwgnnr10/image/upload/v1785341862/festive-section-image-_zy2mxi.png",
    mobileImageUrl: "https://res.cloudinary.com/dwgnnr10/image/upload/v1785341862/festive-section-image-_zy2mxi.png",
    title: "Celebration Gifts Collection",
  }
];

export function MobileFestiveCarousel({ cms }: MobileFestiveCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    align: 'start',
    skipSnaps: false
  });

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([]);

  const db = useFirestore();

  const festiveQuery = useMemo(() => {
    if (!db) return null;
    return query(
      collection(db, 'products'),
      where('category', '==', 'new'),
      where('subcategory', '==', 'festive'),
      limit(6)
    );
  }, [db]);

  const bannersQuery = useMemo(() => {
    if (!db) return null;
    return query(collection(db, 'banners'), where('placement', '==', 'seasonal'));
  }, [db]);

  const { data: products, loading } = useCollection<any>(festiveQuery, 'home_festive_mobile');
  const { data: rawBanners } = useCollection<any>(bannersQuery, 'home_seasonal_banners');

  // Use real seasonal banners (including sis & bro festive banner) on mobile too
  const seasonalBanners = useMemo(() => {
    if (rawBanners && rawBanners.length > 0) {
      const active = rawBanners
        .filter((b) => b.placement === 'seasonal' && b.active !== false && (b.imageUrl || b.mobileImageUrl))
        .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
      if (active.length > 0) return active;
    }
    return DEFAULT_SEASONAL_BANNERS;
  }, [rawBanners]);

  const {
    currentIndex: bannerIdx,
    prevIndex: prevBannerIdx,
    touchHandlers: bannerTouchHandlers,
  } = useBannerSlider(seasonalBanners.length, 5000);

  useEffect(() => {
    if (products && products.length > 0) {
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

  const currentBanner = seasonalBanners[bannerIdx % seasonalBanners.length] || seasonalBanners[0];

  return (
    <section className="md:hidden py-6 bg-[#FEFCE8] overflow-hidden">
      {/* Celebration Gifts Collection Header (Matching Desktop) */}
      <div className="px-4 pb-3 flex items-end justify-between">
        <div>
          <h2 className="text-[20px] font-black text-[#EA580C] leading-tight tracking-tight">
            {currentBanner?.title || cms?.title || "Celebration Gifts Collection"}
          </h2>
        </div>
        <Link href="/shop/new/festive" className="text-[11px] font-black text-[#7E22CE] uppercase tracking-wider shrink-0 ml-2">
          View All →
        </Link>
      </div>

      {/* Full-Width Seasonal Banner (Sis & Bro / Festive) + Half-Overlapped Auto-Sliding Product Cards */}
      <div className="relative w-full">
        <div
          onTouchStart={bannerTouchHandlers.onTouchStart}
          onTouchEnd={bannerTouchHandlers.onTouchEnd}
          className="relative w-full h-[220px] sm:h-[250px] overflow-hidden bg-amber-50 touch-pan-y"
        >
          <BannerSlideStack
            slides={seasonalBanners}
            currentIndex={bannerIdx}
            prevIndex={prevBannerIdx}
            isMobile={false}
            desktopWidth={800}
            quality={75}
            forceFullBleed
            imageClassName="object-cover object-top"
          />
        </div>

        {/* Half-Overlapping Auto-Sliding Product Cards */}
        <div className="relative -mt-14 z-20 px-3">
          {loading ? (
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="bg-white rounded-2xl overflow-hidden border border-amber-50 shadow-md animate-pulse space-y-2">
                  <div className="aspect-square w-full bg-amber-50" />
                  <div className="p-2 space-y-1">
                    <div className="h-3 w-3/4 bg-amber-100 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : products && products.length > 0 ? (
            <div className="overflow-hidden" ref={emblaRef}>
              <div className="flex gap-2">
                {products.map((p: any) => (
                  <div key={p.id} className="flex-[0_0_calc((100%-16px)/3)] min-w-0">
                    <Link
                      href={`/product?id=${p.id}`}
                      as={`/product/${p.id}`}
                      prefetch={false}
                      onMouseEnter={() => cacheProduct(p)}
                      onTouchStart={() => cacheProduct(p)}
                      className="block h-full"
                    >
                      <div className="bg-white rounded-2xl overflow-hidden shadow-[0_12px_30px_rgba(234,88,12,0.14)] border border-white h-full flex flex-col">
                        <div className="relative aspect-square w-full overflow-hidden bg-amber-50/40">
                          <img
                            src={getOptimizedImageUrl(p.image, 400, 82)}
                            alt={p.name}
                            loading="lazy"
                            style={getImageTransformStyle(p.imageTransform)}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-2 space-y-0.5 flex-1 flex flex-col justify-between text-center">
                          <h3 className="text-[10px] font-bold text-slate-800 leading-tight line-clamp-2 min-h-[24px]">
                            {p.name}
                          </h3>
                          <p className="text-[11px] font-black text-[#EA580C]">
                            ₹{Number(p.price || 0).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-10 text-center bg-white rounded-2xl shadow-sm text-amber-400 text-xs font-bold uppercase tracking-widest">
              Celebration picks arriving...
            </div>
          )}
        </div>

        {scrollSnaps.length > 0 && (
          <div className="flex justify-center gap-1.5 pt-3">
            {scrollSnaps.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => emblaApi?.scrollTo(i)}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  selectedIndex === i ? "w-6 bg-[#EA580C]" : "w-1.5 bg-amber-300"
                )}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
