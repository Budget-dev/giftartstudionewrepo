'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Gift } from 'lucide-react';

/** Top GiftArtStudio sky-blue gift badge + wordmark */
export function AuthBrandHeader() {
  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: 'easeOut' }}
      className="mb-1.5"
    >
      <Link href="/" className="inline-flex items-center gap-2.5 group">
        <div className="relative w-11 h-11 rounded-[13px] bg-gradient-to-br from-[#27b5fb] via-[#0c94eb] to-[#0284c7] flex items-center justify-center shadow-[0_6px_16px_rgba(14,165,233,0.35),inset_0_1.5px_2px_rgba(255,255,255,0.55)] group-hover:scale-105 transition-transform">
          <Gift className="w-[23px] h-[23px] text-white" strokeWidth={2.2} />
          <motion.svg
            animate={{ scale: [0.85, 1.25, 0.85], rotate: [0, 18, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            width="14"
            height="14"
            viewBox="0 0 20 20"
            className="absolute -top-1.5 -right-1.5"
          >
            <path
              d="M10 0L12.6 7.4L20 10L12.6 12.6L10 20L7.4 12.6L0 10L7.4 7.4L10 0Z"
              fill="#FFD43B"
            />
          </motion.svg>
        </div>
        <div className="flex flex-col leading-none text-left">
          <span
            className="text-[22px] sm:text-[24px] font-extrabold tracking-tight text-[#24134d]"
            style={{ fontFamily: "'Baloo 2', cursive, sans-serif" }}
          >
            GiftArtStudio
          </span>
          <span className="text-[9.5px] font-extrabold tracking-[0.26em] text-[#45277a] uppercase mt-0.5">
            MAGICAL GIFTS
          </span>
        </div>
      </Link>
    </motion.div>
  );
}

/** Playful 3D-shaded puffy yellow star ornament */
export function StarSticker({
  size = 24,
  className = '',
  delay = 0,
}: {
  size?: number;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      aria-hidden
      animate={{
        y: [0, -6, 0],
        rotate: [-8, 8, -8],
        scale: [0.94, 1.08, 0.94],
      }}
      transition={{
        duration: 3.4,
        repeat: Infinity,
        ease: 'easeInOut',
        delay,
      }}
      className={`pointer-events-none select-none ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        className="drop-shadow-[0_4px_6px_rgba(245,158,11,0.28)]"
      >
        <defs>
          <radialGradient id="authStarGoldGrad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFF08A" />
            <stop offset="55%" stopColor="#FFD43B" />
            <stop offset="100%" stopColor="#F59F00" />
          </radialGradient>
        </defs>
        <path
          d="M18 3.2c1.1 0 2.1.6 2.6 1.6l3 6.2 6.8 1c1.1.2 2 1 2.3 2 .3 1.1 0 2.2-.8 2.9l-4.9 4.8 1.2 6.8c.2 1.1-.3 2.2-1.2 2.9-.9.6-2.1.7-3.1.2L18 28.4l-6.1 3.2c-1 .5-2.2.4-3.1-.2-.9-.7-1.4-1.8-1.2-2.9l1.2-6.8-4.9-4.8c-.8-.7-1.1-1.8-.8-2.9.3-1 1.2-1.8 2.3-2l6.8-1 3-6.2c.5-1 1.5-1.6 2.8-1.6z"
          fill="url(#authStarGoldGrad)"
        />
        <ellipse
          cx="14.5"
          cy="11.5"
          rx="2.6"
          ry="1.3"
          transform="rotate(-25 14.5 11.5)"
          fill="#FFFBEB"
          fillOpacity="0.65"
        />
      </svg>
    </motion.div>
  );
}

/** Playful 3D puffy pink heart ornament */
export function HeartSticker({
  size = 22,
  className = '',
  delay = 0,
}: {
  size?: number;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      aria-hidden
      animate={{
        y: [0, -8, 0],
        rotate: [-6, 6, -6],
        scale: [0.96, 1.06, 0.96],
      }}
      transition={{
        duration: 3.8,
        repeat: Infinity,
        ease: 'easeInOut',
        delay,
      }}
      className={`pointer-events-none select-none ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        className="drop-shadow-[0_4px_8px_rgba(236,72,153,0.3)]"
      >
        <defs>
          <radialGradient id="authHeartPinkGrad" cx="35%" cy="28%" r="75%">
            <stop offset="0%" stopColor="#FF9EC9" />
            <stop offset="55%" stopColor="#FF5CA8" />
            <stop offset="100%" stopColor="#DB2777" />
          </radialGradient>
        </defs>
        <path
          d="M18 31.2c-.8 0-1.6-.3-2.2-.8C8.3 24.4 4 19.3 4 13.4 4 8.6 7.8 5 12.4 5c2.5 0 4.5 1.1 5.6 2.8C19.1 6.1 21.1 5 23.6 5 28.2 5 32 8.6 32 13.4c0 5.9-4.3 11-11.8 17-.6.5-1.4.8-2.2.8z"
          fill="url(#authHeartPinkGrad)"
        />
        <ellipse
          cx="11.2"
          cy="11.3"
          rx="2.6"
          ry="1.4"
          transform="rotate(-32 11.2 11.3)"
          fill="#FFF1F7"
          fillOpacity="0.6"
        />
      </svg>
    </motion.div>
  );
}

/** Cute hand-drawn purple outline heart */
export function HandDrawnHeart({ size = 18, className = '' }: { size?: number; className?: string }) {
  return (
    <motion.svg
      animate={{ scale: [1, 1.18, 1] }}
      transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
      width={size}
      height={size}
      viewBox="0 0 24 22"
      fill="none"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M12 20S3 14.3 3 7.8C3 4.8 5.3 2.5 8.1 2.5c1.7 0 3.2.9 3.9 2.2.7-1.3 2.2-2.2 3.9-2.2 2.8 0 5.1 2.3 5.1 5.3C21 14.3 12 20 12 20z"
        stroke="#5b2ec4"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </motion.svg>
  );
}

/** 3D curling celebration ribbon confetti */
export function RibbonSwirl({
  color = 'cyan',
  className = '',
  delay = 0,
}: {
  color?: 'cyan' | 'pink' | 'purple';
  className?: string;
  delay?: number;
}) {
  const palette = {
    cyan: ['#67E8F9', '#06B6D4'],
    pink: ['#F9A8D4', '#EC4899'],
    purple: ['#C4B5FD', '#8B5CF6'],
  }[color];

  return (
    <motion.div
      aria-hidden
      animate={{
        y: [0, -7, 0],
        rotate: [-10, 12, -10],
      }}
      transition={{
        duration: 4.2,
        repeat: Infinity,
        ease: 'easeInOut',
        delay,
      }}
      className={`pointer-events-none select-none ${className}`}
    >
      <svg
        width="26"
        height="34"
        viewBox="0 0 28 36"
        fill="none"
        className="drop-shadow-[0_3px_5px_rgba(91,33,182,0.18)]"
      >
        <path
          d="M9 3c6.5 2.5 9.2 7.5 3.8 11.5-5 3.7-2.2 8.5 4.8 11 4.5 1.6 5.2 5.2 1.8 7.5"
          stroke={palette[1]}
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        <path
          d="M9 3c6.5 2.5 9.2 7.5 3.8 11.5-5 3.7-2.2 8.5 4.8 11 4.5 1.6 5.2 5.2 1.8 7.5"
          stroke={palette[0]}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </motion.div>
  );
}

/** Radial golden comic burst rays for hero titles */
export function HeadingRays({ side, delay = 0 }: { side: 'left' | 'right'; delay?: number }) {
  return (
    <motion.svg
      aria-hidden
      animate={{ scale: [0.92, 1.08, 0.92], opacity: [0.85, 1, 0.85] }}
      transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay }}
      width="20"
      height="28"
      viewBox="0 0 24 32"
      fill="none"
    >
      {side === 'left' ? (
        <>
          <path d="M18 7L8 2" stroke="#FFD43B" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M16 16L4 16" stroke="#FFD43B" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M18 25L8 30" stroke="#FFD43B" strokeWidth="3.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M6 7L16 2" stroke="#FFD43B" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M8 16L20 16" stroke="#FFD43B" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M6 25L16 30" stroke="#FFD43B" strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}
    </motion.svg>
  );
}

/** Official multi-color Google G badge */
export function GoogleColorIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}
