'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getOptimizedImageUrl, getImageTransformStyle } from '@/lib/image-optimizer';
import { BannerOverlay } from '@/components/ui/banner-overlay';

/**
 * Shared non-empty banner rotation + mobile swipe hook.
 * Tracks previous slide index so outgoing banner stays visible under incoming crossfade.
 */
export function useBannerSlider(slideCount: number, intervalMs = 5000) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const goTo = useCallback(
    (nextRaw: number | ((prev: number) => number)) => {
      if (slideCount <= 0) return;
      setCurrentIndex((prev) => {
        const computed = typeof nextRaw === 'function' ? nextRaw(prev) : nextRaw;
        const normalized = ((computed % slideCount) + slideCount) % slideCount;
        if (normalized !== prev) {
          setPrevIndex(prev);
        }
        return normalized;
      });
    },
    [slideCount]
  );

  useEffect(() => {
    if (slideCount > 0 && currentIndex >= slideCount) {
      setPrevIndex(0);
      setCurrentIndex(0);
    }
  }, [slideCount, currentIndex]);

  useEffect(() => {
    if (slideCount <= 1 || isPaused) return;
    const timer = setInterval(() => {
      goTo((prev) => prev + 1);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [slideCount, isPaused, intervalMs, goTo]);

  const handlePrev = useCallback(
    (e?: React.MouseEvent) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      goTo((prev) => prev - 1);
    },
    [goTo]
  );

  const handleNext = useCallback(
    (e?: React.MouseEvent) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      goTo((prev) => prev + 1);
    },
    [goTo]
  );

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    setIsPaused(true);
    const t = e.touches[0];
    if (t) {
      touchStartRef.current = { x: t.clientX, y: t.clientY };
    }
  }, []);

  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      setIsPaused(false);
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start || slideCount <= 1) return;
      const t = e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) goTo((prev) => prev + 1);
        else goTo((prev) => prev - 1);
      }
    },
    [slideCount, goTo]
  );

  return {
    currentIndex,
    prevIndex,
    goTo,
    handlePrev,
    handleNext,
    setIsPaused,
    touchHandlers: { onTouchStart, onTouchEnd },
  };
}

export interface BannerSlideItem {
  id?: string;
  title?: string;
  heading?: string;
  imageUrl?: string;
  mobileImageUrl?: string;
  linkUrl?: string;
  desktopTransform?: any;
  mobileTransform?: any;
  desktopStyle?: any;
  mobileStyle?: any;
  overlay?: any;
  [key: string]: any;
}

interface BannerSlideStackProps {
  slides: BannerSlideItem[];
  currentIndex: number;
  prevIndex: number;
  isMobile: boolean;
  desktopWidth?: number;
  mobileWidth?: number;
  quality?: number;
  imageClassName?: string;
  overlayClassName?: string;
  enableOverlay?: boolean;
  forceFullBleed?: boolean;
  onSlideLoaded?: (key: string) => void;
}

/**
 * Renders all banner slides stacked in place with preloading and zero-gap crossfading:
 * the last settled loaded slide stays opaque underneath until the incoming slide has
 * finished decoding, preventing any empty background frame even on slow networks.
 */
export function BannerSlideStack({
  slides,
  currentIndex,
  isMobile,
  desktopWidth = 1200,
  mobileWidth = 580,
  quality = 65,
  imageClassName = 'object-cover object-center',
  overlayClassName,
  enableOverlay = true,
  forceFullBleed = false,
  onSlideLoaded,
}: BannerSlideStackProps) {
  const [loadedKeys, setLoadedKeys] = useState<Record<string, boolean>>({});
  const [settledIdx, setSettledIdx] = useState(0);

  const getSlideKey = useCallback(
    (slide: BannerSlideItem, idx: number) => `${isMobile ? 'mob' : 'desk'}-${slide.id || idx}`,
    [isMobile]
  );

  const markLoaded = useCallback(
    (slideKey: string) => {
      setLoadedKeys((prev) => (prev[slideKey] ? prev : { ...prev, [slideKey]: true }));
      onSlideLoaded?.(slideKey);
    },
    [onSlideLoaded]
  );

  // When target slide is loaded, keep settledIdx underneath during 520ms crossfade before updating
  const targetSlide = slides[currentIndex];
  const targetKey = targetSlide ? getSlideKey(targetSlide, currentIndex) : '';
  const isTargetLoaded = Boolean(targetKey && loadedKeys[targetKey]);

  useEffect(() => {
    if (currentIndex === settledIdx) return;
    if (!isTargetLoaded) return;
    const t = setTimeout(() => {
      setSettledIdx(currentIndex);
    }, 520);
    return () => clearTimeout(t);
  }, [currentIndex, settledIdx, isTargetLoaded]);

  useEffect(() => {
    if (settledIdx >= slides.length) {
      setSettledIdx(0);
    }
  }, [slides.length, settledIdx]);

  useEffect(() => {
    // Warm browser cache for secondary slides in low-kbps optimized format
    if (typeof window === 'undefined' || slides.length <= 1) return;
    slides.forEach((slide, idx) => {
      const slideKey = getSlideKey(slide, idx);
      if (loadedKeys[slideKey]) return;
      const rawSrc = isMobile
        ? slide.mobileImageUrl || slide.imageUrl
        : slide.imageUrl || slide.mobileImageUrl;
      if (!rawSrc) return;
      const optSrc = getOptimizedImageUrl(
        rawSrc,
        isMobile ? mobileWidth : desktopWidth,
        quality
      );
      const preloadImg = new window.Image();
      preloadImg.decoding = 'async';
      preloadImg.onload = () => markLoaded(slideKey);
      preloadImg.src = optSrc;
    });
  }, [slides, isMobile, mobileWidth, desktopWidth, quality, getSlideKey, loadedKeys, markLoaded]);

  return (
    <>
      {slides.map((slide, idx) => {
        const slideKey = getSlideKey(slide, idx);
        const rawSrc = isMobile
          ? slide.mobileImageUrl || slide.imageUrl
          : slide.imageUrl || slide.mobileImageUrl;
        const optSrc = getOptimizedImageUrl(
          rawSrc,
          isMobile ? mobileWidth : desktopWidth,
          quality
        );

        const activeStyle = isMobile ? slide.mobileStyle : slide.desktopStyle;
        const transformStyle = getImageTransformStyle(
          isMobile
            ? slide.mobileTransform || slide.desktopTransform
            : slide.desktopTransform
        );

        const fitClass = forceFullBleed
          ? imageClassName
          : activeStyle?.objectFit === 'contain'
            ? 'object-contain'
            : activeStyle?.objectFit === 'fill'
              ? 'object-fill'
              : imageClassName;

        const isCurrent = idx === currentIndex;
        const isLoaded = Boolean(loadedKeys[slideKey]);
        const isSettledUnderlay = idx === settledIdx;

        // First load renders slide 0 cleanly; transitions never reveal an unloaded slide over settledIdx
        const showTargetNow = isCurrent && (isLoaded || currentIndex === 0 || currentIndex === settledIdx);
        const zClass = isCurrent ? 'z-10' : isSettledUnderlay ? 'z-[8]' : 'z-0 pointer-events-none';
        const opacityClass = showTargetNow || isSettledUnderlay ? 'opacity-100' : 'opacity-0';

        const slideStyle: React.CSSProperties = forceFullBleed
          ? { backgroundColor: 'transparent' }
          : {
              backgroundColor: activeStyle?.bgColor || '#f0f9ff',
              ...(activeStyle?.paddingTop ? { paddingTop: `${activeStyle.paddingTop}px` } : {}),
              ...(activeStyle?.paddingBottom ? { paddingBottom: `${activeStyle.paddingBottom}px` } : {}),
              ...(activeStyle?.paddingX ? { paddingLeft: `${activeStyle.paddingX}px` } : {}),
              ...(activeStyle?.paddingX ? { paddingRight: `${activeStyle.paddingX}px` } : {}),
            };

        return (
          <div
            key={slideKey}
            aria-hidden={!isCurrent}
            style={slideStyle}
            className={cn(
              'absolute inset-0 overflow-hidden transition-opacity duration-500 ease-out',
              zClass,
              opacityClass
            )}
          >
            <img
              ref={(el) => {
                if (el && el.complete && el.naturalWidth > 0 && !isLoaded) {
                  markLoaded(slideKey);
                }
              }}
              src={optSrc}
              alt={slide.title || slide.heading || 'GiftArtStudio Banner'}
              loading="eager"
              fetchPriority={idx === currentIndex || idx === 0 ? 'high' : 'low'}
              decoding="async"
              onLoad={() => markLoaded(slideKey)}
              style={{
                ...transformStyle,
                ...(activeStyle?.objectPosition ? { objectPosition: activeStyle.objectPosition } : {}),
              }}
              className={cn(
                'w-full h-full',
                fitClass,
                !activeStyle?.objectPosition && 'object-center'
              )}
            />

            {slide.linkUrl && isCurrent && (
              <Link
                href={slide.linkUrl}
                className="absolute inset-0 z-[12] cursor-pointer"
                aria-label={slide.title || 'Explore banner'}
              />
            )}

            {enableOverlay && isCurrent && (
              <BannerOverlay
                overlay={slide.overlay}
                fallbackLink={slide.linkUrl}
                isMobile={isMobile}
                className={cn('z-[15]', overlayClassName)}
              />
            )}
          </div>
        );
      })}
    </>
  );
}

interface BannerNavArrowsProps {
  onPrev: (e: React.MouseEvent) => void;
  onNext: (e: React.MouseEvent) => void;
  prevLabel?: string;
  nextLabel?: string;
  groupHoverClass?: string;
}

/**
 * Minimal bare chevron navigation arrows for desktop viewports only.
 * Mobile uses native horizontal touch swipe with zero visual arrows.
 */
export function BannerNavArrows({
  onPrev,
  onNext,
  prevLabel = 'Previous banner',
  nextLabel = 'Next banner',
  groupHoverClass = 'md:opacity-75 md:group-hover/hero:opacity-100',
}: BannerNavArrowsProps) {
  return (
    <>
      <button
        type="button"
        onClick={onPrev}
        aria-label={prevLabel}
        className={cn(
          'hidden md:flex absolute left-3 lg:left-5 top-1/2 -translate-y-1/2 z-40 p-2 text-white/90 hover:text-white transition-all hover:scale-110 active:scale-95 focus:outline-none',
          groupHoverClass
        )}
      >
        <ChevronLeft
          className="w-5 h-5 lg:w-6 lg:h-6 drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]"
          strokeWidth={2.5}
        />
      </button>

      <button
        type="button"
        onClick={onNext}
        aria-label={nextLabel}
        className={cn(
          'hidden md:flex absolute right-3 lg:right-5 top-1/2 -translate-y-1/2 z-40 p-2 text-white/90 hover:text-white transition-all hover:scale-110 active:scale-95 focus:outline-none',
          groupHoverClass
        )}
      >
        <ChevronRight
          className="w-5 h-5 lg:w-6 lg:h-6 drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]"
          strokeWidth={2.5}
        />
      </button>
    </>
  );
}
