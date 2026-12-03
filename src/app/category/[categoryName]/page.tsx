import type { Metadata } from 'next';
import CategoryLandingContent from './client';
import { SITE_URL } from '@/lib/seo-config';

function formatSlugLabel(slug: string): string {
  return decodeURIComponent(slug)
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function generateMetadata({ params }: { params: Promise<{ categoryName: string }> }): Promise<Metadata> {
  const { categoryName } = await params;
  const label = formatSlugLabel(categoryName);
  const title = `${label} — Personalized Gifts & Custom Hampers`;
  const description = `Shop personalized ${label.toLowerCase()} at Gift Art Studio (GiftArtStudio / gift.studio). Custom names, photos & curated gift hampers with free delivery across India.`;
  const canonicalUrl = `${SITE_URL}/category/${encodeURIComponent(categoryName)}`;

  return {
    title,
    description,
    keywords: [
      `Gift Art Studio ${label}`,
      `personalized ${label.toLowerCase()}`,
      `custom ${label.toLowerCase()} India`,
      'Gift Art Studio',
      'GiftArtStudio',
      'gift.studio',
    ],
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: `${label} | Gift Art Studio (gift.studio)`,
      description,
      url: canonicalUrl,
      siteName: 'Gift Art Studio',
      type: 'website',
    },
  };
}

export function generateStaticParams() {
  return [
    { categoryName: 'personalized-gifts' },
    { categoryName: 'kids' },
    { categoryName: 'adults' },
    { categoryName: 'corporate-gifts' },
    { categoryName: 'return-gifts' },
    { categoryName: 'lifestyle' },
    { categoryName: 'souvenirs' },
    { categoryName: 'accessories' },
    { categoryName: 'occasions' },
    { categoryName: 'decor' },
    { categoryName: 'corporate' },
    { categoryName: 'new' },
    { categoryName: 'festive' },
    { categoryName: 'best-sellers' },
    { categoryName: 'all' },
  ];
}

export default async function CategoryLandingPage({ params }: { params: Promise<{ categoryName: string }> }) {
  const { categoryName } = await params;
  return <CategoryLandingContent categoryName={categoryName} />;
}
