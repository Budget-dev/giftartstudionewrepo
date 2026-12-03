import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/seo-config';

export const metadata: Metadata = {
  title: 'About Gift Art Studio — Our Personalized Gift Studio Story',
  description:
    'Learn about Gift Art Studio (GiftArtStudio / gift.studio) — crafting meaningful personalized gifts, custom kids accessories, laser-engraved bottles, and bespoke hampers with 100% free shipping across India.',
  alternates: { canonical: `${SITE_URL}/about` },
  openGraph: {
    title: 'About Us | Gift Art Studio (GiftArtStudio)',
    description: 'Discover the story, craftsmanship, and mission behind Gift Art Studio (gift.studio).',
    url: `${SITE_URL}/about`,
  },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
