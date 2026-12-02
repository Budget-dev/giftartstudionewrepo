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
  const { cart, subtotal, cartCount, isCartOpen, openCart } = useCart();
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

  if (isIgnoredPage || isCartOpen || !isVisible || (!hasCartItems && !hasWishlistItems)) return null;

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
        className="fixed bottom-[78px] left-3 right-3 sm:left-auto sm:right-4 lg:bottom-6 lg:right-24 z-[120] sm:w-auto sm:max-w-[320px]"
      >
        <div className="bg-white/95 backdrop-blur-md rounded-full shadow-[0_10px_28px_rgba(15,23,42,0.14)] border border-slate-200/90 px-2.5 py-1.5 flex items-center justify-between gap-2.5">
          {displayType === 'cart' ? (
            <button
              type="button"
              onClick={() => {
                handleDismiss();
                openCart();
              }}
              className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
            >
              <div className="relative w-8 h-8 rounded-full border border-slate-200 bg-slate-50 overflow-hidden shrink-0">
                <Image
                  src={displayItems[0]?.image}
                  alt="Saved item"
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-black text-slate-900 leading-tight truncate">
                  {count} {count === 1 ? 'item' : 'items'} in Bag • ₹{totalValue.toLocaleString()}
                </p>
                <p className="text-[10px] font-bold text-purple-600 leading-tight">
                  Tap to open bag →
                </p>
              </div>
            </button>
          ) : (
            <Link
              href="/wishlist"
              onClick={handleDismiss}
              className="flex items-center gap-2 min-w-0 flex-1"
            >
              <div className="relative w-8 h-8 rounded-full border border-rose-200 bg-rose-50 overflow-hidden shrink-0 flex items-center justify-center text-rose-500">
                <Heart className="w-4 h-4 fill-rose-500" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-black text-slate-900 leading-tight truncate">
                  {count} {count === 1 ? 'item' : 'items'} in Wishlist • ₹{totalValue.toLocaleString()}
                </p>
                <p className="text-[10px] font-bold text-rose-600 leading-tight">
                  View wishlist →
                </p>
              </div>
            </Link>
          )}

          <button
            type="button"
            onClick={handleDismiss}
            className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors shrink-0 cursor-pointer"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
