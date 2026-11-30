"use client";

import React, { memo, useEffect, useMemo, useState } from 'react';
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
        "relative overflow-hidden flex items-center bg-sky-50 select-none group/hero touch-pan-y",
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

          <div className="absolute bottom-9 sm:bottom-12 md:bottom-16 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 bg-white/75 backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm border border-white/60">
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
