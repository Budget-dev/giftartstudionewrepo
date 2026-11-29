"use client";

import React, { memo, useState, useEffect, useMemo, useCallback } from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { getOptimizedImageUrl, getImageTransformStyle } from '@/lib/image-optimizer';
import { HeroTornPaper } from '@/components/ui/hero-torn-paper';
import { BannerOverlay } from '@/components/ui/banner-overlay';

interface HeroProps {
  cms?: any;
  isMobile?: boolean;
}

const DEFAULT_DESKTOP_BANNER = {
  id: 'default-desktop',
  placement: 'hero',
  imageUrl: "https://rohanwakkar.sirv.com/main-home-banner-website-design-home-page.png",
  linkUrl: "/shop/new/best-sellers",
  order: 1,
  active: true,
  tornPaperBottom: true,
};

const DEFAULT_MOBILE_BANNER = {
  id: 'default-mobile',
  placement: 'hero',
  mobileImageUrl: "https://rohanwakkar.sirv.com/WhatsApp%20Image%202026-06-20%20at%206.03.34%20PM.jpeg",
  linkUrl: "/shop/new/best-sellers",
  order: 1,
  active: true,
  tornPaperBottom: true,
};

export const Hero = memo(({ cms, isMobile: forcedIsMobile }: HeroProps) => {
  const db = useFirestore();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean | null>(
    forcedIsMobile !== undefined ? !forcedIsMobile : null
  );

  useEffect(() => {
    if (forcedIsMobile !== undefined) {
      setIsDesktopViewport(!forcedIsMobile);
      return;
    }
    const mq = window.matchMedia('(min-width: 768px)');
    const update = () => setIsDesktopViewport(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [forcedIsMobile]);

  const bannersQuery = useMemo(() => {
    if (!db) return null;
    return query(collection(db, 'banners'), orderBy('order', 'asc'));
  }, [db]);

  const { data: rawBanners } = useCollection<any>(bannersQuery, cms ? undefined : 'home_banners');

  // Strictly separate 16:9 desktop banners from 9:16 mobile banners.
  // Mobile NEVER uses the 16:9 desktop imageUrl.
  const activeBanners = useMemo(() => {
    if (cms) {
      return [cms];
    }
    if (isDesktopViewport === null) return [];

    const heroList = (rawBanners || [])
      .filter((b) => (b.placement || 'hero') === 'hero' && b.active !== false)
      .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));

    if (isDesktopViewport) {
      const desktopOnly = heroList.filter((b) => b.imageUrl && b.imageUrl.trim().length > 0);
      if (desktopOnly.length > 0) return desktopOnly;
      return [DEFAULT_DESKTOP_BANNER];
    } else {
      const mobileOnly = heroList.filter(
        (b) =>
          b.mobileImageUrl &&
          b.mobileImageUrl.trim().length > 0 &&
          b.mobileImageUrl.trim() !== (b.imageUrl || '').trim()
      );
      if (mobileOnly.length > 0) return mobileOnly;
      return [DEFAULT_MOBILE_BANNER];
    }
  }, [cms, rawBanners, isDesktopViewport]);

  useEffect(() => {
    if (activeBanners.length > 0 && currentIndex >= activeBanners.length) {
      setCurrentIndex(0);
    }
  }, [activeBanners.length, currentIndex]);

  useEffect(() => {
    if (activeBanners.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeBanners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [activeBanners.length, isPaused, currentIndex]);

  const handlePrev = useCallback((e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setCurrentIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length);
  }, [activeBanners.length]);

  const handleNext = useCallback((e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setCurrentIndex((prev) => (prev + 1) % activeBanners.length);
  }, [activeBanners.length]);

  // Pre-hydration responsive placeholder prevents mobile from fetching desktop banners
  if (isDesktopViewport === null || activeBanners.length === 0) {
    return (
      <section className="relative overflow-hidden w-full aspect-[9/16] md:aspect-[16/9] bg-sky-50">
        <HeroTornPaper className="absolute -bottom-[1px] left-0 right-0 z-30" />
      </section>
    );
  }

  const currentBanner = activeBanners[currentIndex] || activeBanners[0];
  const isMobileView = !isDesktopViewport;
  const activeStyle = isMobileView ? currentBanner.mobileStyle : currentBanner.desktopStyle;
  const transformStyle = getImageTransformStyle(
    isMobileView
      ? (currentBanner.mobileTransform || currentBanner.desktopTransform)
      : currentBanner.desktopTransform
  );

  const imgSrc = isMobileView ? currentBanner.mobileImageUrl : currentBanner.imageUrl;

  const hasCustomStyle = Boolean(
    activeStyle && (
      activeStyle.heightMode === 'custom' ||
      activeStyle.widthMode === 'contained' ||
      activeStyle.objectFit ||
      activeStyle.paddingTop !== undefined ||
      activeStyle.paddingBottom !== undefined ||
      activeStyle.paddingX !== undefined ||
      activeStyle.bgColor
    )
  );

  const sectionStyle: React.CSSProperties = hasCustomStyle ? {
    backgroundColor: activeStyle?.bgColor || '#f0f9ff',
    paddingTop: activeStyle?.paddingTop !== undefined ? `${activeStyle.paddingTop}px` : undefined,
    paddingBottom: activeStyle?.paddingBottom !== undefined ? `${activeStyle.paddingBottom}px` : undefined,
    paddingLeft: activeStyle?.paddingX !== undefined ? `${activeStyle.paddingX}px` : undefined,
    paddingRight: activeStyle?.paddingX !== undefined ? `${activeStyle.paddingX}px` : undefined,
    height: activeStyle?.heightMode === 'custom' && activeStyle?.heightPx ? `${activeStyle.heightPx}px` : undefined,
  } : {};

  const fitClass = activeStyle?.objectFit === 'contain'
    ? 'object-contain'
    : activeStyle?.objectFit === 'fill'
      ? 'object-fill'
      : 'object-cover';

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
      style={sectionStyle}
      className={cn(
        "relative overflow-hidden flex items-center bg-sky-50 transition-all duration-700 select-none group/hero",
        activeStyle?.widthMode === 'contained' ? "max-w-7xl mx-auto rounded-3xl my-4" : "w-full",
        activeStyle?.heightMode === 'custom'
          ? "min-h-0"
          : isMobileView
            ? "aspect-[9/16]"
            : "aspect-[16/9]"
      )}
    >
      <AnimatePresence initial={false} mode="wait">
        <motion.div
          key={`slide-${isMobileView ? 'mob' : 'desk'}-${currentBanner.id || currentIndex}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.65, ease: "easeInOut" }}
          style={hasCustomStyle ? {
            paddingTop: activeStyle?.paddingTop ? `${activeStyle.paddingTop}px` : undefined,
            paddingBottom: activeStyle?.paddingBottom ? `${activeStyle.paddingBottom}px` : undefined,
            paddingLeft: activeStyle?.paddingX ? `${activeStyle.paddingX}px` : undefined,
            paddingRight: activeStyle?.paddingX ? `${activeStyle.paddingX}px` : undefined,
          } : undefined}
          className="absolute inset-0 z-10 overflow-hidden"
        >
          <img
            src={getOptimizedImageUrl(imgSrc, isMobileView ? 900 : 1600, 84)}
            alt={currentBanner.title || currentBanner.heading || 'GiftArtStudio Banner'}
            fetchPriority="high"
            loading="eager"
            decoding="async"
            style={{
              ...transformStyle,
              ...(activeStyle?.objectPosition ? { objectPosition: activeStyle.objectPosition } : {}),
            }}
            className={cn(
              "w-full h-full",
              fitClass,
              !activeStyle?.objectPosition && "object-center"
            )}
          />
        </motion.div>
      </AnimatePresence>

      {/* Fixed Realistic Torn-Paper Bottom Edge Template */}
      {currentBanner.tornPaperBottom !== false && (
        <HeroTornPaper className="absolute -bottom-[1px] left-0 right-0 z-30" />
      )}

      {/* Optional Clickable Full-Banner Link */}
      {currentBanner.linkUrl && (
        <Link
          href={currentBanner.linkUrl}
          className="absolute inset-0 z-20 cursor-pointer"
          aria-label={currentBanner.title || "Explore banner"}
        />
      )}

      {/* Optional Admin-Configured Text, Subtitle & CTA Overlay */}
      <BannerOverlay
        overlay={currentBanner.overlay}
        fallbackLink={currentBanner.linkUrl}
        isMobile={isMobileView}
      />

      {/* Left/Right Controls when multiple slides exist */}
      {activeBanners.length > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous Banner"
            className="absolute left-3 md:left-6 top-1/2 -translate-y-1/2 z-40 w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/85 hover:bg-white text-slate-800 shadow-lg border border-slate-200 flex items-center justify-center opacity-85 md:opacity-0 group-hover/hero:opacity-100 transition-all hover:scale-105 active:scale-95"
          >
            <ChevronLeft className="w-5 h-5 md:w-6 md:h-6" />
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next Banner"
            className="absolute right-3 md:right-6 top-1/2 -translate-y-1/2 z-40 w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/85 hover:bg-white text-slate-800 shadow-lg border border-slate-200 flex items-center justify-center opacity-85 md:opacity-0 group-hover/hero:opacity-100 transition-all hover:scale-105 active:scale-95"
          >
            <ChevronRight className="w-5 h-5 md:w-6 md:h-6" />
          </button>

          <div className="absolute bottom-9 sm:bottom-12 md:bottom-16 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 bg-white/75 backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm border border-white/60">
            {activeBanners.map((b, idx) => (
              <button
                key={b.id || idx}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCurrentIndex(idx);
                }}
                aria-label={`Go to banner ${idx + 1}`}
                className={cn(
                  "h-2 rounded-full transition-all duration-300",
                  currentIndex === idx ? "w-6 bg-purple-600" : "w-2 bg-slate-400/60 hover:bg-slate-600"
                )}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
});

Hero.displayName = 'Hero';
