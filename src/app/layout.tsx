
import type {Metadata} from 'next';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { MobileBottomNav } from '@/components/mobile-bottom-nav';
import { CartProvider } from '@/lib/store/cart-context';
import { NewsletterPopup } from '@/components/newsletter-popup';
import { WhatsAppButton } from '@/components/whatsapp-button';
import { FirebaseClientProvider } from '@/firebase';
import { DynamicSEO } from '@/components/dynamic-seo';
import { EngagementSystem } from '@/components/engagement-system';
import { LivePurchaseNotifications } from '@/components/live-purchase-notifications';
import GrandOpeningOverlay from '@/components/GrandOpeningOverlay';
import { CartDrawer } from '@/components/cart-drawer';
import { AnalyticsTracker } from '@/components/analytics-tracker';
import { CatalogPrefetcher } from '@/components/catalog-prefetcher';
import { StructuredData } from '@/components/seo/structured-data';
import { BRAND_SEO, SITE_URL } from '@/lib/seo-config';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: BRAND_SEO.defaultTitle,
    template: '%s | Gift Art Studio (gift.studio)',
  },
  description: BRAND_SEO.defaultDescription,
  keywords: BRAND_SEO.keywords,
  applicationName: BRAND_SEO.name,
  authors: [{ name: BRAND_SEO.name, url: SITE_URL }],
  creator: BRAND_SEO.name,
  publisher: BRAND_SEO.name,
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: `${BRAND_SEO.name} (${BRAND_SEO.shortName})`,
    title: BRAND_SEO.defaultTitle,
    description: BRAND_SEO.defaultDescription,
    images: [
      {
        url: BRAND_SEO.ogImage,
        width: 1200,
        height: 630,
        alt: 'GiftArtStudio — Personalized Gifts & Handcrafted Studio',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: BRAND_SEO.defaultTitle,
    description: BRAND_SEO.defaultDescription,
    images: [BRAND_SEO.ogImage],
  },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32 48x48' },
      { url: '/icon-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: ['/favicon.ico'],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://rohanwakkar.sirv.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://firestore.googleapis.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preload" as="image" href="/empty-cart-cartoon.jpg" />
        <link rel="preload" as="image" href="/empty-wishlist-cartoon.jpg" />
        <link rel="preload" as="image" href="/profile-cartoon.jpg" />
        <link href="https://fonts.googleapis.com/css2?family=Nunito:ital,wght@0,200..1000;1,200..1000&family=Baloo+2:wght@400..800&family=Poppins:ital,wght@0,400;0,600;0,700;0,900;1,600&family=Playfair+Display:ital,wght@0,600;0,700;0,900;1,600;1,700&family=Montserrat:ital,wght@0,500;0,700;0,900;1,700&family=Oswald:wght@500;700&family=Pacifico&family=Dancing+Script:wght@600;700&display=swap" rel="stylesheet" />
      </head>
      <body suppressHydrationWarning className="font-body antialiased selection:bg-primary/30 lg:pb-0 pb-20">
        <StructuredData />
        <FirebaseClientProvider>
          <DynamicSEO />
          <AnalyticsTracker />
          <CatalogPrefetcher />
          <CartProvider>
            {children}
            <CartDrawer />
            <GrandOpeningOverlay />
            <EngagementSystem />
            <LivePurchaseNotifications />
            <NewsletterPopup />
            <WhatsAppButton />
            <Toaster />
            <MobileBottomNav />
          </CartProvider>
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
