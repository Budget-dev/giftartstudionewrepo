import { BRAND_SEO, SITE_URL } from '@/lib/seo-config';

export function StructuredData() {
  const organizationAndStoreSchema = {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'Store', 'LocalBusiness'],
    '@id': `${SITE_URL}/#organization`,
    name: BRAND_SEO.name,
    alternateName: BRAND_SEO.alternateNames,
    url: SITE_URL,
    logo: `${SITE_URL}/icon-512.png`,
    image: BRAND_SEO.ogImage,
    description: BRAND_SEO.defaultDescription,
    telephone: BRAND_SEO.phone,
    email: BRAND_SEO.email,
    priceRange: '₹199 - ₹9999',
    address: {
      '@type': 'PostalAddress',
      ...BRAND_SEO.address,
    },
    areaServed: {
      '@type': 'Country',
      name: 'India',
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: BRAND_SEO.phone,
        contactType: 'customer service',
        email: BRAND_SEO.email,
        availableLanguage: ['English', 'Hindi'],
        url: `${SITE_URL}/contact`,
      },
      {
        '@type': 'ContactPoint',
        telephone: BRAND_SEO.phone,
        contactType: 'sales',
        availableLanguage: ['English', 'Hindi'],
        url: `${SITE_URL}/corporate-gifts`,
      },
    ],
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: SITE_URL,
    name: `${BRAND_SEO.name} (${BRAND_SEO.shortName})`,
    alternateName: BRAND_SEO.alternateNames,
    description: BRAND_SEO.defaultDescription,
    publisher: {
      '@id': `${SITE_URL}/#organization`,
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/shop?search={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };

  const sitelinksSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${SITE_URL}/#navigation`,
    name: 'GiftArtStudio Main Navigation',
    itemListElement: [
      {
        '@type': 'SiteNavigationElement',
        position: 1,
        name: 'About Us',
        description: 'Our handcrafted personalized gifting story, quality standards, and studio mission.',
        url: `${SITE_URL}/about`,
      },
      {
        '@type': 'SiteNavigationElement',
        position: 2,
        name: 'Contact Us',
        description: 'Reach GiftArtStudio for custom gift help, bulk orders, and customer care.',
        url: `${SITE_URL}/contact`,
      },
      {
        '@type': 'SiteNavigationElement',
        position: 3,
        name: 'Store Collections',
        description: 'Shop personalized gifts by category: bottles, mugs, bags, tumblers, and kids gifts.',
        url: `${SITE_URL}/collections`,
      },
      {
        '@type': 'SiteNavigationElement',
        position: 4,
        name: 'Best Sellers',
        description: 'Top-rated personalized gifts and festive best sellers across India.',
        url: `${SITE_URL}/shop/new/best-sellers`,
      },
      {
        '@type': 'SiteNavigationElement',
        position: 5,
        name: 'Corporate Gifts',
        description: 'Custom logo-engraved executive hampers and employee welcome kits.',
        url: `${SITE_URL}/corporate-gifts`,
      },
      {
        '@type': 'SiteNavigationElement',
        position: 6,
        name: 'Gifting Blog',
        description: 'Personalized gift ideas, festive Secret Santa guides, and corporate gifting tips.',
        url: `${SITE_URL}/blog`,
      },
      {
        '@type': 'SiteNavigationElement',
        position: 7,
        name: 'Art Gallery',
        description: 'Explore original artworks created by independent studio artists.',
        url: `${SITE_URL}/art-gallery`,
      },
      {
        '@type': 'SiteNavigationElement',
        position: 8,
        name: 'Track Order',
        description: 'Check live order and courier tracking updates across India.',
        url: `${SITE_URL}/track-order`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationAndStoreSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(sitelinksSchema) }}
      />
    </>
  );
}
