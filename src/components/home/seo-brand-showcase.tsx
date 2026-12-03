import Link from 'next/link';
import { Sparkles, HelpCircle, ArrowRight } from 'lucide-react';
import { HOMEPAGE_FAQS } from '@/lib/seo-config';

const POPULAR_LINKS = [
  { label: 'About Gift Art Studio', href: '/about' },
  { label: 'Contact Studio', href: '/contact' },
  { label: 'Best Sellers', href: '/shop/new/best-sellers' },
  { label: 'Christmas Gifts', href: '/shop/new/festive' },
  { label: 'Personalised Bottles', href: '/shop/personalized-gifts/bottles' },
  { label: 'Kids School Bags', href: '/shop/kids/bags' },
  { label: 'Corporate Gifts', href: '/corporate-gifts' },
  { label: 'Gifting Blog', href: '/blog' },
  { label: 'Track Order', href: '/track-order' },
];

export function SeoBrandShowcase() {
  return (
    <section
      aria-label="About Gift Art Studio"
      className="bg-gradient-to-b from-white via-[#faf5ff]/60 to-white border-t border-purple-100/70 py-10 md:py-14"
    >
      <div className="container mx-auto px-4 max-w-6xl space-y-8">
        {/* Semantic H1 & Concise Official Brand Overview */}
        <div className="bg-white rounded-3xl border border-purple-100/80 shadow-xs p-6 sm:p-8 space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200/80 text-[10px] font-black uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            <span>Official Online Store • giftartstudio.com</span>
          </div>

          <h1 className="text-xl sm:text-2xl md:text-3xl font-headline font-black text-slate-900 tracking-tight leading-snug">
            Gift Art Studio — Personalized Gifts, Custom Bottles &amp; Handcrafted Hampers India
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
            Welcome to <strong>Gift Art Studio</strong> (<strong>GiftArtStudio</strong> /{' '}
            <strong>gift.studio</strong>) — your creative studio for meaningful{' '}
            <strong>personalized gifts online in India</strong>. Whether you are searching for custom
            name insulated water bottles, engraved coffee mugs, adorable kids school bags and bento
            lunch boxes, Secret Santa Christmas towers, or GST-compliant corporate onboarding
            hampers, every piece is crafted to order at our studio with <strong>100% free
            delivery across India</strong>.
          </p>

          {/* Direct Sitelink Shortcuts */}
          <div className="pt-2 flex flex-wrap gap-2">
            {POPULAR_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-purple-50/70 hover:bg-purple-100 text-purple-800 text-[11px] font-bold border border-purple-100 transition-colors"
              >
                <span>{item.label}</span>
                <ArrowRight className="w-3 h-3 opacity-60" />
              </Link>
            ))}
          </div>
        </div>

        {/* Rich-Snippet-Eligible Visible FAQs matching FAQPage JSON-LD */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 px-1">
            <HelpCircle className="w-4 h-4 text-purple-600" />
            <h2 className="text-base sm:text-lg font-headline font-black text-slate-900 uppercase tracking-tight">
              Frequently Asked Questions — Gift Art Studio
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {HOMEPAGE_FAQS.map((faq) => (
              <div
                key={faq.q}
                className="bg-white rounded-2xl border border-purple-100/70 p-5 space-y-2 shadow-2xs"
              >
                <h3 className="text-sm font-extrabold text-slate-900 leading-snug">{faq.q}</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
