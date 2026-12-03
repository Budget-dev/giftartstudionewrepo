import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/seo-config';

export const metadata: Metadata = {
  title: 'FAQs — Customisation, Shipping & Order Help',
  description:
    'Frequently asked questions about GiftArtStudio (gift.studio) personalized gifts, name printing, delivery timelines, and free Pan-India shipping.',
  alternates: { canonical: `${SITE_URL}/faqs` },
};

export default function FaqsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
