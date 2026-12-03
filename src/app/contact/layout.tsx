import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/seo-config';

export const metadata: Metadata = {
  title: 'Contact Gift Art Studio — Custom Orders & Gifting Concierge',
  description:
    'Contact Gift Art Studio (GiftArtStudio / gift.studio) at +91 98765 43210 or care@giftartstudio.com. Visit Creative Hub, Sector 62, Noida for personalized gifts, bulk corporate orders, and order assistance.',
  alternates: { canonical: `${SITE_URL}/contact` },
  openGraph: {
    title: 'Contact Us | Gift Art Studio (GiftArtStudio)',
    description: 'Reach Gift Art Studio (gift.studio) for personalized gift inquiries, custom designs, and support.',
    url: `${SITE_URL}/contact`,
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
