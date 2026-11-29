"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, LayoutGrid, ShoppingBag, User, Heart, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCart } from '@/lib/store/cart-context';
import { useUser } from '@/firebase';

export function MobileBottomNav() {
  const pathname = usePathname() || '';
  const { cartCount, total } = useCart();
  const { user } = useUser();

  const isHiddenRoute =
    pathname.startsWith('/admin') ||
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/cart') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/signup');

  if (isHiddenRoute) return null;

  // When items are in the cart, replace default nav & Buy Now bar with Cart Product List (left) + Checkout (right)
  if (cartCount > 0) {
    return (
      <div className="fixed bottom-0 left-0 right-0 z-[100] bg-white/95 backdrop-blur-md border-t border-purple-200 shadow-[0_-10px_35px_rgba(95,37,159,0.12)] px-4 py-3 pb-safe">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <Link
            href="/cart"
            className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-purple-50 hover:bg-purple-100 border border-purple-200 transition-all group min-w-0"
          >
            <div className="relative w-9 h-9 rounded-xl bg-[#5f259f] text-white flex items-center justify-center shrink-0 shadow-sm">
              <ShoppingBag className="w-4 h-4" />
              <span className="absolute -top-1.5 -right-1.5 bg-[#FF6B95] text-white text-[10px] font-black min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center border border-white">
                {cartCount}
              </span>
            </div>
            <div className="min-w-0 leading-tight">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-purple-700">
                View Cart ({cartCount} {cartCount === 1 ? 'Item' : 'Items'})
              </p>
              <p className="text-sm font-black text-slate-900 truncate">
                ₹{total.toLocaleString()} <span className="text-[10px] font-semibold text-slate-500">• Product List</span>
              </p>
            </div>
          </Link>

          <Link
            href="/checkout"
            className="px-6 sm:px-8 h-12 rounded-2xl bg-gradient-to-r from-[#5f259f] via-[#7c3aed] to-[#ec4899] hover:from-[#4a1b7e] hover:to-[#db2777] text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg shadow-purple-500/25 flex items-center justify-center gap-2 shrink-0 active:scale-[0.98] transition-all"
          >
            <span>Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  // On product pages with an empty cart, let ProductDetails' Sticky Buy Now Bar occupy the bottom slot
  if (pathname.startsWith('/product')) {
    return null;
  }

  const navItems = [
    { label: 'Home', href: '/', icon: Home },
    { label: 'Categories', href: '/collections', icon: LayoutGrid },
    { label: 'Wishlist', href: '/wishlist', icon: Heart },
    { label: 'Cart', href: '/cart', icon: ShoppingBag, count: cartCount },
    { label: 'Account', href: user ? '/account' : '/login', icon: User },
  ];

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-[100] bg-white border-t border-slate-100 shadow-[0_-8px_30px_rgba(0,0,0,0.06)] h-[72px]">
      <div className="flex justify-around items-center h-full max-w-md mx-auto px-2">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));

          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 transition-all duration-300",
                isActive ? "text-[#B57CFF]" : "text-slate-400"
              )}
            >
              <div className="relative">
                <item.icon className={cn("h-6 w-6", isActive && "fill-[#B57CFF]/10")} strokeWidth={isActive ? 2.5 : 2} />
                {item.count !== undefined && item.count > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 bg-[#FF6B95] text-white text-[9px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center border border-white shadow-sm">
                    {item.count}
                  </span>
                )}
              </div>
              <span className={cn(
                "text-[10px] font-bold tracking-tight",
                isActive ? "font-black" : "font-medium"
              )}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
