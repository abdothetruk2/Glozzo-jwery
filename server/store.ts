import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { hashPassword } from './auth.ts';

export interface WholesaleUserRecord {
  id: string;
  name: string;
  companyName: string;
  email: string;
  passwordHash: string;
  whatsapp: string;
  country: string;
  vatId: string;
  isWholesaleApproved: boolean;
  createdAt: string;
}

export interface ProductSpecs {
  lengthCm: string;
  widthCm: string;
  inserts: 'Cubic Zirconia' | 'Natural Pearl' | 'Enamel' | 'Crystal Glass' | 'None';
  massGrams: number;
  coating: string;
  baseMetal: string;
}

export interface ProductRecord {
  id: string;
  sku: string;
  title: string;
  description: string;
  category:
    | 'Bracelets'
    | 'Necklaces'
    | 'Earrings'
    | 'Rings'
    | 'Charms'
    | 'Ear Cuffs'
    | 'Brooches'
    | 'Anklets'
    | "Men's Jewelry";
  subCategory?: string;
  brand: 'Intensity' | 'Bangles' | 'Ear Stack' | 'Prime Code' | 'Crystallic' | 'Dopamine' | 'Charm Bar';
  material: '18K Gold-Plated Steel' | 'Uncoated Steel';
  price: number;
  originalPrice: number | null;
  stockCount: number;
  images: string[];
  specs: ProductSpecs;
  badges: Array<'Bestseller' | 'New' | 'Sale'>;
  soldCount: number;
  createdAt: string;
}

export interface OrderItemRecord {
  productId: string;
  sku: string;
  title: string;
  price: number;
  quantity: number;
  image: string;
  category: string;
  material: string;
}

export interface ShippingAddress {
  companyName: string;
  contactName: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
  phone: string;
  vatNumber: string;
}

export interface OrderRecord {
  id: string;
  userId: string;
  orderNumber: string;
  items: OrderItemRecord[];
  shippingAddress: ShippingAddress;
  shippingMethod: 'economy' | 'express';
  subtotal: number;
  shippingCost: number;
  totalAmount: number;
  status: 'Processing' | 'Packed & QA Verified' | 'Shipped' | 'Delivered';
  trackingNumber: string;
  createdAt: string;
}

export interface TradeInquiryRecord {
  id: string;
  name: string;
  companyName: string;
  email: string;
  topic: string;
  message: string;
  createdAt: string;
}

interface DataStore {
  users: WholesaleUserRecord[];
  products: ProductRecord[];
  orders: OrderRecord[];
  inquiries: TradeInquiryRecord[];
}

const IMG_HERO = '/src/assets/images/hero_gold_jewelry_editorial_1796478308385.jpg';
const IMG_BANGLE = '/src/assets/images/product_cuff_bangle_gold_1796478312251.jpg';
const IMG_NECKLACE = '/src/assets/images/product_necklace_herringbone_gold_1796478312546.jpg';
const IMG_EARRING = '/src/assets/images/product_earrings_teardrop_hoops_1796478312236.jpg';
const IMG_RING = '/src/assets/images/product_rings_signet_eternity_1796478312776.jpg';
const IMG_CHARM_MENS = '/src/assets/images/product_charms_mens_chain_1796478318134.jpg';

const BASE_COATING = 'PVD 18K Real Gold (Waterproof, Hypoallergenic, Nickel-Free)';
const BASE_METAL = '316L Surgical Stainless Steel';

function createInitialSeedData(): DataStore {
  const now = new Date().toISOString();
  const demoUserId = 'usr_elena_maison_lumiere';

  const demoUser: WholesaleUserRecord = {
    id: demoUserId,
    name: 'Elena Rostova',
    companyName: 'Maison Lumière Boutique LLC',
    email: 'buyer@glozzo.store',
    passwordHash: hashPassword('password123'),
    whatsapp: '+44 7700 900077',
    country: 'United Kingdom',
    vatId: 'GB99482104',
    isWholesaleApproved: true,
    createdAt: '2026-09-14T10:15:00.000Z',
  };

  const products: ProductRecord[] = [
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

  const sampleItems: OrderItemRecord[] = [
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

  const sampleOrder: OrderRecord = {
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
        createdAt: now,
      },
    ],
  };
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'glozzo-store.json');

let memoryStore: DataStore | null = null;

function ensureStoreLoaded(): DataStore {
  if (memoryStore) return memoryStore;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as DataStore;
      if (Array.isArray(parsed.products) && parsed.products.length > 0 && Array.isArray(parsed.users)) {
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

export function persistStore(): void {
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

export function getStore(): DataStore {
  return ensureStoreLoaded();
}
