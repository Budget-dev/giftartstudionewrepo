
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

export const metadata: Metadata = {
  title: 'GiftArtStudio | Magical Personalized Gifts',
  description: 'Unique, premium, and personalized greetings handcrafted with love.',
  icons: {
    icon: 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><defs><linearGradient id=%22g%22 x1=%220%%22 y1=%220%%22 x2=%22100%%22 y2=%22100%%22><stop offset=%220%%22 style=%22stop-color:%230369A1%22/><stop offset=%22100%%22 style=%22stop-color:%23BAE6FD%22/></linearGradient></defs><rect width=%22100%22 height=%22100%22 rx=%2224%22 fill=%22url(%23g)%22/><text y=%22.75em%22 x=%2250%%22 text-anchor=%22middle%22 font-size=%2265%22 font-weight=%22900%22 font-family=%22Nunito, sans-serif%22 fill=%22white%22>G</text></svg>',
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
