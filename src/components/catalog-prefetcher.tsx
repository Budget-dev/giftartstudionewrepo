'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { collection, getDocs } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { seedCollectionCache, readCollectionCache } from '@/firebase/firestore/use-collection';
import { cacheProducts } from '@/lib/product-cache';

const PREFETCH_ROUTES = [
  '/collections',
  '/shop/new/best-sellers',
  '/shop/new/new-collection',
  '/shop/new/festive',
  '/category/personalized-gifts',
  '/category/kids',
  '/category/adults',
  '/category/accessories',
  '/corporate-gifts',
  '/wishlist',
  '/cart',
];

/**
 * Silently warms the full product catalog and top Next.js catalog routes in the background
 * right after initial homepage paint so side-nav items and categories open immediately.
 */
export function CatalogPrefetcher() {
  const db = useFirestore();
  const router = useRouter();
  const startedRef = useRef(false);

  useEffect(() => {
    if (!db || startedRef.current) return;
    startedRef.current = true;

    const timer = setTimeout(async () => {
      try {
        // Warm Next.js static route chunks silently
        PREFETCH_ROUTES.forEach((route) => {
          try {
            router.prefetch(route);
          } catch {
            // ignore
          }
        });

        // If fresh cache doesn't exist yet, fetch products once in background
        const existing = readCollectionCache<any>('all_products_catalog');
        if (existing && existing.length > 0) {
          cacheProducts(existing);
          return;
        }

        const snap = await getDocs(collection(db, 'products'));
        const products = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
        if (products.length > 0) {
          seedCollectionCache('all_products_catalog', products);
          seedCollectionCache('nav_search_products', products);
          const corp = products.filter((p: any) => p.category === 'corporate-gifts');
          if (corp.length > 0) {
            seedCollectionCache('corporate_gifts_products', corp);
          }
          cacheProducts(products);
        }
      } catch {
        // Silent background optimization failure must never disrupt UX
      }
    }, 650);

    return () => clearTimeout(timer);
  }, [db, router]);

  return null;
}
