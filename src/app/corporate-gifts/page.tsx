'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { ProductCard } from '@/components/product-card';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import {
  Briefcase,
  Package,
  Award,
  Globe,
  CheckCircle2,
  Search,
  Sparkles,
  ArrowRight,
  Loader2,
  Building2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const SUBCATEGORY_TABS = [
  { label: 'All Corporate Gifts', value: 'all' },
  { label: 'Executive Sets', value: 'executive-sets' },
  { label: 'Diaries & Pens', value: 'diaries-pens' },
  { label: 'Drinkware', value: 'drinkware' },
  { label: 'Desk Organizers', value: 'desk-organizers' },
  { label: 'Tech Accessories', value: 'tech-accessories' },
  { label: 'Gift Boxes', value: 'gift-boxes' },
  { label: 'Hampers', value: 'hampers' },
];

const CORPORATE_PILLARS = [
  { icon: Building2, title: 'Custom Logo Branding', desc: 'Precision laser engraving & UV printing on every item' },
  { icon: Package, title: 'Bulk Order Pricing', desc: 'Volume discounts starting from 10+ units' },
  { icon: Award, title: 'Curated Welcome Kits', desc: 'Tailored employee onboarding & festive hampers' },
  { icon: Globe, title: 'Pan-India Dispatch', desc: 'Safe, tracked multi-address corporate delivery' },
];

export default function CorporateGiftsPage() {
  const db = useFirestore();
  const [selectedSub, setSelectedSub] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  const corporateQuery = useMemo(() => {
    if (!db) return null;
    return query(collection(db, 'products'), where('category', '==', 'corporate-gifts'));
  }, [db]);

  const { data: products, loading } = useCollection<any>(corporateQuery, 'corporate_gifts_products');

  const filteredProducts = useMemo(() => {
    if (!products) return [];
    const term = searchTerm.trim().toLowerCase();

    const list = products.filter((p: any) => {
      if (p.isPublished === false) return false;
      if (selectedSub !== 'all' && (p.subcategory || '').toLowerCase() !== selectedSub) return false;
      if (!term) return true;
      return (
        (p.name || p.title || '').toLowerCase().includes(term) ||
        (p.description || '').toLowerCase().includes(term) ||
        (p.subcategory || '').toLowerCase().includes(term)
      );
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    return list;
  }, [products, selectedSub, searchTerm, sortBy]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBFF]">
      <Navbar />

      <main className="flex-1 pt-[96px] md:pt-[134px] pb-24">
        {/* Hero Header */}
        <section className="container mx-auto px-4 pt-4 pb-10">
          <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-14 relative overflow-hidden shadow-2xl border border-slate-800">
            <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/15 blur-[110px] rounded-full translate-x-1/3 -translate-y-1/3 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-72 h-72 bg-sky-500/15 blur-[90px] rounded-full -translate-x-1/3 translate-y-1/3 pointer-events-none" />

            <div className="relative z-10 max-w-3xl space-y-5">
              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 px-4 py-1.5 rounded-full text-sky-300 text-[11px] font-black uppercase tracking-[0.2em]">
                <Briefcase className="w-3.5 h-3.5" />
                <span>Corporate Gifting Studio</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-headline font-black text-white leading-tight">
                Corporate Gifts &amp;{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-pink-300 to-sky-300 italic">
                  Executive Hampers
                </span>
              </h1>

              <p className="text-slate-300 text-sm sm:text-base md:text-lg leading-relaxed max-w-2xl">
                Impress clients, celebrate milestones, and welcome new hires with bespoke, logo-engraved gift sets crafted by GiftArtStudio.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button asChild className="rounded-full bg-white text-slate-900 hover:bg-slate-100 font-black uppercase text-xs tracking-widest px-7 py-6 h-auto shadow-lg">
                  <Link href="/contact?subject=corporate">
                    Request Bulk Quote <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
                <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-400/20 px-4 py-2.5 rounded-full">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>GST Invoice &amp; Pan-India Bulk Dispatch</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Highlights Strip */}
        <section className="container mx-auto px-4 pb-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CORPORATE_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-white rounded-2xl p-5 border border-purple-100/80 shadow-sm flex items-start gap-3.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">{item.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Catalog Filter + Grid */}
        <section className="container mx-auto px-4 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-hide">
              {SUBCATEGORY_TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setSelectedSub(tab.value)}
                  className={cn(
                    'px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition-all',
                    selectedSub === tab.value
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-purple-50 hover:text-purple-700'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search corporate gifts..."
                  className="pl-9 h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-medium"
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                aria-label="Sort corporate gifts"
                className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 outline-none"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
              <p className="text-xs font-bold uppercase tracking-widest">Loading Corporate Catalog...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-purple-200 p-12 text-center space-y-4">
              <Sparkles className="w-10 h-10 text-purple-400 mx-auto" />
              <div className="space-y-1">
                <h2 className="text-lg font-black text-slate-800">No Corporate Gifts Found</h2>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  {searchTerm || selectedSub !== 'all'
                    ? 'Try clearing your search or switching to All Corporate Gifts.'
                    : 'Corporate gift products added in the Admin Panel will appear here automatically.'}
                </p>
              </div>
              <Button asChild variant="outline" className="rounded-full font-bold">
                <Link href="/contact?subject=corporate">Enquire for Custom Bulk Order</Link>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {filteredProducts.map((product: any) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
