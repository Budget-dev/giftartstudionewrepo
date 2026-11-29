'use client';

import { cn } from '@/lib/utils';
import TopBar from '@/components/top-bar';

interface HeroTornPaperProps {
  className?: string;
  fillColor?: string;
}

/**
 * Inverted white hand-torn-paper bottom edge using TopBar's smooth organic curve.
 */
export function HeroTornPaper({ className, fillColor = '#ffffff' }: HeroTornPaperProps) {
  return (
    <div
      className={cn(
        'w-full pointer-events-none select-none overflow-hidden leading-none z-30',
        className
      )}
      aria-hidden="true"
    >
      <TopBar
        color={fillColor}
        borderColor="rgba(241, 245, 249, 0.9)"
        viewBox="0 112 1440 51"
        preserveAspectRatio="none"
        className="w-full h-7 sm:h-9 md:h-11 lg:h-14 rotate-180 drop-shadow-[0_4px_8px_rgba(0,0,0,0.08)]"
      />
    </div>
  );
}
