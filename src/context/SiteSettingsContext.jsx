import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../lib/api.js';

export const FONT_PRESETS = {
  editorial: {
    id: 'editorial',
    label: 'Editorial Luxury',
    description: 'Cormorant Garamond serif display + Plus Jakarta Sans body',
    display: '"Cormorant Garamond", Georgia, serif',
    sans: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
  },
  architectural: {
    id: 'architectural',
    label: 'Modern Architectural',
    description: 'Outfit geometric display + DM Sans crisp body',
    display: '"Outfit", system-ui, -apple-system, sans-serif',
    sans: '"DM Sans", system-ui, -apple-system, sans-serif',
  },
  atelier: {
    id: 'atelier',
    label: 'Heritage Atelier',
    description: 'Playfair Display high-contrast serif + Manrope body',
    display: '"Playfair Display", Georgia, serif',
    sans: '"Manrope", system-ui, -apple-system, sans-serif',
  },
};

export const ACCENT_PRESETS = [
  { name: 'Brushed Gold', accent: '#B89348', soft: '#F6F1E6' },
  { name: 'Deep Emerald', accent: '#1F6F54', soft: '#EAF4F0' },
  { name: 'Cobalt Slate', accent: '#29528A', soft: '#EDF2F8' },
  { name: 'Terracotta Clay', accent: '#A6543D', soft: '#F7EEEB' },
  { name: 'Noir Monochrome', accent: '#333333', soft: '#EFEFED' },
];

export const DEFAULT_SITE_SETTINGS = {
  siteName: 'GLOZZO',
  pageTitle: 'GLOZZO — Wholesale Stainless Steel Jewelry B2B',
  metaDescription:
    'Direct B2B wholesale portal for waterproof 18K PVD gold-plated 316L surgical stainless steel jewelry with gated trade pricing and zero SKU MOQ.',
  footerDescription:
    'Direct B2B wholesale supplier of waterproof 18K PVD gold-plated 316L surgical stainless steel jewelry for boutiques and retail brands worldwide.',
  heroHeadline: 'Waterproof 18K PVD Gold & 316L Steel Jewelry for Retail Buyers.',
  heroSubheadline:
    'Minimalist European silhouettes engineered for independent boutiques and online stores. Vacuum-bonded 18K gold over surgical stainless steel, zero minimum quantity per SKU, and a $150 USD order minimum.',
  contactEmail: 'b2b@glozzo.store',
  contactWhatsapp: '+66 95 428 9100',
  dispatchHub: 'Bangkok International Free Trade Zone',

  logoUrl: '',
  heroImageUrl: '/src/assets/images/hero_gold_jewelry_editorial_1796478308385.jpg',
  categoryImages: {
    Bracelets: '/src/assets/images/product_cuff_bangle_gold_1796478312251.jpg',
    Necklaces: '/src/assets/images/product_necklace_herringbone_gold_1796478312546.jpg',
    Earrings: '/src/assets/images/product_earrings_teardrop_hoops_1796478312236.jpg',
    Rings: '/src/assets/images/product_rings_signet_eternity_1796478312776.jpg',
  },

  accentColor: '#B89348',
  accentSoftColor: '#F6F1E6',
  fontPreset: 'editorial',

  announcementBar: {
    enabled: false,
    text: 'Direct Factory Wholesale — Free Express Courier on Orders $600+ USD',
    linkLabel: 'Explore Bestsellers',
    linkUrl: '/catalog?tag=Bestseller',
  },
  sections: {
    showHeroMetrics: true,
    showBestsellers: true,
    showCategories: true,
    showCraftsmanship: true,
  },

  headerNav: [
    { label: 'Catalog', url: '/catalog' },
    { label: 'Bestsellers', url: '/catalog?tag=Bestseller' },
    { label: "Men's Steel", url: "/catalog/Men's%20Jewelry" },
    { label: 'Trade Info', url: '/info' },
  ],
  footerLinks: [
    { label: 'Worldwide Delivery Rates', url: '/info?tab=shipping' },
    { label: '180-Day Wholesale Warranty', url: '/info?tab=warranty' },
    { label: 'Contact Wholesale Desk', url: '/info?tab=contacts' },
  ],

  requireLoginForPrices: true,
  minOrderUsd: 150,
  economyShippingFee: 9,
  freeEconomyThreshold: 300,
  expressShippingFee: 29,
  freeExpressThreshold: 600,

  categories: [
    'Bracelets',
    'Necklaces',
    'Earrings',
    'Rings',
    'Charms',
    'Ear Cuffs',
    'Brooches',
    'Anklets',
    "Men's Jewelry",
  ],
  collections: ['Intensity', 'Bangles', 'Ear Stack', 'Prime Code', 'Crystallic', 'Dopamine', 'Charm Bar'],
  badges: ['Bestseller', 'New', 'Sale'],

  tradePages: {
    termsBlocks: [
      {
        title: '01. Minimum Order & Zero SKU MOQ',
        body: 'Our minimum wholesale purchase order is $150 USD across the entire catalog, with zero minimum quantity per SKU. Order 1 piece of 30 styles or 30 pieces of 1 hero bestseller.',
      },
      {
        title: '02. 18K PVD Waterproof Engineering',
        body: 'Every gold-toned model uses Physical Vapor Deposition (PVD) of real 18K gold molecularly bonded onto 316L surgical stainless steel—waterproof, sweat-proof, hypoallergenic, and nickel-free.',
      },
      {
        title: '03. Boutique Margin Structure',
        body: 'Standard wholesale prices range from $2.90 to $9.80 USD. Retail partners typically achieve 3.5x–4.5x keystone margins ($18–$44 retail price points) with near-zero tarnish returns.',
      },
      {
        title: '04. Commercial Invoices & VAT Support',
        body: 'All shipments include harmonized HS code documentation (7117.19) and optional VAT/EORI registration numbers for smooth European, UK, US, and GCC customs clearance.',
      },
    ],
    shippingNote:
      'All stocked SKUs are inspected, individually pouched with SKU barcode labels, and dispatched within 24–48 business hours.',
    economyTransit: '7–14 business days',
    expressTransit: '3–5 business days',
    warrantyTitle: '180-Day Wholesale Quality Guarantee',
    warrantyBody:
      'Every wholesale shipment passes a 3-stage quality assurance check prior to dispatch: ultrasonic cleaning, clasp/hinge mechanical tension testing, and visual surface verification under studio lighting.\n\nIn the rare event that any unit arrives with a transit defect, missing stone, or mechanical clasp issue within 180 days of delivery, share the SKU and a photo with your B2B account manager for an immediate credit note or free replacement on your next dispatch.',
  },

  maintenanceMode: {
    enabled: false,
    headline: 'Scheduled Storefront Maintenance',
    message:
      'We are updating our wholesale catalog and seasonal inventory. Existing orders continue dispatching normally—please check back shortly or contact our wholesale trade desk directly.',
  },
};

function mergeClientSettings(incoming) {
  const s = incoming && typeof incoming === 'object' ? incoming : {};
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...s,
    categoryImages: { ...DEFAULT_SITE_SETTINGS.categoryImages, ...(s.categoryImages || {}) },
    announcementBar: { ...DEFAULT_SITE_SETTINGS.announcementBar, ...(s.announcementBar || {}) },
    sections: { ...DEFAULT_SITE_SETTINGS.sections, ...(s.sections || {}) },
    tradePages: {
      ...DEFAULT_SITE_SETTINGS.tradePages,
      ...(s.tradePages || {}),
      termsBlocks:
        Array.isArray(s.tradePages?.termsBlocks) && s.tradePages.termsBlocks.length > 0
          ? s.tradePages.termsBlocks
          : DEFAULT_SITE_SETTINGS.tradePages.termsBlocks,
    },
    maintenanceMode: { ...DEFAULT_SITE_SETTINGS.maintenanceMode, ...(s.maintenanceMode || {}) },
  };
}

const SiteSettingsContext = createContext(null);

export const SiteSettingsProvider = ({ children }) => {
  const [settings, setSettingsState] = useState(DEFAULT_SITE_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  const setSettings = useCallback((next) => {
    setSettingsState((prev) => mergeClientSettings(typeof next === 'function' ? next(prev) : next));
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await apiRequest('/settings');
      setSettingsState(mergeClientSettings(data));
    } catch {
      // Fall back to default branding on network error
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  // Keep document.title, meta tags, and CSS theme/typography tokens live-synced
  useEffect(() => {
    if (settings.pageTitle) {
      document.title = settings.pageTitle;
    }
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && settings.metaDescription) {
      metaDesc.setAttribute('content', settings.metaDescription);
    }
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle && settings.pageTitle) {
      ogTitle.setAttribute('content', settings.pageTitle);
    }
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc && settings.metaDescription) {
      ogDesc.setAttribute('content', settings.metaDescription);
    }

    const root = document.documentElement;
    if (settings.accentColor) {
      root.style.setProperty('--color-accent', settings.accentColor);
    }
    if (settings.accentSoftColor) {
      root.style.setProperty('--color-accent-soft', settings.accentSoftColor);
    }
    const preset = FONT_PRESETS[settings.fontPreset] || FONT_PRESETS.editorial;
    root.style.setProperty('--font-display-active', preset.display);
    root.style.setProperty('--font-sans-active', preset.sans);
  }, [
    settings.pageTitle,
    settings.metaDescription,
    settings.accentColor,
    settings.accentSoftColor,
    settings.fontPreset,
  ]);

  return (
    <SiteSettingsContext.Provider value={{ settings, setSettings, refreshSettings, loaded }}>
      {children}
    </SiteSettingsContext.Provider>
  );
};

export function useSiteSettings() {
  const ctx = useContext(SiteSettingsContext);
  if (!ctx) throw new Error('useSiteSettings must be used within SiteSettingsProvider');
  return ctx;
}
