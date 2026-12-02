'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Heart, X, ArrowRight, Sparkles, ShoppingCart } from 'lucide-react';
import { useCart } from '@/lib/store/cart-context';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where, limit } from 'firebase/firestore';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * @fileOverview Premium Wishlist & Cart Engagement System.
 * Naturally encourages conversion based on smart user behavior triggers.
 */
export function EngagementSystem() {
  const pathname = usePathname();
  const { cart, subtotal, cartCount } = useCart();
  const { user } = useUser();
  const db = useFirestore();

  // Wishlist fetching (Safe check for existence)
  const wishlistQuery = useMemo(() => {
    if (!db || !user) return null;
    return query(collection(db, 'wishlist'), where('userId', '==', user.uid), limit(3));
  }, [db, user]);
  
  const { data: wishlistItems } = useCollection<any>(wishlistQuery);

  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  // Prevention logic: Don't show on distraction-free or core action pages
  const isIgnoredPage = useMemo(() => {
    const ignored = ['/checkout', '/login', '/signup', '/admin', '/cart', '/success', '/failure'];
    return ignored.some(p => pathname.startsWith(p));
  }, [pathname]);

  useEffect(() => {
    if (isIgnoredPage || isDismissed) {
      setIsVisible(false);
      return;
    }

    // Persist dismissal for the current session
    const dismissedSession = sessionStorage.getItem('engagement_dismissed');
    if (dismissedSession) {
      setIsDismissed(true);
      return;
    }

    const showEngagement = () => {
      // Logic: Only show if there's actually something to show
      const hasCart = cart.length > 0;
      const hasWish = wishlistItems && wishlistItems.length > 0;
      
      if ((hasCart || hasWish) && !isVisible) {
        setIsVisible(true);
      }
    };

    // Trigger 1: Scroll Depth (> 50%)
    const handleScroll = () => {
      const scrolled = window.scrollY;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (total > 0 && scrolled / total > 0.5) showEngagement();
    };

    // Trigger 2: Inactivity (User stops interacting for 45s)
    let inactivityTimer: NodeJS.Timeout;
    const resetInactivity = () => {
      clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(showEngagement, 45000);
    };

    // Trigger 3: Exit Intent (Mouse moves out of viewport top)
    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 0) showEngagement();
    };

    // Trigger 4: Session Revisit / Delayed Appearance
    const initialTimer = setTimeout(showEngagement, 20000); // 20s initial wait

    window.addEventListener('scroll', handleScroll);
    window.addEventListener('mousemove', resetInactivity);
    window.addEventListener('keydown', resetInactivity);
    document.addEventListener('mouseleave', handleMouseLeave);
    resetInactivity();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('mousemove', resetInactivity);
      window.removeEventListener('keydown', resetInactivity);
      document.removeEventListener('mouseleave', handleMouseLeave);
      clearTimeout(inactivityTimer);
      clearTimeout(initialTimer);
    };
  }, [isIgnoredPage, isDismissed, cart.length, wishlistItems, isVisible, pathname]);

  const handleDismiss = () => {
    setIsVisible(false);
    setIsDismissed(true);
    sessionStorage.setItem('engagement_dismissed', 'true');
  };

  const hasCartItems = cart.length > 0;
  const hasWishlistItems = wishlistItems && wishlistItems.length > 0;

  if (isIgnoredPage || !isVisible || (!hasCartItems && !hasWishlistItems)) return null;

  // Decision: Show Cart Engagement if items exist, fallback to Wishlist
  const displayType = hasCartItems ? 'cart' : 'wishlist';
  const displayItems = hasCartItems ? cart.slice(0, 3) : (wishlistItems || []).slice(0, 3);
  const totalValue = hasCartItems ? subtotal : displayItems.reduce((acc: number, curr: any) => acc + (curr.price || 0), 0);
  const count = hasCartItems ? cartCount : (wishlistItems?.length || 0);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: 100, opacity: 0, scale: 0.9 }}
        animate={{ x: 0, opacity: 1, scale: 1 }}
        exit={{ x: 80, opacity: 0, scale: 0.94 }}
        transition={{ type: 'spring', damping: 24, stiffness: 160 }}
        className="fixed bottom-[78px] left-3 right-3 sm:left-auto sm:right-4 lg:bottom-6 lg:right-24 z-[120] sm:w-[300px]"
      >
        <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-[0_14px_34px_rgba(15,23,42,0.14)] border border-slate-200/90 overflow-hidden relative">
          {/* Thin Official Top Accent */}
          <div
            className={cn(
              "h-1 w-full",
              displayType === 'cart' ? "bg-sky-600" : "bg-rose-500"
            )}
          />

          {/* Compact Close Button */}
          <button
            type="button"
            onClick={handleDismiss}
            className="absolute top-2.5 right-2.5 z-10 w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors cursor-pointer"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>

          <div className="p-3 sm:p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 pr-6">
              <span
                className={cn(
                  "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider border",
                  displayType === 'cart'
                    ? "bg-sky-50 text-sky-700 border-sky-200"
                    : "bg-rose-50 text-rose-700 border-rose-200"
                )}
              >
                {displayType === 'cart' ? <ShoppingCart className="h-2.5 w-2.5" /> : <Heart className="h-2.5 w-2.5" />}
                <span>{displayType === 'cart' ? 'Bag Ready' : 'Wishlist Saved'}</span>
              </span>
              <span className="text-[11px] font-bold text-slate-500 truncate">
                {displayType === 'cart' ? 'Ready for checkout' : 'Complete your gift pick'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2.5">
              <Link
                href={displayType === 'cart' ? '/cart' : '/wishlist'}
                onClick={handleDismiss}
                className="flex items-center gap-2.5 min-w-0 flex-1 group"
              >
                <div className="flex -space-x-2.5 shrink-0">
                  {displayItems.slice(0, 2).map((item: any, i: number) => (
                    <div
                      key={i}
                      className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-2 border-white bg-slate-50 overflow-hidden shadow-sm"
                    >
                      <Image
                        src={item.image}
                        alt="Saved item"
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                  ))}
                  {count > 2 && (
                    <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-2 border-white bg-slate-900 flex items-center justify-center text-[10px] font-black text-white shadow-sm">
                      +{count - 2}
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider leading-none">
                    {count} {count === 1 ? 'item' : 'items'}
                  </p>
                  <p className="text-sm sm:text-[15px] font-black text-slate-900 leading-tight mt-0.5">
                    ₹{totalValue.toLocaleString()}
                  </p>
                </div>
              </Link>

              <Button
                asChild
                size="sm"
                className={cn(
                  "h-8 sm:h-9 px-3 sm:px-3.5 rounded-xl text-white font-bold text-[11px] uppercase tracking-wider shrink-0 shadow-sm transition-all active:scale-95",
                  displayType === 'cart' ? "bg-slate-900 hover:bg-slate-800" : "bg-rose-500 hover:bg-rose-600"
                )}
              >
                <Link href={displayType === 'cart' ? '/cart' : '/wishlist'} onClick={handleDismiss}>
                  <span className="inline-flex items-center gap-1">
                    {displayType === 'cart' ? 'Checkout' : 'View'}
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
