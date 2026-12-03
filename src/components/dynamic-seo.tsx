'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useDoc, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { getCachedProduct } from '@/lib/product-cache';
import { BRAND_SEO, SITE_URL } from '@/lib/seo-config';

export function DynamicSEO() {
  const pathname = usePathname();
  const db = useFirestore();
  const [productData, setProductData] = useState<any>(null);
  
  // Guard against undefined db during SSR
  const seoRef = useMemo(() => db ? doc(db, 'settings', 'seo') : null, [db]);
  const { data: globalSeo, loading: globalLoading } = useDoc<any>(seoRef);

  // Detect if we are on a product page
  const productId = useMemo(() => {
    if (pathname.startsWith('/product/')) {
      const parts = pathname.split('/').filter(Boolean);
      return parts[parts.length - 1];
    }
    if (pathname === '/product' && typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('id');
    }
    return null;
  }, [pathname]);

  // If on product page, fetch product-specific SEO (cached first, no duplicate calls)
  useEffect(() => {
    if (!productId) {
      setProductData(null);
      return;
    }

    // 1. Instant synchronous cache lookup (0ms, 0 network calls)
    const cached = getCachedProduct(productId);
    if (cached) {
      setProductData(cached);
      return;
    }

    if (!db) return;

    const fetchProduct = async () => {
      try {
        const productRef = doc(db, 'products', productId);
        const { getDoc } = await import('firebase/firestore');
        const snap = await getDoc(productRef);
        if (snap.exists()) {
          setProductData(snap.data());
        }
      } catch (e) {
        console.error("SEO Product fetch error", e);
      }
    };

    fetchProduct();
  }, [db, productId]);

  useEffect(() => {
    if (globalLoading || !globalSeo) return;

    try {
      const isProductPage = !!productData;
      const isHomepage = pathname === '/';
      const productSeo = productData?.seo || {};

      // Preserve static route-specific titles/descriptions on core pages (about, contact, blog, collections, etc.)
      if (!isProductPage && !isHomepage) {
        return;
      }

      // Priority: Product SEO > Global SEO (when Gift Art Studio aligned) > Brand SEO Default
      const firestoreTitle = typeof globalSeo.defaultTitle === 'string' && globalSeo.defaultTitle.toLowerCase().includes('gift art studio')
        ? globalSeo.defaultTitle
        : '';
      const firestoreDesc = typeof globalSeo.defaultDescription === 'string' && globalSeo.defaultDescription.toLowerCase().includes('gift art studio')
        ? globalSeo.defaultDescription
        : '';
      const title = productSeo.title || productData?.name || firestoreTitle || BRAND_SEO.defaultTitle;
      const description = productSeo.description || productData?.description || firestoreDesc || BRAND_SEO.defaultDescription;
      const keywords = productSeo.keywords || globalSeo.keywords || BRAND_SEO.keywords.join(', ');
      const ogImage = productSeo.ogImage || productData?.image || globalSeo.ogImage || BRAND_SEO.ogImage;
      const canonical = productSeo.canonicalUrl || `${globalSeo.canonicalBase || SITE_URL}${pathname === '/' ? '' : pathname}`;
      const noIndex = productSeo.noIndex === true;

      document.title = title;
      
      const updateMeta = (name: string, content: string, isProperty = false) => {
        let el = document.querySelector(isProperty ? `meta[property="${name}"]` : `meta[name="${name}"]`);
        if (!el) {
          el = document.createElement('meta');
          if (isProperty) el.setAttribute('property', name);
          else el.setAttribute('name', name);
          document.head.appendChild(el);
        }
        el.setAttribute('content', content);
      };

      updateMeta('description', description);
      updateMeta('keywords', keywords);
      
      updateMeta('og:site_name', BRAND_SEO.name, true);
      updateMeta('og:title', productSeo.ogTitle || title, true);
      updateMeta('og:description', productSeo.ogDescription || description, true);
      updateMeta('og:url', canonical, true);
      updateMeta('og:image', ogImage, true);
      updateMeta('og:type', isProductPage ? 'og:product' : 'website', true);

      updateMeta('twitter:card', 'summary_large_image');
      updateMeta('twitter:site', globalSeo.twitterHandle || '');
      updateMeta('twitter:title', title);
      updateMeta('twitter:description', description);
      updateMeta('twitter:image', ogImage);

      // Robots
      updateMeta('robots', noIndex ? 'noindex, nofollow' : 'index, follow');

      // Canonical
      let canonicalEl = document.querySelector('link[rel="canonical"]');
      if (!canonicalEl) {
        canonicalEl = document.createElement('link');
        canonicalEl.setAttribute('rel', 'canonical');
        document.head.appendChild(canonicalEl);
      }
      canonicalEl.setAttribute('href', canonical);

      // JSON-LD Product Schema
      if (isProductPage) {
        const schemaId = 'product-schema';
        let schemaEl = document.getElementById(schemaId);
        if (!schemaEl) {
          schemaEl = document.createElement('script');
          schemaEl.setAttribute('type', 'application/ld+json');
          schemaEl.setAttribute('id', schemaId);
          document.head.appendChild(schemaEl);
        }

        const schema = {
          "@context": "https://schema.org/",
          "@type": "Product",
          "name": productData.name,
          "image": productData.image,
          "description": productData.description,
          "brand": {
            "@type": "Brand",
            "name": "GiftArtStudio"
          },
          "offers": {
            "@type": "Offer",
            "url": canonical,
            "priceCurrency": "INR",
            "price": productData.price,
            "availability": "https://schema.org/InStock"
          },
          "aggregateRating": {
            "@type": "AggregateRating",
            "ratingValue": productData.rating || 5,
            "reviewCount": productData.reviews || 10
          }
        };
        schemaEl.textContent = JSON.stringify(schema);
      }
    } catch (e) {
      // Fail silently for SEO injection
    }

  }, [pathname, globalSeo, globalLoading, productData]);

  return null;
}
