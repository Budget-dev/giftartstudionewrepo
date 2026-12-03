import type { Metadata } from 'next';
import CatalogContent from './client';
import { SITE_URL } from '@/lib/seo-config';

function formatSlugLabel(slug: string): string {
  return decodeURIComponent(slug)
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string[] }> }): Promise<Metadata> {
  const { slug = [] } = await params;
  const parts = slug.map(formatSlugLabel);
  const displayName = parts.length > 0 ? parts.slice().reverse().join(' — ') : 'All Personalized Gifts';
  const title = `${displayName} | Personalized Gifts India`;
  const description = `Explore ${parts.join(' / ') || 'curated personalized gifts'} at Gift Art Studio (GiftArtStudio / gift.studio). Custom engraving, UV printing & gift wrapping with free shipping across India.`;
  const canonicalUrl = slug.length > 0 ? `${SITE_URL}/shop/${slug.map(encodeURIComponent).join('/')}` : `${SITE_URL}/shop`;

  return {
    title,
    description,
    keywords: [
      `Gift Art Studio ${parts.join(' ')}`.trim(),
      `personalized ${parts.join(' ').toLowerCase()}`.trim(),
      'Gift Art Studio',
      'GiftArtStudio',
      'gift.studio',
    ],
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: `${displayName} | Gift Art Studio`,
      description,
      url: canonicalUrl,
      siteName: 'Gift Art Studio',
      type: 'website',
    },
  };
}

export function generateStaticParams() {
  return [
    // Personalised
    { slug: ['personalized-gifts', 'mugs'] },
    { slug: ['personalized-gifts', 'bottles'] },
    { slug: ['personalized-gifts', 'passport-covers'] },
    { slug: ['personalized-gifts', 'laptop-bags'] },
    // Kids
    { slug: ['kids', 'bags'] },
    { slug: ['kids', 'water-bottles'] },
    { slug: ['kids', 'bottles'] },
    { slug: ['kids', 'lunch-boxes'] },
    { slug: ['kids', 'umbrellas'] },
    { slug: ['kids', 'combos'] },
    { slug: ['kids', 'stationery'] },
    { slug: ['kids', 'school-stationery'] },
    { slug: ['kids', 'night-lamps'] },
    { slug: ['kids', 'towels'] },
    // Adults
    { slug: ['adults', 'mens'] },
    { slug: ['adults', 'womens'] },
    { slug: ['adults', 'unisex'] },
    { slug: ['adults', 'tumblers'] },
    // Corporate Gifts
    { slug: ['corporate-gifts', 'executive-sets'] },
    { slug: ['corporate-gifts', 'diaries-pens'] },
    { slug: ['corporate-gifts', 'drinkware'] },
    { slug: ['corporate-gifts', 'gift-boxes'] },
    // Return Gifts
    { slug: ['return-gifts', 'birthday-return-gifts'] },
    { slug: ['return-gifts', 'wedding-favors'] },
    { slug: ['return-gifts', 'party-favors'] },
    // Lifestyle
    { slug: ['lifestyle', 'bottles-tumblers'] },
    { slug: ['lifestyle', 'bags-organizers'] },
    { slug: ['lifestyle', 'wall-decor'] },
    { slug: ['lifestyle', 'wall-clocks'] },
    // Souvenirs
    { slug: ['souvenirs', 'custom-plaques'] },
    { slug: ['souvenirs', 'keychains'] },
    { slug: ['souvenirs', 'photo-frames'] },
    // Accessories
    { slug: ['accessories', 'travel-combo'] },
    { slug: ['accessories', 'gift-boxes'] },
    { slug: ['accessories', 'desk'] },
    { slug: ['accessories', 'bags'] },
    { slug: ['accessories', 'small-bags'] },
    { slug: ['accessories', 'big-bags'] },
    { slug: ['accessories', 'laptop-sleeves'] },
    // New
    { slug: ['new', 'new-collection'] },
    { slug: ['new', 'new-launch'] },
    { slug: ['new', 'best-sellers'] },
    { slug: ['new', 'festive'] },
    { slug: ['new', 'sale'] },
    { slug: ['new', 'reels'] },
    { slug: ['kids', 'lifestyle'] },
    { slug: ['kids', 'toys'] },
    { slug: ['kids', 'hampers'] },
    { slug: ['kids', 'kids-gifts'] },
    { slug: ['kids', 'small-bags'] },
    { slug: ['kids', 'big-bags'] },
    { slug: ['personalized-gifts', 'corporate-gifts'] },
    { slug: ['personalized-gifts', 'wall-clocks'] },
    { slug: ['personalized-gifts', 'laptop-sleeves'] },
    { slug: ['personalized-gifts', 'diy'] },
    { slug: ['personalized-gifts', 'travelling'] },
    { slug: ['accessories', 'travelling'] },
    { slug: ['kids', 'travelling'] },
  ];
}

export default async function CatalogPage({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  return <CatalogContent slug={slug || []} />;
}
