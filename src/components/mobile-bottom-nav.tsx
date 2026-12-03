"use client";

import Link from 'next/link';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Home, LayoutGrid, ShoppingCart, User, Heart } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useCart } from '@/lib/store/cart-context';
import { useUser } from '@/firebase';

export function MobileBottomNav() {
  const pathname = usePathname() || '';
  const { cartCount } = useCart();
  const { user } = useUser();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    ['/empty-cart-cartoon.jpg', '/empty-wishlist-cartoon.jpg', '/profile-cartoon.jpg'].forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
  }, []);

  const isHiddenRoute =
    pathname.startsWith('/admin') ||
    pathname.startsWith('/shipping') ||
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/signup');

  if (isHiddenRoute) return null;

  const navItems = [
    { label: 'Categories', href: '/collections', icon: LayoutGrid },
    { label: 'Home', href: '/', icon: Home },
    { label: 'Wishlist', href: '/wishlist', icon: Heart },
    { label: 'Cart', href: '/cart', icon: ShoppingCart, count: cartCount },
    { label: 'Account', href: user ? '/account' : '/login', icon: User },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-[100] pointer-events-none px-3 pb-3 pt-5"
    >
      <div className="pointer-events-auto max-w-md mx-auto bg-white rounded-full shadow-[0_12px_34px_rgba(124,58,237,0.16),0_3px_10px_rgba(15,23,42,0.06)] border border-purple-100/70 h-[66px] px-2 flex items-center justify-around relative">
        {navItems.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : item.label === 'Categories'
                ? pathname.startsWith('/collections') || pathname.startsWith('/category') || pathname.startsWith('/shop')
                : pathname.startsWith(item.href);

          const Icon = item.icon;

          return (
            <Link
              key={item.label}
              href={item.href}
              className="relative flex-1 flex flex-col items-center justify-end h-full pb-2 select-none focus:outline-none"
            >
              <motion.div
                whileTap={{ scale: 0.88 }}
                className="relative flex flex-col items-center justify-center w-full"
              >
                {isActive ? (
                  <motion.div
                    layoutId="mobileNavBubble"
                    transition={{ type: 'spring', stiffness: 440, damping: 28 }}
                    className="absolute -top-[34px] w-12 h-12 rounded-full bg-gradient-to-br from-[#9333ea] via-[#7c3aed] to-[#6d28d9] text-[#faf5ff] shadow-[0_8px_20px_rgba(124,58,237,0.42)] ring-[3.5px] ring-white flex items-center justify-center"
                  >
                    <motion.div
                      initial={{ scale: 0.75, rotate: -8 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                      className="relative"
                    >
                      <Icon className="h-[22px] w-[22px]" strokeWidth={2.2} />
                      {item.count !== undefined && item.count > 0 && (
                        <span className="absolute -top-2 -right-2.5 bg-[#ef4444] text-white text-[10px] font-extrabold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center border-2 border-white shadow-sm leading-none">
                          {item.count > 99 ? '99+' : item.count}
                        </span>
                      )}
                    </motion.div>
                  </motion.div>
                ) : (
                  <div className="relative mb-0.5 flex items-center justify-center h-6">
                    <Icon
                      className="h-[21px] w-[21px] text-slate-700 transition-colors"
                      strokeWidth={1.85}
                    />
                    {item.count !== undefined && item.count > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 bg-[#ef4444] text-white text-[10px] font-extrabold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center border-[1.5px] border-white shadow-sm leading-none">
                        {item.count > 99 ? '99+' : item.count}
                      </span>
                    )}
                  </div>
                )}

                <span
                  className={cn(
                    "text-[11px] leading-tight tracking-tight transition-colors",
                    isActive
                      ? "text-[#7c3aed] font-extrabold mt-[22px]"
                      : "text-slate-600 font-medium"
                  )}
                >
                  {item.label}
                </span>

                {isActive && (
                  <motion.div
                    layoutId="mobileNavUnderline"
                    transition={{ type: 'spring', stiffness: 440, damping: 30 }}
                    className="w-5 h-[3px] rounded-full bg-[#7c3aed] mt-0.5"
                  />
                )}
              </motion.div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
