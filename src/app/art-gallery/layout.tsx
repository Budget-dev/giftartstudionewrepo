import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/seo-config';

export const metadata: Metadata = {
  title: 'Curated Art Gallery & Handcrafted Original Artworks',
  description:
    'Explore original paintings, handcrafted wall art, and creator collections on GiftArtStudio (gift.studio) Art Gallery.',
  alternates: { canonical: `${SITE_URL}/art-gallery` },
};

export default function ArtGalleryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
