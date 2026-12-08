import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { hashPassword } from './auth.js';

const IMG_HERO = '/src/assets/images/hero_gold_jewelry_editorial_1796478308385.jpg';
const IMG_BANGLE = '/src/assets/images/product_cuff_bangle_gold_1796478312251.jpg';
const IMG_NECKLACE = '/src/assets/images/product_necklace_herringbone_gold_1796478312546.jpg';
const IMG_EARRING = '/src/assets/images/product_earrings_teardrop_hoops_1796478312236.jpg';
const IMG_RING = '/src/assets/images/product_rings_signet_eternity_1796478312776.jpg';
const IMG_CHARM_MENS = '/src/assets/images/product_charms_mens_chain_1796478318134.jpg';

export const CATEGORY_DEFAULT_IMAGES = {
  Bracelets: [IMG_BANGLE, IMG_HERO],
  Necklaces: [IMG_NECKLACE, IMG_HERO],
  Earrings: [IMG_EARRING, IMG_HERO],
  Rings: [IMG_RING, IMG_HERO],
  Charms: [IMG_CHARM_MENS, IMG_NECKLACE],
  'Ear Cuffs': [IMG_CHARM_MENS, IMG_EARRING],
  Brooches: [IMG_HERO, IMG_BANGLE],
  Anklets: [IMG_NECKLACE, IMG_BANGLE],
  "Men's Jewelry": [IMG_CHARM_MENS, IMG_RING],
};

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
  heroImageUrl: IMG_HERO,
  categoryImages: {
    Bracelets: IMG_BANGLE,
    Necklaces: IMG_NECKLACE,
    Earrings: IMG_EARRING,
    Rings: IMG_RING,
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

export function mergeSiteSettings(saved = {}) {
  const s = saved && typeof saved === 'object' ? saved : {};
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...s,
    categoryImages: {
      ...DEFAULT_SITE_SETTINGS.categoryImages,
      ...(s.categoryImages && typeof s.categoryImages === 'object' ? s.categoryImages : {}),
    },
    announcementBar: {
      ...DEFAULT_SITE_SETTINGS.announcementBar,
      ...(s.announcementBar && typeof s.announcementBar === 'object' ? s.announcementBar : {}),
    },
    sections: {
      ...DEFAULT_SITE_SETTINGS.sections,
      ...(s.sections && typeof s.sections === 'object' ? s.sections : {}),
    },
    headerNav:
      Array.isArray(s.headerNav) && s.headerNav.length > 0 ? s.headerNav : DEFAULT_SITE_SETTINGS.headerNav,
    footerLinks:
      Array.isArray(s.footerLinks) && s.footerLinks.length > 0 ? s.footerLinks : DEFAULT_SITE_SETTINGS.footerLinks,
    categories:
      Array.isArray(s.categories) && s.categories.length > 0 ? s.categories : DEFAULT_SITE_SETTINGS.categories,
    collections:
      Array.isArray(s.collections) && s.collections.length > 0 ? s.collections : DEFAULT_SITE_SETTINGS.collections,
    badges: Array.isArray(s.badges) && s.badges.length > 0 ? s.badges : DEFAULT_SITE_SETTINGS.badges,
    tradePages: {
      ...DEFAULT_SITE_SETTINGS.tradePages,
      ...(s.tradePages && typeof s.tradePages === 'object' ? s.tradePages : {}),
      termsBlocks:
        Array.isArray(s.tradePages?.termsBlocks) && s.tradePages.termsBlocks.length > 0
          ? s.tradePages.termsBlocks
          : DEFAULT_SITE_SETTINGS.tradePages.termsBlocks,
    },
    maintenanceMode: {
      ...DEFAULT_SITE_SETTINGS.maintenanceMode,
      ...(s.maintenanceMode && typeof s.maintenanceMode === 'object' ? s.maintenanceMode : {}),
    },
  };
}

const BASE_COATING = 'PVD 18K Real Gold (Waterproof, Hypoallergenic, Nickel-Free)';
const BASE_METAL = '316L Surgical Stainless Steel';

function createInitialSeedData() {
  const now = new Date().toISOString();
  const demoUserId = 'usr_elena_maison_lumiere';

  const demoUser = {
    id: demoUserId,
    name: 'Elena Rostova',
    companyName: 'Maison Lumière Boutique LLC',
    email: 'buyer@glozzo.store',
    passwordHash: hashPassword('password123'),
    whatsapp: '+44 7700 900077',
    country: 'United Kingdom',
    vatId: 'GB99482104',
    isWholesaleApproved: true,
    status: 'active',
    createdAt: '2026-09-14T10:15:00.000Z',
  };

  const products = [
    {
      id: 'prd_91545_0',
      sku: '91545-0',
      title: 'Ribbed Architectural Hinged Cuff Bangle in 18K PVD Gold',
      description:
        'Waterproof 316L surgical stainless steel hinged cuff bangle featuring deep architectural ribbing and mirror-polished 18K PVD vacuum gold plating. Engineered for daily ocean, shower, and perfume wear without tarnishing.',
      category: 'Bracelets',
      brand: 'Bangles',
      material: '18K Gold-Plated Steel',
      price: 6.4,
      originalPrice: 7.9,
      stockCount: 142,
      images: [IMG_BANGLE, IMG_HERO],
      specs: {
        lengthCm: '17.5 (Inner 6.0 x 5.0)',
        widthCm: '0.8',
        inserts: 'None',
        massGrams: 24.5,
        coating: BASE_COATING,
        baseMetal: BASE_METAL,
      },
      badges: ['Bestseller', 'Sale'],
      soldCount: 890,
      createdAt: '2026-10-01T09:00:00.000Z',
    },
    {
      id: 'prd_91820_1',
      sku: '91820-1',
      title: 'Pavé Cubic Zirconia Oval Locking Bangle Bracelet',
      description:
        'Precision-engineered oval locking bangle set with micro-pavé 5A cubic zirconia crystals on a surgical steel core. Hidden click-clasp secures cleanly for effortless boutique merchandising.',
      category: 'Bracelets',
      brand: 'Crystallic',
      material: '18K Gold-Plated Steel',
      price: 7.2,
      originalPrice: null,
      stockCount: 88,
      images: [IMG_BANGLE, IMG_HERO],
      specs: {
        lengthCm: '17.0 (Inner 5.8 x 4.9)',
        widthCm: '0.5',
        inserts: 'Cubic Zirconia',
        massGrams: 19.2,
        coating: BASE_COATING,
        baseMetal: BASE_METAL,
      },
      badges: ['Bestseller'],
      soldCount: 740,
      createdAt: '2026-10-03T09:00:00.000Z',
    },
    {
      id: 'prd_84310_4',
      sku: '84310-4',
      title: 'Herringbone Liquid Snake Chain Choker Necklace 4mm',
      description:
        'Ultra-supple flat herringbone snake chain crafted from 316L surgical steel with 18K PVD gold coating. Reflects light like liquid gold and lays flat against the collarbone.',
      category: 'Necklaces',
      brand: 'Intensity',
      material: '18K Gold-Plated Steel',
      price: 5.5,
      originalPrice: null,
      stockCount: 215,
      images: [IMG_NECKLACE, IMG_HERO],
      specs: {
        lengthCm: '40.0 + 5.0 extender',
        widthCm: '0.4',
        inserts: 'None',
        massGrams: 14.8,
        coating: BASE_COATING,
        baseMetal: BASE_METAL,
      },
      badges: ['Bestseller'],
      soldCount: 1120,
      createdAt: '2026-10-05T09:00:00.000Z',
    },
    {
      id: 'prd_84902_2',
      sku: '84902-2',
      title: 'North Star Engraved Octagonal Medallion Pendant Necklace',
      description:
        'Octagonal talisman coin necklace with crisp celestial compass relief and star-set cubic zirconia accents suspended from a waterproof 316L box-link chain.',
      category: 'Necklaces',
      brand: 'Prime Code',
      material: '18K Gold-Plated Steel',
      price: 6.9,
      originalPrice: null,
      stockCount: 94,
      images: [IMG_NECKLACE, IMG_HERO],
      specs: {
        lengthCm: '42.0 + 5.0 extender',
        widthCm: '2.1 (Pendant)',
        inserts: 'Cubic Zirconia',
        massGrams: 11.4,
        coating: BASE_COATING,
        baseMetal: BASE_METAL,
      },
      badges: ['New', 'Bestseller'],
      soldCount: 530,
      createdAt: '2026-11-18T09:00:00.000Z',
    },
    {
      id: 'prd_72104_9',
      sku: '72104-9',
      title: 'Chunky Teardrop Hollow Statement Stud Earrings',
      description:
        'Featherweight hollow-cast 316L steel teardrop earrings with high-gloss 18K PVD gold finish. Delivers bold editorial volume without pulling on the lobe.',
      category: 'Earrings',
      brand: 'Intensity',
      material: '18K Gold-Plated Steel',
      price: 4.8,
      originalPrice: null,
      stockCount: 310,
      images: [IMG_EARRING, IMG_HERO],
      specs: {
        lengthCm: '2.8',
        widthCm: '1.6',
        inserts: 'None',
        massGrams: 9.6,
        coating: BASE_COATING,
        baseMetal: BASE_METAL,
      },
      badges: ['Bestseller'],
      soldCount: 1490,
      createdAt: '2026-10-08T09:00:00.000Z',
    },
    {
      id: 'prd_72488_3',
      sku: '72488-3',
      title: 'Triple-Row Pavé Huggie Hoop Earrings for Curated Ear Stack',
      description:
        'Seamless click-clasp huggie hoops featuring three flush rows of handset 5A cubic zirconia stones. Designed as an anchor piece for multi-piercing retail displays.',
      category: 'Earrings',
      brand: 'Ear Stack',
      material: '18K Gold-Plated Steel',
      price: 5.1,
      originalPrice: null,
      stockCount: 175,
      images: [IMG_EARRING, IMG_HERO],
      specs: {
        lengthCm: '1.5 (Diameter)',
        widthCm: '0.6',
        inserts: 'Cubic Zirconia',
        massGrams: 6.2,
        coating: BASE_COATING,
        baseMetal: BASE_METAL,
      },
      badges: ['Bestseller'],
      soldCount: 680,
      createdAt: '2026-10-12T09:00:00.000Z',
    },
    {
      id: 'prd_63019_7',
      sku: '63019-7',
      title: 'Molten Organic Dome Signet Ring in 18K PVD Gold',
      description:
        'Sculptural tactile dome ring cast in solid surgical stainless steel. Scratch-resistant, waterproof, and internally rounded for all-day comfort.',
      category: 'Rings',
      brand: 'Intensity',
      material: '18K Gold-Plated Steel',
      price: 4.2,
      originalPrice: null,
      stockCount: 164,
      images: [IMG_RING, IMG_HERO],
      specs: {
        lengthCm: '1.8 (Size 17 / US 7)',
        widthCm: '1.1',
        inserts: 'None',
        massGrams: 8.4,
        coating: BASE_COATING,
        baseMetal: BASE_METAL,
      },
      badges: ['Bestseller'],
      soldCount: 920,
      createdAt: '2026-10-15T09:00:00.000Z',
    },
    {
      id: 'prd_63550_0',
      sku: '63550-0',
      title: 'Emerald-Cut Baguette Eternity Band Ring in Uncoated Steel',
      description:
        'Mirror-polished raw 316L surgical steel eternity band channel-set with baguette-cut cubic zirconia. Zero plating wear, hypoallergenic, and effortless to stack.',
      category: 'Rings',
      brand: 'Crystallic',
      material: 'Uncoated Steel',
      price: 4.6,
      originalPrice: 5.8,
      stockCount: 112,
      images: [IMG_RING, IMG_CHARM_MENS],
      specs: {
        lengthCm: '1.75 (Size 17.5)',
        widthCm: '0.45',
        inserts: 'Cubic Zirconia',
        massGrams: 5.1,
        coating: 'Raw Mirror-Polished 316L Surgical Steel (Zero Plating)',
        baseMetal: BASE_METAL,
      },
      badges: ['Sale'],
      soldCount: 410,
      createdAt: '2026-10-18T09:00:00.000Z',
    },
    {
      id: 'prd_51092_5',
      sku: '51092-5',
      title: 'Sculpted Croissant Ribbed Hoop Earrings in Enamel & Gold',
      description:
        'Precision-finished ribbed hoops accented with glossy architectural detailing designed for resort boutiques and seasonal concept store capsules.',
      category: 'Earrings',
      brand: 'Dopamine',
      material: '18K Gold-Plated Steel',
      price: 4.9,
      originalPrice: null,
      stockCount: 78,
      images: [IMG_EARRING, IMG_BANGLE],
      specs: {
        lengthCm: '2.2',
        widthCm: '0.8',
        inserts: 'Enamel',
        massGrams: 7.8,
        coating: BASE_COATING,
        baseMetal: BASE_METAL,
      },
      badges: ['New'],
      soldCount: 295,
      createdAt: '2026-11-22T09:00:00.000Z',
    },
    {
      id: 'prd_48201_8',
      sku: '48201-8',
      title: 'Clip-On Celestial Sunburst Charm for Charm Bar Chains',
      description:
        'Modular hinged carabiner clasp charm compatible with all Charm Bar carrier chains and link bracelets. Enables custom retail charm-bar merchandising.',
      category: 'Charms',
      brand: 'Charm Bar',
      material: '18K Gold-Plated Steel',
      price: 2.9,
      originalPrice: null,
      stockCount: 260,
      images: [IMG_CHARM_MENS, IMG_NECKLACE],
      specs: {
        lengthCm: '1.9',
        widthCm: '1.4',
        inserts: 'Cubic Zirconia',
        massGrams: 3.4,
        coating: BASE_COATING,
        baseMetal: BASE_METAL,
      },
      badges: ['Bestseller', 'New'],
      soldCount: 1050,
      createdAt: '2026-11-25T09:00:00.000Z',
    },
    {
      id: 'prd_39104_2',
      sku: '39104-2',
      title: 'No-Piercing Minimalist Conch Ear Cuff in 18K Gold',
      description:
        'Ergonomic slip-on cartilage ear cuff in mirror-polished 18K PVD gold. No piercing required; high add-on conversion rate at checkout.',
      category: 'Ear Cuffs',
      brand: 'Ear Stack',
      material: '18K Gold-Plated Steel',
      price: 3.2,
      originalPrice: null,
      stockCount: 145,
      images: [IMG_CHARM_MENS, IMG_EARRING],
      specs: {
        lengthCm: '1.3',
        widthCm: '0.5',
        inserts: 'None',
        massGrams: 2.8,
        coating: BASE_COATING,
        baseMetal: BASE_METAL,
      },
      badges: ['Bestseller'],
      soldCount: 580,
      createdAt: '2026-10-28T09:00:00.000Z',
    },
    {
      id: 'prd_27044_1',
      sku: '27044-1',
      title: 'Abstract Sculptural Line Lapel Brooch Pin',
      description:
        'Gallery-inspired blazer and wool coat brooch in mirror-finished 18K gold-plated steel with reinforced safety locking pin.',
      category: 'Brooches',
      brand: 'Prime Code',
      material: '18K Gold-Plated Steel',
      price: 5.4,
      originalPrice: null,
      stockCount: 64,
      images: [IMG_HERO, IMG_BANGLE],
      specs: {
        lengthCm: '4.8',
        widthCm: '3.2',
        inserts: 'None',
        massGrams: 13.6,
        coating: BASE_COATING,
        baseMetal: BASE_METAL,
      },
      badges: ['New'],
      soldCount: 190,
      createdAt: '2026-11-27T09:00:00.000Z',
    },
    {
      id: 'prd_19402_7',
      sku: '19402-7',
      title: 'Mariner Link Waterproof Resort Anklet in 18K Gold',
      description:
        'Saltwater-proof 18K PVD gold anklet engineered for beach wear, swimwear boutiques, and resort capsule collections.',
      category: 'Anklets',
      brand: 'Intensity',
      material: '18K Gold-Plated Steel',
      price: 4.4,
      originalPrice: null,
      stockCount: 185,
      images: [IMG_NECKLACE, IMG_BANGLE],
      specs: {
        lengthCm: '22.0 + 5.0 extender',
        widthCm: '0.35',
        inserts: 'None',
        massGrams: 7.9,
        coating: BASE_COATING,
        baseMetal: BASE_METAL,
      },
      badges: ['Bestseller'],
      soldCount: 470,
      createdAt: '2026-11-04T09:00:00.000Z',
    },
    {
      id: 'prd_10880_9',
      sku: '10880-9',
      title: "Men's Heavy 8mm Miami Cuban Link Chain Necklace in Raw 316L Steel",
      description:
        'Solid heavyweight diamond-cut Cuban link chain with custom double-safety box clasp. Waterproof, sweat-proof, and engineered for men’s contemporary retail.',
      category: "Men's Jewelry",
      subCategory: 'Necklaces',
      brand: 'Prime Code',
      material: 'Uncoated Steel',
      price: 9.8,
      originalPrice: null,
      stockCount: 120,
      images: [IMG_CHARM_MENS, IMG_RING],
      specs: {
        lengthCm: '55.0',
        widthCm: '0.8',
        inserts: 'None',
        massGrams: 64.0,
        coating: 'Raw Mirror-Polished 316L Surgical Steel (Zero Plating)',
        baseMetal: BASE_METAL,
      },
      badges: ['Bestseller'],
      soldCount: 820,
      createdAt: '2026-11-10T09:00:00.000Z',
    },
  ];

  const sampleItems = [
    {
      productId: products[0].id,
      sku: products[0].sku,
      title: products[0].title,
      price: products[0].price,
      quantity: 12,
      image: products[0].images[0],
      category: products[0].category,
      material: products[0].material,
    },
    {
      productId: products[2].id,
      sku: products[2].sku,
      title: products[2].title,
      price: products[2].price,
      quantity: 15,
      image: products[2].images[0],
      category: products[2].category,
      material: products[2].material,
    },
    {
      productId: products[4].id,
      sku: products[4].sku,
      title: products[4].title,
      price: products[4].price,
      quantity: 10,
      image: products[4].images[0],
      category: products[4].category,
      material: products[4].material,
    },
  ];

  const sampleSubtotal = Number((12 * 6.4 + 15 * 5.5 + 10 * 4.8).toFixed(2));

  const sampleOrder = {
    id: 'ord_glz_894120_701',
    userId: demoUserId,
    orderNumber: 'GLZ-894120-701',
    items: sampleItems,
    shippingAddress: {
      companyName: 'Maison Lumière Boutique LLC',
      contactName: 'Elena Rostova',
      street: '42 New Bond Street, Mayfair',
      city: 'London',
      postalCode: 'W1S 2SQ',
      country: 'United Kingdom',
      phone: '+44 7700 900077',
      vatNumber: 'GB99482104',
    },
    shippingMethod: 'economy',
    subtotal: sampleSubtotal,
    shippingCost: 9,
    totalAmount: Number((sampleSubtotal + 9).toFixed(2)),
    status: 'Delivered',
    trackingNumber: 'TH994028192GLZ',
    createdAt: '2026-11-20T14:30:00.000Z',
  };

  return {
    siteSettings: { ...DEFAULT_SITE_SETTINGS },
    adminAuth: {
      passwordHash: null,
      claimedAt: null,
    },
    users: [demoUser],
    products,
    orders: [sampleOrder],
    inquiries: [
      {
        id: `inq_${crypto.randomBytes(4).toString('hex')}`,
        name: 'Elena Rostova',
        companyName: 'Maison Lumière Boutique LLC',
        email: 'buyer@glozzo.store',
        topic: 'Assortment Planning',
        message: 'Interested in Q1 Ear Stack restock availability.',
        status: 'New',
        adminNotes: '',
        createdAt: now,
      },
    ],
  };
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'glozzo-store.json');

let memoryStore = null;

function ensureStoreLoaded() {
  if (memoryStore) return memoryStore;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.products) && parsed.products.length > 0 && Array.isArray(parsed.users)) {
        // Backfill newly added siteSettings, adminAuth, buyer status & inquiry workflow fields
        parsed.siteSettings = mergeSiteSettings(parsed.siteSettings);
        if (!parsed.adminAuth || typeof parsed.adminAuth !== 'object') {
          parsed.adminAuth = { passwordHash: null, claimedAt: null };
        }
        parsed.users = parsed.users.map((u) => ({
          ...u,
          status: u.status === 'suspended' ? 'suspended' : 'active',
          isWholesaleApproved: u.isWholesaleApproved !== false,
        }));
        parsed.inquiries = (Array.isArray(parsed.inquiries) ? parsed.inquiries : []).map((inq) => ({
          ...inq,
          status: inq.status || 'New',
          adminNotes: typeof inq.adminNotes === 'string' ? inq.adminNotes : '',
        }));
        memoryStore = parsed;
        return memoryStore;
      }
    }
  } catch {
    // Fall back to fresh seed if file is missing or unreadable
  }
  memoryStore = createInitialSeedData();
  persistStore();
  return memoryStore;
}

export function persistStore() {
  if (!memoryStore) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(memoryStore, null, 2), 'utf8');
  } catch {
    // Continue serving from memory if filesystem is read-only
  }
}

export function getStore() {
  return ensureStoreLoaded();
}
