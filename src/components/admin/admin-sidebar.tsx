"use client";

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  ShoppingBag, 
  Ticket, 
  Undo2,
  Search, 
  Gift,
  ChevronRight,
  LogOut,
  ChevronDown,
  Sparkles,
  Baby,
  UserCircle,
  Shapes,
  FolderOpen,
  Wand2,
  PawPrint,
  CreditCard,
  PlusCircle,
  Image as ImageIcon,
  Palette,
  BookOpen,
  BellRing,
  Video,
  Truck,
  FileText,
  BarChart3,
  Users,
  HardDrive,
  Briefcase
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth, useFirestore, useCollection } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

const CATALOG_GROUPS = [
  {
    label: 'NEW',
    icon: Sparkles,
    hrefPrefix: '/admin/products/new',
    items: [
      { label: 'New Collection', sub: 'new-collection' },
      { label: 'New Launch', sub: 'new-launch' },
      { label: 'Best Sellers', sub: 'best-sellers' },
      { label: 'Festive', sub: 'festive' },
    ]
  },
  {
    label: 'PERSONALISED GIFTS',
    icon: Gift,
    hrefPrefix: '/admin/products/personalized-gifts',
    items: [
      { label: 'Travelling', sub: 'travelling' },
      { label: 'Mugs', sub: 'mugs' },
      { label: 'Bottles', sub: 'bottles' },
      { label: 'Passport Covers', sub: 'passport-covers' },
      { label: 'Laptop Bags', sub: 'laptop-bags' },
      { label: 'Travel Cases', sub: 'travel-cases' },
      { label: 'Corporate Gifts', sub: 'corporate-gifts' },
    ]
  },
  {
    label: 'CORPORATE GIFTS',
    icon: Briefcase,
    hrefPrefix: '/admin/products/corporate-gifts',
    items: [
      { label: 'Executive Sets', sub: 'executive-sets' },
      { label: 'Diaries & Pens', sub: 'diaries-pens' },
      { label: 'Drinkware', sub: 'drinkware' },
      { label: 'Desk Organizers', sub: 'desk-organizers' },
      { label: 'Tech Accessories', sub: 'tech-accessories' },
      { label: 'Gift Boxes', sub: 'gift-boxes' },
      { label: 'Hampers', sub: 'hampers' },
      { label: 'General', sub: 'general' },
    ]
  },
  {
    label: 'KIDS',
    icon: Baby,
    hrefPrefix: '/admin/products/kids',
    items: [
      { label: 'School Bags', sub: 'bags' },
      { label: 'Water Bottles', sub: 'water-bottles' },
      { label: 'Lunch Boxes', sub: 'lunch-boxes' },
      { label: 'Umbrellas', sub: 'umbrellas' },
      { label: 'Combos', sub: 'combos' },
      { label: 'Gift Sets', sub: 'kids-gifts' },
      { label: 'Stationery', sub: 'stationery' },
      { label: 'Toys', sub: 'toys' },
    ]
  },
  {
    label: 'ADULTS',
    icon: UserCircle,
    hrefPrefix: '/admin/products/adults',
    items: [
      { label: 'Mens', sub: 'mens' },
      { label: 'Womens', sub: 'womens' },
      { label: 'Unisex', sub: 'unisex' },
    ]
  },
  {
    label: 'ACCESSORIES',
    icon: Shapes,
    hrefPrefix: '/admin/products/accessories',
    items: [
      { label: 'Travelling', sub: 'travelling' },
      { label: 'Bags', sub: 'bags' },
      { label: 'Travel Accessories', sub: 'travel-combo' },
      { label: 'Gift Boxes', sub: 'gift-boxes' },
      { label: 'Combos', sub: 'combos' },
      { label: 'Desk Accessories', sub: 'desk' },
    ]
  },
  {
    label: 'PETS',
    icon: PawPrint,
    hrefPrefix: '/admin/products/pets',
    items: [
      { label: 'Pet Bowls', sub: 'pet-bowls' },
      { label: 'Pet Tags', sub: 'pet-tags' },
      { label: 'Pet Bands', sub: 'pet-bands' },
      { label: 'Pet Toys', sub: 'pet-toys' },
      { label: 'Pet Clothes', sub: 'pet-clothes' },
      { label: 'Pet Accessories', sub: 'pet-accessories' },
    ]
  },
];

const CORE_ITEMS = [
  { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'All Products', href: '/admin/products', icon: FolderOpen },
  { label: 'Orders', href: '/admin/orders', icon: ShoppingBag, hasBadge: true },
  { label: 'Payments', href: '/admin/payments', icon: CreditCard },
  { label: 'Custom AI Orders', href: '/admin/customized-orders', icon: Wand2 },
  { label: 'Banners', href: '/admin/banners', icon: ImageIcon },
  { label: 'Categories', href: '/admin/categories', icon: Shapes },
  { label: 'Magical Reels', href: '/admin/reels', icon: Video },
  { label: 'Purchase Popups', href: '/admin/popups', icon: BellRing },
  { label: 'Art Gallery', href: '/admin/art-gallery', icon: Palette },
  { label: 'Blog Studio', href: '/admin/blogs', icon: FileText },
  { label: 'Coupons', href: '/admin/coupons', icon: Ticket },
  { label: 'RTO Management', href: '/admin/rto', icon: Undo2 },
  { label: 'SEO Settings', href: '/admin/seo', icon: Search },
  { label: 'Firebase Storage', href: '/admin/storage', icon: HardDrive },
  { label: 'Admin Manual', href: '/admin/manual', icon: BookOpen },
];

const SHIPPING_ITEMS = [
  { label: 'Shipping Users', href: '/admin/shipping/users', icon: Users },
  { label: 'Shipping Logs', href: '/admin/shipping/logs', icon: FileText },
  { label: 'Shipping Reports', href: '/admin/shipping/reports', icon: BarChart3 },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuth();
  const db = useFirestore();
  const [openGroups, setOpenGroups] = useState<string[]>([]);

  // Real pending orders count for the badge
  const pendingOrdersQuery = useMemo(() => {
    if (!db) return null;
    return query(collection(db, 'orders'), where('status', '==', 'Pending'));
  }, [db]);
  const { data: pendingOrders } = useCollection<any>(pendingOrdersQuery);
  const pendingCount = pendingOrders?.length || 0;

  const toggleGroup = (label: string) => {
    setOpenGroups(prev => 
      prev.includes(label) ? prev.filter(l => l !== label) : [...prev, label]
    );
  };

  return (
    <aside className="w-72 bg-white border-r border-slate-100/80 flex flex-col h-screen sticky top-0 overflow-y-auto scrollbar-hide shadow-sm z-40">
      {/* Brand Header */}
      <div className="p-6 pb-4 shrink-0 border-b border-slate-50">
        <Link href="/admin/dashboard" className="flex flex-col gap-1 group">
          <img
            src="/giftartstudio-wordmark.png"
            alt="GiftArtStudio - Make It Personal!"
            className="h-8 w-auto self-start object-contain"
          />
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Admin Panel</span>
        </Link>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-1">
        {/* Core Management Items */}
        <div className="space-y-1 mb-6">
          {CORE_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group flex items-center justify-between px-3.5 py-2.5 rounded-2xl transition-all duration-200 text-xs font-bold",
                  isActive 
                    ? "bg-[#f3e8ff] text-[#6d28d9] shadow-sm shadow-purple-100" 
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                <div className="flex items-center gap-3">
                  <item.icon className={cn("h-4 w-4", isActive ? "text-[#7c3aed]" : "text-slate-400 group-hover:text-slate-600")} />
                  <span className="tracking-tight">{item.label}</span>
                </div>
                {item.hasBadge && pendingCount > 0 ? (
                  <span className="bg-[#7c3aed] text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-sm">
                    {pendingCount}
                  </span>
                ) : (
                  isActive && <ChevronRight className="h-3.5 w-3.5 text-[#7c3aed]" />
                )}
              </Link>
            );
          })}
        </div>

        {/* Shipping Management */}
        <div className="space-y-1 mb-6">
          <div className="px-3 pb-1.5 flex items-center gap-1.5">
            <Truck className="w-3 h-3 text-purple-500" />
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Shipping Management</p>
          </div>
          {SHIPPING_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group flex items-center justify-between px-3.5 py-2.5 rounded-2xl transition-all duration-200 text-xs font-bold",
                  isActive
                    ? "bg-[#f3e8ff] text-[#6d28d9] shadow-sm shadow-purple-100"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                <div className="flex items-center gap-3">
                  <item.icon className={cn("h-4 w-4", isActive ? "text-[#7c3aed]" : "text-slate-400 group-hover:text-slate-600")} />
                  <span className="tracking-tight">{item.label}</span>
                </div>
                {isActive && <ChevronRight className="h-3.5 w-3.5 text-[#7c3aed]" />}
              </Link>
            );
          })}
        </div>

        {/* Catalog Category Groups */}
        <div className="space-y-1">
          <div className="px-3 pb-2 flex items-center justify-between">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Store Catalog</p>
            <Link 
              href="/admin/products/manage" 
              className="text-[9px] font-bold text-purple-600 hover:underline flex items-center gap-1"
            >
              <PlusCircle className="w-2.5 h-2.5" /> Add
            </Link>
          </div>
          
          {CATALOG_GROUPS.map((group) => {
            const isGroupOpen = openGroups.includes(group.label) || pathname.startsWith(group.hrefPrefix);
            
            return (
              <Collapsible
                key={group.label}
                open={isGroupOpen}
                onOpenChange={() => toggleGroup(group.label)}
                className="space-y-1"
              >
                <CollapsibleTrigger className="flex items-center justify-between w-full px-3.5 py-2.5 rounded-2xl text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-all font-bold text-xs">
                  <div className="flex items-center gap-3">
                    <group.icon className="h-4 w-4 text-slate-400" />
                    <span className="tracking-tight">{group.label}</span>
                  </div>
                  <ChevronDown className={cn("h-3.5 w-3.5 text-slate-400 transition-transform duration-200", isGroupOpen && "rotate-180")} />
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-1 pl-9 pr-2 pb-2">
                  {group.items.map((item) => {
                    const href = `${group.hrefPrefix}/${item.sub}`;
                    const isActive = pathname === href;
                    return (
                      <Link
                        key={item.sub}
                        href={href}
                        className={cn(
                          "block px-3 py-2 rounded-xl text-[11px] font-bold transition-all",
                          isActive 
                            ? "bg-purple-600 text-white shadow-sm" 
                            : "text-slate-500 hover:text-purple-600 hover:bg-purple-50/60"
                        )}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </CollapsibleContent>
              </Collapsible>
            );
          })}
        </div>
      </nav>

      {/* Footer Sign Out */}
      <div className="p-4 border-t border-slate-100 shrink-0">
        <button
          onClick={() => auth && signOut(auth).then(() => router.push('/admin/login'))}
          className="flex items-center gap-2.5 px-3.5 py-2.5 w-full rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-all font-bold text-xs"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </aside>
  );
}
