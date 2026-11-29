"use client";

import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import type { BannerOverlayConfig } from '@/lib/types';

export const BANNER_FONT_OPTIONS = [
  { label: 'Baloo 2 (Playful Studio)', value: '"Baloo 2", cursive, sans-serif' },
  { label: 'Nunito (Clean Rounded)', value: '"Nunito", sans-serif' },
  { label: 'Poppins (Modern Bold)', value: '"Poppins", sans-serif' },
  { label: 'Playfair Display (Luxury Serif)', value: '"Playfair Display", Georgia, serif' },
  { label: 'Montserrat (Editorial Caps)', value: '"Montserrat", sans-serif' },
  { label: 'Oswald (High-Impact Poster)', value: '"Oswald", sans-serif' },
  { label: 'Pacifico (Brush Script)', value: '"Pacifico", cursive' },
  { label: 'Dancing Script (Elegant Cursive)', value: '"Dancing Script", cursive' },
];

export const DEFAULT_BANNER_OVERLAY: BannerOverlayConfig = {
  enabled: false,
  heading: '',
  subtitle: '',
  ctaText: '',
  ctaLink: '/shop',
  fontFamily: BANNER_FONT_OPTIONS[0].value,
  fontWeight: '900',
  italic: false,
  letterSpacing: 0,
  titleSize: 52,
  subtitleSize: 18,
  titleColor: '#ffffff',
  subtitleColor: '#f8fafc',
  glowEnabled: true,
  glowColor: '#a855f7',
  glowIntensity: 18,
  shadowStrength: 10,
  textAlign: 'center',
  verticalAlign: 'center',
  backdropStyle: 'gradient',
  ctaBgColor: '#ffffff',
  ctaTextColor: '#4c1d95',
  ctaGlowColor: '#e879f9',
  ctaBorderRadius: 'pill',
};

export const BANNER_OVERLAY_PRESETS: { name: string; patch: Partial<BannerOverlayConfig> }[] = [
  {
    name: 'Neon Purple Glow',
    patch: {
      titleColor: '#ffffff',
      subtitleColor: '#f3e8ff',
      glowEnabled: true,
      glowColor: '#c026d3',
      glowIntensity: 24,
      shadowStrength: 12,
      backdropStyle: 'gradient',
      ctaBgColor: '#9333ea',
      ctaTextColor: '#ffffff',
      ctaGlowColor: '#e879f9',
    },
  },
  {
    name: 'Golden Festive Glow',
    patch: {
      titleColor: '#fef08a',
      subtitleColor: '#fffbeb',
      glowEnabled: true,
      glowColor: '#f59e0b',
      glowIntensity: 26,
      shadowStrength: 14,
      backdropStyle: 'dark-blur',
      ctaBgColor: '#f59e0b',
      ctaTextColor: '#1e1b4b',
      ctaGlowColor: '#fde047',
    },
  },
  {
    name: 'Pink Magic Sparkle',
    patch: {
      titleColor: '#ffffff',
      subtitleColor: '#fce7f3',
      glowEnabled: true,
      glowColor: '#ec4899',
      glowIntensity: 22,
      shadowStrength: 10,
      backdropStyle: 'gradient',
      ctaBgColor: '#ec4899',
      ctaTextColor: '#ffffff',
      ctaGlowColor: '#f472b6',
    },
  },
  {
    name: 'Clean Crisp Editorial',
    patch: {
      titleColor: '#0f172a',
      subtitleColor: '#334155',
      glowEnabled: false,
      shadowStrength: 0,
      backdropStyle: 'light-blur',
      ctaBgColor: '#5f259f',
      ctaTextColor: '#ffffff',
      ctaGlowColor: '#9333ea',
    },
  },
];

function buildTextShadow(cfg: BannerOverlayConfig, scale: number): string | undefined {
  const shadows: string[] = [];
  const drop = Math.max(0, Number(cfg.shadowStrength ?? 0));
  if (drop > 0) {
    const blur = Math.round(drop * scale);
    shadows.push(`0 2px ${blur}px rgba(0, 0, 0, 0.72)`);
  }
  if (cfg.glowEnabled) {
    const intensity = Math.max(2, Number(cfg.glowIntensity ?? 18)) * scale;
    const color = cfg.glowColor || '#a855f7';
    shadows.push(`0 0 ${Math.round(intensity * 0.45)}px ${color}`);
    shadows.push(`0 0 ${Math.round(intensity)}px ${color}`);
    shadows.push(`0 0 ${Math.round(intensity * 1.85)}px ${color}`);
  }
  return shadows.length > 0 ? shadows.join(', ') : undefined;
}

interface BannerOverlayProps {
  overlay?: BannerOverlayConfig;
  fallbackLink?: string;
  isMobile?: boolean;
  compact?: boolean;
  className?: string;
}

export function BannerOverlay({
  overlay,
  fallbackLink,
  isMobile = false,
  compact = false,
  className,
}: BannerOverlayProps) {
  if (!overlay?.enabled) return null;

  const heading = overlay.heading?.trim() || '';
  const subtitle = overlay.subtitle?.trim() || '';
  const ctaText = overlay.ctaText?.trim() || '';

  if (!heading && !subtitle && !ctaText) return null;

  const scale = compact ? 0.34 : isMobile ? 0.62 : 1;
  const titleFontSize = Math.max(12, Math.round((overlay.titleSize || 52) * scale));
  const subtitleFontSize = Math.max(9, Math.round((overlay.subtitleSize || 18) * scale));
  const letterSpacing = `${((overlay.letterSpacing || 0) * scale).toFixed(1)}px`;
  const textShadow = buildTextShadow(overlay, scale);

  const align = overlay.textAlign || 'center';
  const vAlign = overlay.verticalAlign || 'center';
  const backdrop = overlay.backdropStyle || 'none';

  const horizontalClass =
    align === 'left'
      ? 'items-start text-left'
      : align === 'right'
        ? 'items-end text-right'
        : 'items-center text-center';

  const verticalClass =
    vAlign === 'top'
      ? 'justify-start pt-6 sm:pt-12'
      : vAlign === 'bottom'
        ? 'justify-end pb-10 sm:pb-16'
        : 'justify-center';

  const containerPadding = compact ? 'p-3' : isMobile ? 'px-5 py-8' : 'px-8 md:px-16 py-12';

  const ctaRadiusClass =
    overlay.ctaBorderRadius === 'square'
      ? 'rounded-none'
      : overlay.ctaBorderRadius === 'rounded'
        ? compact ? 'rounded-md' : 'rounded-xl'
        : 'rounded-full';

  const targetHref = (overlay.ctaLink && overlay.ctaLink.trim()) || fallbackLink || '/shop';

  const cardSurfaceClass =
    backdrop === 'dark-blur'
      ? 'bg-slate-950/55 backdrop-blur-md border border-white/15 shadow-2xl'
      : backdrop === 'light-blur'
        ? 'bg-white/75 backdrop-blur-md border border-white/80 shadow-xl'
        : '';

  const textStyle: React.CSSProperties = {
    fontFamily: overlay.fontFamily || BANNER_FONT_OPTIONS[0].value,
    fontStyle: overlay.italic ? 'italic' : 'normal',
    letterSpacing,
    textShadow,
  };

  return (
    <div
      className={cn(
        'absolute inset-0 z-[25] flex flex-col pointer-events-none',
        verticalClass,
        horizontalClass,
        containerPadding,
        backdrop === 'gradient' &&
          (vAlign === 'top'
            ? 'bg-gradient-to-b from-black/55 via-black/20 to-transparent'
            : vAlign === 'bottom'
              ? 'bg-gradient-to-t from-black/65 via-black/25 to-transparent'
              : 'bg-black/30'),
        className
      )}
    >
      <div
        className={cn(
          'flex flex-col gap-1.5 sm:gap-3 transition-all',
          compact ? 'max-w-[92%]' : 'max-w-3xl',
          horizontalClass,
          cardSurfaceClass && (compact ? 'p-2.5 rounded-xl' : 'px-6 py-5 sm:px-8 sm:py-6 rounded-3xl'),
          cardSurfaceClass
        )}
      >
        {heading && (
          <h2
            style={{
              ...textStyle,
              fontSize: `${titleFontSize}px`,
              fontWeight: overlay.fontWeight || '900',
              color: overlay.titleColor || '#ffffff',
              lineHeight: 1.12,
            }}
          >
            {heading}
          </h2>
        )}

        {subtitle && (
          <p
            style={{
              ...textStyle,
              fontSize: `${subtitleFontSize}px`,
              fontWeight: overlay.fontWeight === '900' ? '700' : '500',
              color: overlay.subtitleColor || '#f8fafc',
              lineHeight: 1.35,
            }}
          >
            {subtitle}
          </p>
        )}

        {ctaText && (
          compact ? (
            <span
              style={{
                fontFamily: overlay.fontFamily || BANNER_FONT_OPTIONS[0].value,
                backgroundColor: overlay.ctaBgColor || '#ffffff',
                color: overlay.ctaTextColor || '#4c1d95',
                boxShadow: overlay.ctaGlowColor
                  ? `0 0 12px ${overlay.ctaGlowColor}, 0 2px 6px rgba(0,0,0,0.25)`
                  : '0 2px 6px rgba(0,0,0,0.2)',
              }}
              className={cn(
                'inline-flex items-center justify-center font-black uppercase tracking-wider px-3 py-1 text-[8px] mt-1',
                ctaRadiusClass
              )}
            >
              {ctaText}
            </span>
          ) : (
            <Link
              href={targetHref}
              onClick={(e) => e.stopPropagation()}
              style={{
                fontFamily: overlay.fontFamily || BANNER_FONT_OPTIONS[0].value,
                backgroundColor: overlay.ctaBgColor || '#ffffff',
                color: overlay.ctaTextColor || '#4c1d95',
                boxShadow: overlay.ctaGlowColor
                  ? `0 0 22px ${overlay.ctaGlowColor}, 0 8px 20px rgba(0,0,0,0.22)`
                  : '0 8px 20px rgba(0,0,0,0.18)',
              }}
              className={cn(
                'pointer-events-auto relative z-30 inline-flex items-center justify-center font-black uppercase tracking-widest mt-1 sm:mt-2 transition-transform hover:scale-105 active:scale-95',
                isMobile ? 'px-5 py-2.5 text-[11px]' : 'px-7 py-3.5 text-xs sm:text-sm',
                ctaRadiusClass
              )}
            >
              {ctaText}
            </Link>
          )
        )}
      </div>
    </div>
  );
}
