import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/seo-config';

export const metadata: Metadata = {
  title: 'Corporate Gifts & Custom Executive Hampers India',
  description:
    'Elevate corporate gifting with custom logo-engraved executive sets, diaries, pens, drinkware & employee welcome kits from GiftArtStudio (gift.studio). GST invoice & pan-India dispatch.',
  alternates: { canonical: `${SITE_URL}/corporate-gifts` },
  openGraph: {
    title: 'Corporate Gifts & Executive Hampers | GiftArtStudio (gift.studio)',
    description: 'Bespoke corporate gifts and bulk onboarding hampers with pan-India dispatch.',
    url: `${SITE_URL}/corporate-gifts`,
  },
};

export default function CorporateGiftsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
