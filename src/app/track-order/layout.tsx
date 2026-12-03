import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/seo-config';

export const metadata: Metadata = {
  title: 'Track Your Order — Live Delivery Status',
  description:
    'Track your GiftArtStudio (gift.studio) personalized gift order live across India using your Order ID, Phone Number, or Razorpay Payment ID.',
  alternates: { canonical: `${SITE_URL}/track-order` },
};

export default function TrackOrderLayout({ children }: { children: React.ReactNode }) {
  return children;
}
