import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/seo-config';

export const metadata: Metadata = {
  title: 'Gifting Blog & Personalized Gift Ideas Guide',
  description:
    'Read the GiftArtStudio (gift.studio) Blog for creative personalized gift guides, Christmas & Secret Santa ideas, kids birthday return gifts, and corporate gifting tips.',
  alternates: { canonical: `${SITE_URL}/blog` },
  openGraph: {
    title: 'Gifting Journal & Blog | GiftArtStudio (gift.studio)',
    description: 'Inspiration, guides, and trending gift ideas from GiftArtStudio.',
    url: `${SITE_URL}/blog`,
  },
};

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return children;
}
