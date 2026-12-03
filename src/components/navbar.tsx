"use client";

import { useState, useEffect, memo, useRef, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Menu,
  Gift,
  X,
  Sparkles,
  CircleUser,
  ShoppingBag,
  Home,
  Heart,
  LogOut,
  Settings,
  Search,
  Baby,
  UserCircle,
  Shapes,
  Loader2,
  ArrowRight,
  ChevronRight,
  MessageSquare,
  Palette,
  Briefcase,
  Truck,
  ChevronDown,
  Info,
  BookOpen
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { getOptimizedImageUrl, getImageTransformStyle } from '@/lib/image-optimizer';
import { cacheProduct } from '@/lib/product-cache';
import { useCart } from '@/lib/store/cart-context';
import { useUser, useAuth, useFirestore, useCollection } from '@/firebase';
import { signOut } from 'firebase/auth';
import { collection } from 'firebase/firestore';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { AnnouncementBar } from './announcement-bar';
import TopBar from './top-bar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose
} from "@/components/ui/sheet";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

const NAV_STRUCTURE = [
  {
    label: 'HOME',
    icon: Home,
    type: 'link',
    href: '/'
  },
  {
    label: 'NEW',
    icon: Sparkles,
    type: 'dropdown',
    items: [
      { label: 'New Collection', href: '/shop/new/new-collection' },
      { label: 'New Launch', href: '/shop/new/new-launch' },
      { label: 'Best Sellers', href: '/shop/new/best-sellers' },
      { label: 'Festive', href: '/shop/new/festive' },
    ]
  },
  {
    label: 'PERSONALISED',
    icon: Gift,
    type: 'dropdown',
    items: [
      { label: 'All Personalised', href: '/category/personalized-gifts' },
      { label: 'Mugs', href: '/shop/personalized-gifts/mugs' },
      { label: 'Bottles', href: '/shop/personalized-gifts/bottles' },
      { label: 'Passport Covers', href: '/shop/personalized-gifts/passport-covers' },
      { label: 'Laptop Bags', href: '/shop/personalized-gifts/laptop-bags' },
    ]
  },
  {
    label: 'KIDS',
    icon: Baby,
    type: 'dropdown',
    items: [
      { label: 'All Kids', href: '/category/kids' },
      { label: 'School Bags', href: '/shop/kids/bags' },
      { label: 'Water Bottles', href: '/shop/kids/water-bottles' },
      { label: 'Lunch Boxes', href: '/shop/kids/lunch-boxes' },
      { label: 'Umbrellas', href: '/shop/kids/umbrellas' },
      { label: 'Combos', href: '/shop/kids/combos' },
      { label: 'Stationery', href: '/shop/kids/stationery' },
    ]
  },
  {
    label: 'ADULTS',
    icon: UserCircle,
    type: 'dropdown',
    items: [
      { label: 'All Adults', href: '/category/adults' },
      { label: 'Mens Collection', href: '/shop/adults/mens' },
      { label: 'Womens Collection', href: '/shop/adults/womens' },
      { label: 'Unisex', href: '/shop/adults/unisex' },
    ]
  },
  {
    label: 'ACCESSORIES',
    icon: Shapes,
    type: 'dropdown',
    items: [
      { label: 'All Accessories', href: '/category/accessories' },
      { label: 'Travel Accessories', href: '/shop/accessories/travel-combo' },
      { label: 'Gift Boxes', href: '/shop/accessories/gift-boxes' },
      { label: 'Desk Accessories', href: '/shop/accessories/desk' },
    ]
  },
  {
    label: 'CORPORATE GIFTS',
    icon: Briefcase,
    type: 'link',
    href: '/corporate-gifts'
  },
  {
    label: 'ABOUT US',
    icon: Info,
    type: 'link',
    href: '/about'
  },
  {
    label: 'ART GALLERY',
    icon: Palette,
    type: 'link',
    href: '/art-gallery'
  },
  {
    label: 'BLOG',
    icon: BookOpen,
    type: 'link',
    href: '/blog'
  },
];

const MobileNavItem = ({
  item,
  pathname,
  onNavigate,
}: {
  item: any;
  pathname: string;
  onNavigate: (href: string) => void;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const Icon = item.icon;
  const isActive = item.href && pathname === item.href;

  if (item.type === 'link') {
    return (
      <Link
        href={item.href}
        onClick={(e) => {
          e.preventDefault();
          onNavigate(item.href);
        }}
        className={cn(
          "flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-200",
          isActive
            ? "bg-purple-50 text-purple-700 font-extrabold"
            : "text-slate-700 hover:bg-slate-50 font-semibold"
        )}
      >
        <div className="flex items-center gap-3">
          <div className={cn(
            "w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
            isActive ? "bg-purple-600 text-white shadow-sm" : "bg-slate-100 text-slate-500"
          )}>
            <Icon className="h-4 w-4" strokeWidth={2} />
          </div>
          <span className="text-[13px] tracking-tight">{item.label}</span>
        </div>
        <ChevronRight className={cn("h-4 w-4", isActive ? "text-purple-500" : "text-slate-300")} />
      </Link>
    );
  }

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="w-full">
      <CollapsibleTrigger className={cn(
        "flex items-center justify-between w-full px-3 py-2.5 rounded-xl transition-all duration-200",
        isOpen ? "bg-purple-50/70 text-purple-700 font-extrabold" : "text-slate-700 hover:bg-slate-50 font-semibold"
      )}>
        <div className="flex items-center gap-3">
          <div className={cn(
            "w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
            isOpen ? "bg-purple-600 text-white shadow-sm" : "bg-slate-100 text-slate-500"
          )}>
            <Icon className="h-4 w-4" strokeWidth={2} />
          </div>
          <span className="text-[13px] tracking-tight">{item.label}</span>
        </div>
        <ChevronDown className={cn("h-4 w-4 text-slate-400 transition-transform duration-200", isOpen && "rotate-180 text-purple-600")} />
      </CollapsibleTrigger>
      <CollapsibleContent className="pl-11 pr-2 py-1 space-y-0.5 animate-in fade-in slide-in-from-top-1 duration-200">
        {item.items.map((subItem: any) => (
          <Link
            key={subItem.href}
            href={subItem.href}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(subItem.href);
            }}
            className={cn(
              "block px-3 py-2 rounded-lg text-xs font-semibold transition-all border-l-2",
              pathname === subItem.href
                ? "text-purple-700 bg-purple-50 border-purple-600 font-bold"
                : "text-slate-500 border-slate-200 hover:text-purple-700 hover:border-purple-300 hover:bg-slate-50"
            )}
          >
            {subItem.label}
          </Link>
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
};

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [pathname]);

  const navigateFromSidebar = (href: string) => {
    setIsSidebarOpen(false);
    router.push(href);
  };

  const { cartCount, openCart } = useCart();
  const { user } = useUser();
  const auth = useAuth();
  const db = useFirestore();

  // Only query products when search overlay is opened
  const productsCol = useMemo(() => {
    if (!db || !isSearchOpen) return null;
    return collection(db, 'products');
  }, [db, isSearchOpen]);
  const { data: allProducts, loading: searchLoading } = useCollection<any>(productsCol, 'nav_search_products');

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 60);
    } else {
      setSearchTerm('');
    }
  }, [isSearchOpen]);

  const searchResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q || !allProducts) return [];
    return allProducts
      .filter((p: any) =>
        (p.name || p.title || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.subcategory || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [allProducts, searchTerm]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) return;
    setIsSearchOpen(false);
    router.push(`/shop?search=${encodeURIComponent(q)}`);
  };

  const navItemClass = (href: string) => cn(
    "text-[11px] font-extrabold tracking-[0.07em] uppercase transition-all flex items-center gap-1 whitespace-nowrap py-1.5 px-2 rounded-lg hover:bg-white/45",
    pathname === href ? "text-[#1E1B4B] bg-white/50" : "text-[#2E1065] hover:text-[#4C1D95]"
  );

  return (
    <header className="fixed inset-x-0 top-0 z-[9999] overflow-visible">
      <AnnouncementBar />
      <div className="relative w-full">
        {/* Decorative Torn-Paper TopBar Background */}
        <div className="absolute inset-0 -z-10 w-full h-full pointer-events-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.06)]">
          <TopBar color="#e9c9f2" borderColor="#ffffff" className="w-full h-full" />
        </div>

        <div className="max-w-[1440px] mx-auto w-full flex items-center justify-between h-[72px] sm:h-[76px] md:h-[88px] px-2.5 sm:px-5 lg:px-8 xl:px-10 relative z-10 gap-2 md:gap-4 pb-3 md:pb-2.5">
          
          <div className="lg:hidden shrink-0">
            <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
              <SheetTrigger asChild>
                <button className="p-1.5 -ml-1 text-[#2E1065] hover:text-purple-700 transition-colors focus:outline-none" aria-label="Open menu">
                  <Menu className="h-6 w-6" />
                </button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[84vw] max-w-[340px] p-0 border-none bg-white overflow-y-auto scrollbar-hide [&>button]:hidden">
                <SheetHeader className="sr-only">
                  <SheetTitle>Navigation Menu</SheetTitle>
                </SheetHeader>
                
                <div className="flex flex-col min-h-full bg-white">
                  {/* Boutique Header */}
                  <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-[#f3e8ff] via-[#fae8ff] to-white border-b border-purple-100/80">
                    <Link href="/" onClick={(e) => { e.preventDefault(); navigateFromSidebar('/'); }} className="flex items-center">
                      <img
                        src="/giftartstudio-wordmark.png"
                        alt="GiftArtStudio - Make It Personal!"
                        className="h-8 w-auto object-contain"
                      />
                    </Link>
                    <SheetClose
                      aria-label="Close menu"
                      className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-slate-700 hover:bg-rose-50 hover:text-rose-600 transition-colors border border-purple-100 shadow-sm"
                    >
                      <X className="h-4 w-4" strokeWidth={2.5} />
                    </SheetClose>
                  </div>

                  {/* Quick Account & Order Access */}
                  <div className="px-4 pt-4 pb-2 space-y-2.5">
                    {user ? (
                      <div className="rounded-2xl bg-gradient-to-br from-purple-50 to-pink-50/70 border border-purple-100 p-3.5 space-y-3">
                        <Link href="/account" onClick={(e) => { e.preventDefault(); navigateFromSidebar('/account'); }} className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-purple-600 text-white flex items-center justify-center font-black text-sm shadow-sm shrink-0">
                            {user.displayName?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || 'G'}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-black text-slate-900 truncate">{user.displayName || 'My Account'}</p>
                            <p className="text-[11px] font-semibold text-purple-600 truncate">{user.email || user.phoneNumber || 'View Profile & Settings'}</p>
                          </div>
                          <ChevronRight className="h-4 w-4 text-purple-400 shrink-0" />
                        </Link>
                        <div className="grid grid-cols-2 gap-2">
                          <Link href="/account/orders" onClick={(e) => { e.preventDefault(); navigateFromSidebar('/account/orders'); }} className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-white border border-purple-100 text-[11px] font-bold text-purple-700 shadow-2xs">
                            <ShoppingBag className="h-3.5 w-3.5" /> My Orders
                          </Link>
                          <Link href="/track-order" onClick={(e) => { e.preventDefault(); navigateFromSidebar('/track-order'); }} className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-white border border-purple-100 text-[11px] font-bold text-slate-700 shadow-2xs">
                            <Truck className="h-3.5 w-3.5 text-purple-600" /> Track Order
                          </Link>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <Link href="/login" onClick={(e) => { e.preventDefault(); navigateFromSidebar('/login'); }} className="flex items-center justify-center gap-1.5 h-10 rounded-xl bg-purple-600 text-white font-bold text-xs shadow-sm">
                          <CircleUser className="h-4 w-4" /> Sign In
                        </Link>
                        <Link href="/track-order" onClick={(e) => { e.preventDefault(); navigateFromSidebar('/track-order'); }} className="flex items-center justify-center gap-1.5 h-10 rounded-xl bg-purple-50 border border-purple-100 text-purple-700 font-bold text-xs">
                          <Truck className="h-4 w-4" /> Track Order
                        </Link>
                      </div>
                    )}

                    {/* Festive Quick Pill */}
                    <Link
                      href="/shop/new/festive"
                      onClick={(e) => { e.preventDefault(); navigateFromSidebar('/shop/new/festive'); }}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#5f259f] to-[#db2777] text-white shadow-sm"
                    >
                      <div className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-amber-300" />
                        <span className="text-xs font-extrabold tracking-wide uppercase">Christmas &amp; Festive Gifts</span>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  {/* Categories & Pages */}
                  <div className="flex-1 px-3 py-2 space-y-0.5">
                    <p className="px-3 pt-1 pb-1.5 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                      Browse Collections
                    </p>
                    {NAV_STRUCTURE.map((item, idx) => (
                      <MobileNavItem key={idx} item={item} pathname={pathname} onNavigate={navigateFromSidebar} />
                    ))}
                  </div>

                  {/* Footer Actions */}
                  <div className="px-4 py-4 mt-2 border-t border-slate-100 bg-slate-50/70 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <Link href="/wishlist" onClick={(e) => { e.preventDefault(); navigateFromSidebar('/wishlist'); }} className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white border border-slate-200/80 text-xs font-bold text-slate-700">
                        <Heart className="h-3.5 w-3.5 text-pink-500" /> Wishlist
                      </Link>
                      <Link href="/shop/new/best-sellers" onClick={(e) => { e.preventDefault(); navigateFromSidebar('/shop/new/best-sellers'); }} className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white border border-slate-200/80 text-xs font-bold text-slate-700">
                        <Gift className="h-3.5 w-3.5 text-purple-600" /> Best Sellers
                      </Link>
                    </div>
                    {user && (
                      <button
                        onClick={() => {
                          setIsSidebarOpen(false);
                          signOut(auth);
                        }}
                        className="w-full flex items-center justify-center gap-2 py-2.5 text-rose-600 font-bold text-xs bg-rose-50 hover:bg-rose-100 rounded-xl transition-colors"
                      >
                        <LogOut className="h-3.5 w-3.5" /> Sign Out
                      </button>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
          
          <Link href="/" className="group flex items-center shrink-0 absolute left-1/2 -translate-x-1/2 top-[43%] -translate-y-1/2 lg:static lg:translate-x-0 lg:translate-y-0 lg:order-1 z-20">
            <img
              src="/giftartstudio-wordmark.png"
              alt="GiftArtStudio - Make It Personal!"
              className="h-10 sm:h-11 md:h-11 w-auto max-w-[48vw] object-contain"
            />
          </Link>

          <nav className="hidden lg:flex items-center justify-center gap-3.5 lg:gap-4 xl:gap-6 2xl:gap-7 flex-1 px-2 lg:order-2">
            {NAV_STRUCTURE.map((group) => (
              group.type === 'dropdown' ? (
                <DropdownMenu key={group.label}>
                  <DropdownMenuTrigger className="flex items-center gap-1 text-[11px] font-extrabold tracking-[0.07em] uppercase text-[#2E1065] hover:text-[#4C1D95] hover:bg-white/45 outline-none transition-all py-1.5 px-2 rounded-lg whitespace-nowrap">
                    {group.label} <ChevronDown className="h-3 w-3 opacity-50" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" sideOffset={15} className="z-[10000] min-w-[220px] p-3 rounded-2xl border-slate-100 shadow-2xl bg-white">
                    {group.items?.map((item) => (
                      <DropdownMenuItem key={item.label} asChild className="focus:bg-sky-50 focus:text-sky-600 rounded-xl p-0 overflow-hidden">
                        <Link href={item.href} className="w-full text-[11px] font-bold tracking-widest uppercase text-slate-500 p-4 transition-all">
                          {item.label}
                        </Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link key={group.label} href={group.href!} className={navItemClass(group.href!)}>{group.label}</Link>
              )
            ))}
          </nav>

          <div className="flex items-center gap-0 sm:gap-1 md:gap-3 shrink-0 lg:order-4">
            {/* Search Icon Button (Mobile & Desktop) */}
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search products"
              className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full text-[#2E1065] hover:bg-white/40 transition-all"
            >
              <Search className="h-[19px] w-[19px] md:h-6 md:w-6" />
            </button>

            <button className="hidden md:flex items-center justify-center w-10 h-10 rounded-full text-slate-700 hover:bg-slate-50/50 transition-all relative">
              <MessageSquare className="h-5 w-5" />
              <span className="absolute top-1 right-1 w-4 h-4 bg-[#FF69B4] text-white text-[8px] font-black rounded-full flex items-center justify-center border border-white">2</span>
            </button>

            <button
              type="button"
              onClick={openCart}
              className="relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full text-[#2E1065] hover:bg-slate-50/50 transition-all cursor-pointer"
              aria-label="Open Cart"
            >
              <ShoppingBag className="h-[19px] w-[19px] md:h-6 md:w-6" />
              {cartCount > 0 && (
                <span className="absolute top-0.5 right-0.5 bg-[#FF69B4] text-white text-[8px] font-black w-4 h-4 md:w-4.5 md:h-4.5 rounded-full flex items-center justify-center border border-white shadow-sm">
                  {cartCount}
                </span>
              )}
            </button>

            <div className="shrink-0">
              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full text-[#2E1065] hover:bg-slate-50/50 transition-all" aria-label="Account menu">
                      <CircleUser className="h-[19px] w-[19px] md:h-6 md:w-6" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="z-[10000] w-56 p-2 rounded-2xl border-slate-100 shadow-2xl">
                    <DropdownMenuItem asChild className="rounded-xl mt-1">
                      <Link href="/account" className="flex items-center gap-3 w-full py-2.5 font-bold text-sm">
                        <Settings className="h-4 w-4" /> Account
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="rounded-xl">
                      <Link href="/account/orders" className="flex items-center gap-3 w-full py-2.5 font-bold text-sm">
                        <ShoppingBag className="h-4 w-4" /> My Orders
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="bg-slate-50" />
                    <DropdownMenuItem onClick={() => signOut(auth)} className="rounded-xl focus:bg-rose-50 focus:text-rose-600">
                      <div className="flex items-center gap-3 w-full py-2.5 font-bold text-sm">
                        <LogOut className="h-5 w-5" /> Sign Out
                      </div>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link href="/login" className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full text-[#2E1065] hover:bg-slate-50/50 transition-all" aria-label="Sign in">
                  <CircleUser className="h-[19px] w-[19px] md:h-6 md:w-6" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Live Search Overlay (Mobile & Desktop) */}
      {isSearchOpen && (
        <div
          className="fixed inset-0 z-[10001] bg-slate-900/50 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-24 px-4"
          onClick={() => setIsSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-purple-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 p-3 sm:p-4 border-b border-slate-100">
              <Search className="w-5 h-5 text-purple-600 shrink-0 ml-1" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search bottles, mugs, bags, combos..."
                className="flex-1 text-sm font-semibold text-slate-800 placeholder:text-slate-400 outline-none bg-transparent"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="text-xs font-bold text-slate-400 hover:text-slate-600 px-2"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                aria-label="Close search"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </form>

            <div className="max-h-[60vh] overflow-y-auto p-3 space-y-2">
              {!searchTerm.trim() ? (
                <div className="p-4 text-center space-y-3">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Popular Searches</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {['Bottle', 'Lunch Box', 'Mug', 'Backpack', 'Combo', 'Corporate'].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSearchTerm(tag)}
                        className="px-3 py-1.5 rounded-full bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold transition-colors"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              ) : searchLoading && !allProducts ? (
                <div className="py-8 flex justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
                </div>
              ) : searchResults.length === 0 ? (
                <div className="py-8 text-center text-xs font-semibold text-slate-500">
                  No products found matching &quot;{searchTerm}&quot;
                </div>
              ) : (
                <>
                  {searchResults.map((p: any) => (
                    <Link
                      key={p.id}
                      href={`/product?id=${p.id}`}
                      as={`/product/${p.id}`}
                      onClick={() => {
                        cacheProduct(p);
                        setIsSearchOpen(false);
                      }}
                      className="flex items-center gap-3 p-2 rounded-2xl hover:bg-purple-50/70 transition-colors"
                    >
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                        <img
                          src={getOptimizedImageUrl(p.image || p.images?.[0], 160, 80)}
                          alt={p.name}
                          style={getImageTransformStyle(p.imageTransform)}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">{p.name}</p>
                        <p className="text-[11px] font-black text-purple-700">₹{(p.price || 0).toLocaleString()}</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-300 shrink-0" />
                    </Link>
                  ))}
                  <button
                    type="button"
                    onClick={handleSearchSubmit as any}
                    className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold mt-2"
                  >
                    View all results for &quot;{searchTerm}&quot;
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
