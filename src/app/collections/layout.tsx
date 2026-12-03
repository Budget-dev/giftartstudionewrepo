import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/seo-config';

export const metadata: Metadata = {
  title: 'Store Collections — Shop Personalized Gifts by Category',
  description:
    'Browse GiftArtStudio (gift.studio) curated collections: custom mugs, engraved water bottles, kids school bags, lunch boxes, laptop sleeves, tumblers & festive gift combos.',
  alternates: { canonical: `${SITE_URL}/collections` },
  openGraph: {
    title: 'Store Collections | GiftArtStudio (gift.studio)',
    description: 'Explore all personalized gift categories and best sellers across India.',
    url: `${SITE_URL}/collections`,
  },
};

export default function CollectionsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
