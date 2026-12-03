"use client";

import React, { memo, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Gift, Heart } from 'lucide-react';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, orderBy, where } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { HeroTornPaper } from '@/components/ui/hero-torn-paper';
import {
  BannerSlideStack,
  BannerNavArrows,
  useBannerSlider,
} from '@/components/ui/banner-slide-stack';

interface HeroProps {
  cms?: any;
  isMobile?: boolean;
}

const DEFAULT_DESKTOP_BANNER = {
  id: 'default-desktop',
  placement: 'hero',
  imageUrl: "https://rohanwakkar.sirv.com/Banners/main-home-banner-website-design-home-page.png",
  linkUrl: "/shop/new/best-sellers",
  order: 1,
  active: true,
  tornPaperBottom: true,
};

const DEFAULT_MOBILE_BANNER = {
  id: 'default-mobile',
  placement: 'hero',
  mobileImageUrl: "https://rohanwakkar.sirv.com/Banners/Personalised%20Christmas%20Gift%20Tower.png",
  linkUrl: "/shop/new/best-sellers",
  order: 1,
  active: true,
  tornPaperBottom: true,
};

export const Hero = memo(({ cms, isMobile: forcedIsMobile }: HeroProps) => {
  const db = useFirestore();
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

  const [enableFullBanners, setEnableFullBanners] = useState(false);

  // Fast lightweight query (4KB, no base64 collection/seasonal docs) paints Hero immediately on cold loads
  const fastHeroQuery = useMemo(() => {
    if (!db || cms) return null;
    return query(collection(db, 'banners'), where('placement', '==', 'hero'));
  }, [db, cms]);

  const { data: fastHeroBanners } = useCollection<any>(
    fastHeroQuery,
    cms ? undefined : 'home_hero_fast'
  );

  useEffect(() => {
    if (cms || enableFullBanners) return;
    if (fastHeroBanners !== null) {
      setEnableFullBanners(true);
      return;
    }
    const t = setTimeout(() => setEnableFullBanners(true), 1200);
    return () => clearTimeout(t);
  }, [cms, fastHeroBanners, enableFullBanners]);

  // Full banners listener starts after fast hero arrives (or 1.2s) so heavy base64 blobs never block initial paint
  const fullBannersQuery = useMemo(() => {
    if (!db || cms || !enableFullBanners) return null;
    return query(collection(db, 'banners'), orderBy('order', 'asc'));
  }, [db, cms, enableFullBanners]);

  const { data: rawBanners } = useCollection<any>(
    fullBannersQuery,
    cms ? undefined : 'home_banners'
  );

  // Strictly separate 16:9 desktop banners from 9:16 mobile banners.
  const activeBanners = useMemo(() => {
    if (cms) {
      return [cms];
    }
    if (isDesktopViewport === null) return [];

    // Merge fast hero query + full query (deduped by id) so legacy docs without `placement` also appear cleanly
    const mergedMap = new Map<string, any>();
    (fastHeroBanners || []).forEach((b) => mergedMap.set(b.id, b));
    (rawBanners || []).forEach((b) => mergedMap.set(b.id, b));
    const mergedList = Array.from(mergedMap.values());

    const heroList = mergedList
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
  }, [cms, fastHeroBanners, rawBanners, isDesktopViewport]);

  const {
    currentIndex,
    prevIndex,
    goTo,
    handlePrev,
    handleNext,
    setIsPaused,
    touchHandlers,
  } = useBannerSlider(activeBanners.length, 5000);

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

  const bannerFingerprint = `${currentBanner.id || ''} ${currentBanner.title || ''} ${currentBanner.heading || ''} ${currentBanner.mobileImageUrl || ''} ${currentBanner.imageUrl || ''} ${currentBanner.linkUrl || ''}`.toLowerCase();
  const isChristmasBanner = /christmas|santa|festive|xmas/.test(bannerFingerprint);
  const showCustomMobileCta = isMobileView && !currentBanner.overlay?.enabled;
  const mobileCtaHref = isChristmasBanner
    ? '/shop/new/festive'
    : (currentBanner.linkUrl || '/shop/new/best-sellers');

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

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={touchHandlers.onTouchStart}
      onTouchEnd={touchHandlers.onTouchEnd}
      style={sectionStyle}
      className={cn(
        "relative overflow-hidden flex items-center bg-sky-50 select-none group/hero touch-pan-y mt-[74px] md:mt-0",
        activeStyle?.widthMode === 'contained' ? "max-w-7xl mx-auto rounded-3xl my-4" : "w-full",
        activeStyle?.heightMode === 'custom'
          ? "min-h-0"
          : isMobileView
            ? "aspect-[9/16]"
            : "aspect-[16/9]"
      )}
    >
      <BannerSlideStack
        slides={activeBanners}
        currentIndex={currentIndex}
        prevIndex={prevIndex}
        isMobile={isMobileView}
        desktopWidth={1200}
        mobileWidth={580}
        quality={65}
      />

      {/* Mobile 9:16 Framer-Animated Per-Banner CTAs */}
      {showCustomMobileCta && (
        <div
          className={cn(
            "md:hidden absolute inset-x-4 z-[35] pointer-events-none flex flex-col items-center text-center",
            !isChristmasBanner && currentIndex === 0
              ? "inset-y-0 justify-center pb-12"
              : "bottom-12"
          )}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={`mob-cta-${currentBanner.id || currentIndex}`}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 280, damping: 24 }}
              className="flex flex-col items-center"
            >
              {!isChristmasBanner && currentIndex === 0 ? (
                <div className="flex flex-col items-center gap-3 max-w-[310px]">
                  <motion.span
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08, duration: 0.35 }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-purple-700 border border-purple-200/80 shadow-sm text-[10px] font-black uppercase tracking-[0.14em]"
                  >
                    <Heart className="h-3 w-3 text-pink-500 fill-pink-500" />
                    Handcrafted With Love
                  </motion.span>
                  <motion.h2
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.14, duration: 0.4 }}
                    className="text-[28px] leading-[1.08] font-headline font-black text-[#1E1B4B] tracking-tight drop-shadow-[0_2px_10px_rgba(255,255,255,0.85)]"
                  >
                    Personalised Gifts
                    <span className="block text-[#7C3AED]">Made Magical</span>
                  </motion.h2>
                  <motion.div
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.22, type: 'spring', stiffness: 300, damping: 20 }}
                    whileTap={{ scale: 0.95 }}
                    className="pointer-events-auto pt-1"
                  >
                    <Link
                      href={mobileCtaHref}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#5f259f] via-[#7c3aed] to-[#db2777] text-white text-xs font-extrabold uppercase tracking-wider shadow-[0_10px_25px_rgba(124,58,237,0.38)] border border-white/25"
                    >
                      <span>Shop Best Sellers</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </motion.div>
                </div>
              ) : currentIndex % 2 === 1 ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12, type: 'spring', stiffness: 280, damping: 22 }}
                  whileTap={{ scale: 0.95 }}
                  className="pointer-events-auto"
                >
                  <Link
                    href={mobileCtaHref}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 text-[#3b0764] text-xs font-black uppercase tracking-wider shadow-[0_10px_28px_rgba(251,191,36,0.48)] border border-amber-100"
                  >
                    <Gift className="h-3.5 w-3.5 text-rose-600" />
                    <span>Shop Christmas Gifts</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12, type: 'spring', stiffness: 280, damping: 22 }}
                  whileTap={{ scale: 0.95 }}
                  className="pointer-events-auto"
                >
                  <Link
                    href={mobileCtaHref}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/95 backdrop-blur-md text-[#5f259f] text-xs font-black uppercase tracking-wider shadow-[0_10px_28px_rgba(15,23,42,0.32)] border border-amber-200"
                  >
                    <Gift className="h-3.5 w-3.5 text-pink-600" />
                    <span>Explore Festive Collection</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      {/* Fixed Realistic Torn-Paper Bottom Edge Template */}
      {currentBanner.tornPaperBottom !== false && (
        <HeroTornPaper className="absolute -bottom-[1px] left-0 right-0 z-30" />
      )}

      {/* Bare desktop-only small arrows (no circle) + swipe on mobile */}
      {activeBanners.length > 1 && (
        <>
          <BannerNavArrows
            onPrev={handlePrev}
            onNext={handleNext}
            prevLabel="Previous Banner"
            nextLabel="Next Banner"
          />

          <div className="absolute bottom-4 sm:bottom-8 md:bottom-16 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 bg-white/80 backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm border border-white/60">
            {activeBanners.map((b, idx) => (
              <button
                key={b.id || idx}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  goTo(idx);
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
