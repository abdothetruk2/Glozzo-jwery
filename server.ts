import 'dotenv/config';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import express, { type Request, type Response, type NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import { hashPassword, signAuthToken, verifyAuthToken, verifyPassword } from './server/auth.ts';
import {
  getStore,
  persistStore,
  type OrderItemRecord,
  type OrderRecord,
  type ProductRecord,
  type WholesaleUserRecord,
} from './server/store.ts';

interface AuthenticatedRequest extends Request {
  user?: WholesaleUserRecord;
}

const MIN_WHOLESALE_ORDER_USD = 150;
const FREE_ECONOMY_THRESHOLD = 300;
const FREE_EXPRESS_THRESHOLD = 600;

function extractBearerUser(req: Request): WholesaleUserRecord | undefined {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return undefined;
  const token = authHeader.slice(7).trim();
  const payload = verifyAuthToken(token);
  if (!payload) return undefined;
  const store = getStore();
  return store.users.find((u) => u.id === payload.sub);
}

function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  req.user = extractBearerUser(req);
  next();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ message: 'Wholesale sign-in required to access this resource.' });
    return;
  }
  req.user = user;
  next();
}

function toPublicUser(user: WholesaleUserRecord) {
  return {
    id: user.id,
    name: user.name,
    companyName: user.companyName,
    email: user.email,
    whatsapp: user.whatsapp,
    country: user.country,
    vatId: user.vatId,
    isWholesaleApproved: user.isWholesaleApproved,
  };
}

function sanitizeProductForCaller(product: ProductRecord, isAuthenticated: boolean) {
  if (!isAuthenticated) {
    const { price: _p, originalPrice: _op, ...publicFields } = product;
    return {
      ...publicFields,
      priceGated: true,
    };
  }
  return {
    ...product,
    priceGated: false,
  };
}

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '""';
  let str = String(value);
  // Neutralize spreadsheet formula injection characters
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'GLOZZO B2B Wholesale API' });
  });

  // ==========================================
  // AUTH ROUTES
  // ==========================================
  app.post('/api/auth/register', (req, res) => {
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const companyName = typeof body.companyName === 'string' ? body.companyName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const whatsapp = typeof body.whatsapp === 'string' ? body.whatsapp.trim() : '';
    const country = typeof body.country === 'string' && body.country.trim() ? body.country.trim() : 'United States';
    const vatId = typeof body.vatId === 'string' ? body.vatId.trim() : '';

    if (!name || !companyName || !email || password.length < 6) {
      res.status(400).json({
        message: 'Please provide your name, company name, valid business email, and a password of at least 6 characters.',
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ message: 'Please enter a valid business email address.' });
      return;
    }

    const store = getStore();
    if (store.users.some((u) => u.email === email)) {
      res.status(409).json({ message: 'A wholesale account with this email already exists.' });
      return;
    }

    const newUser: WholesaleUserRecord = {
      id: `usr_${crypto.randomBytes(6).toString('hex')}`,
      name,
      companyName,
      email,
      passwordHash: hashPassword(password),
      whatsapp,
      country,
      vatId,
      isWholesaleApproved: true,
      createdAt: new Date().toISOString(),
    };

    store.users.push(newUser);
    persistStore();

    const token = signAuthToken(newUser.id, newUser.email);
    res.status(201).json({ ...toPublicUser(newUser), token });
  });

  app.post('/api/auth/login', (req, res) => {
    const body = req.body ?? {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      res.status(400).json({ message: 'Email and password are required.' });
      return;
    }

    const store = getStore();
    const user = store.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ message: 'Invalid wholesale email or password.' });
      return;
    }

    const token = signAuthToken(user.id, user.email);
    res.json({ ...toPublicUser(user), token });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json(toPublicUser(req.user!));
  });

  // ==========================================
  // PRODUCTS ROUTES (SERVER-SIDE PRICE GATING)
  // ==========================================
  app.get('/api/products', optionalAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const isAuthenticated = Boolean(req.user);

    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const brandParam = typeof req.query.brand === 'string' ? req.query.brand : '';
    const materialParam = typeof req.query.material === 'string' ? req.query.material : '';
    const insertsParam = typeof req.query.inserts === 'string' ? req.query.inserts : '';
    const tagParam = typeof req.query.tag === 'string' ? req.query.tag : '';
    const searchParam = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const inStockOnly = req.query.inStockOnly === 'true';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'bestsellers';
    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit || '40'), 10) || 40));

    const brands = brandParam.split(',').map((s) => s.trim()).filter(Boolean);
    const materials = materialParam.split(',').map((s) => s.trim()).filter(Boolean);
    const inserts = insertsParam.split(',').map((s) => s.trim()).filter(Boolean);
    const tags = tagParam.split(',').map((s) => s.trim()).filter(Boolean);

    const allProducts = store.products;

    const filtered = allProducts.filter((product) => {
      if (category && category !== 'All' && product.category !== category) return false;
      if (brands.length > 0 && !brands.includes(product.brand)) return false;
      if (materials.length > 0 && !materials.includes(product.material)) return false;
      if (inserts.length > 0 && !inserts.includes(product.specs.inserts)) return false;
      if (tags.length > 0 && !tags.some((t) => product.badges.includes(t as 'Bestseller' | 'New' | 'Sale'))) {
        return false;
      }
      if (inStockOnly && product.stockCount <= 0) return false;
      if (searchParam) {
        const hay = `${product.sku} ${product.title} ${product.brand} ${product.category} ${product.material}`.toLowerCase();
        if (!hay.includes(searchParam)) return false;
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sort === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sort === 'price_asc' && isAuthenticated) {
        return a.price - b.price;
      }
      if (sort === 'price_desc' && isAuthenticated) {
        return b.price - a.price;
      }
      return b.soldCount - a.soldCount;
    });

    const totalMatching = sorted.length;
    const startIndex = (page - 1) * limit;
    const pageItems = sorted.slice(startIndex, startIndex + limit);

    const inStockProducts = allProducts.filter((p) => p.stockCount > 0);
    const totalCatalogUnitsInStock = inStockProducts.reduce((sum, p) => sum + p.stockCount, 0);
    const totalCatalogSkusInStock = inStockProducts.length;

    const countBy = (list: ProductRecord[], getKeys: (p: ProductRecord) => string[]) => {
      const counts = new Map<string, number>();
      for (const item of list) {
        for (const key of getKeys(item)) {
          counts.set(key, (counts.get(key) || 0) + 1);
        }
      }
      return Array.from(counts.entries())
        .map(([_id, count]) => ({ _id, count }))
        .sort((a, b) => a._id.localeCompare(b._id));
    };

    const facetScope = category && category !== 'All'
      ? allProducts.filter((p) => p.category === category)
      : allProducts;

    res.json({
      products: pageItems.map((p) => sanitizeProductForCaller(p, isAuthenticated)),
      totalMatching,
      totalCatalogUnitsInStock,
      totalCatalogSkusInStock,
      page,
      pages: Math.max(1, Math.ceil(totalMatching / limit)),
      isAuthenticated,
      facets: {
        categories: countBy(allProducts, (p) => [p.category]),
        brands: countBy(facetScope, (p) => [p.brand]),
        materials: countBy(facetScope, (p) => [p.material]),
        inserts: countBy(facetScope, (p) => [p.specs.inserts]),
        badges: countBy(facetScope, (p) => p.badges),
      },
    });
  });

  app.get('/api/products/:sku', optionalAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const isAuthenticated = Boolean(req.user);
    const product = store.products.find((p) => p.sku === req.params.sku);
    if (!product) {
      res.status(404).json({ message: 'Product SKU not found.' });
      return;
    }

    const related = store.products
      .filter((p) => p.sku !== product.sku && (p.category === product.category || p.brand === product.brand))
      .slice(0, 4);

    res.json({
      product: sanitizeProductForCaller(product, isAuthenticated),
      related: related.map((r) => sanitizeProductForCaller(r, isAuthenticated)),
      isAuthenticated,
    });
  });

  // ==========================================
  // ORDERS & SHOPIFY CSV ROUTES
  // ==========================================
  app.post('/api/orders', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const body = req.body ?? {};
    const clientItems = Array.isArray(body.items) ? body.items : [];
    const shippingMethod = body.shippingMethod === 'express' ? 'express' : 'economy';
    const rawAddr = body.shippingAddress ?? {};

    if (clientItems.length === 0) {
      res.status(400).json({ message: 'Your wholesale order bag is empty.' });
      return;
    }

    const shippingAddress = {
      companyName: String(rawAddr.companyName || '').trim(),
      contactName: String(rawAddr.contactName || '').trim(),
      street: String(rawAddr.street || '').trim(),
      city: String(rawAddr.city || '').trim(),
      postalCode: String(rawAddr.postalCode || '').trim(),
      country: String(rawAddr.country || '').trim(),
      phone: String(rawAddr.phone || '').trim(),
      vatNumber: String(rawAddr.vatNumber || '').trim(),
    };

    if (
      !shippingAddress.companyName ||
      !shippingAddress.contactName ||
      !shippingAddress.street ||
      !shippingAddress.city ||
      !shippingAddress.postalCode ||
      !shippingAddress.country ||
      !shippingAddress.phone
    ) {
      res.status(400).json({ message: 'Please complete all required wholesale shipping fields.' });
      return;
    }

    // Deduplicate and verify quantities
    const qtyBySku = new Map<string, number>();
    for (const item of clientItems) {
      const sku = typeof item?.sku === 'string' ? item.sku.trim() : '';
      const qty = Number(item?.quantity);
      if (!sku || !Number.isInteger(qty) || qty < 1 || qty > 10000) {
        res.status(400).json({ message: 'Invalid SKU or unit quantity provided.' });
        return;
      }
      qtyBySku.set(sku, (qtyBySku.get(sku) || 0) + qty);
    }

    let calculatedSubtotal = 0;
    const verifiedItems: OrderItemRecord[] = [];
    const matchedProducts: Array<{ product: ProductRecord; qty: number }> = [];

    for (const [sku, qty] of qtyBySku.entries()) {
      const dbProduct = store.products.find((p) => p.sku === sku);
      if (!dbProduct) {
        res.status(404).json({ message: `Product SKU ${sku} is no longer available.` });
        return;
      }
      if (dbProduct.stockCount < qty) {
        res.status(400).json({
          message: `Insufficient stock for ${dbProduct.title} (SKU ${dbProduct.sku}). Only ${dbProduct.stockCount} available.`,
        });
        return;
      }

      calculatedSubtotal += dbProduct.price * qty;
      matchedProducts.push({ product: dbProduct, qty });
      verifiedItems.push({
        productId: dbProduct.id,
        sku: dbProduct.sku,
        title: dbProduct.title,
        price: dbProduct.price,
        quantity: qty,
        image: dbProduct.images[0],
        category: dbProduct.category,
        material: dbProduct.material,
      });
    }

    calculatedSubtotal = Number(calculatedSubtotal.toFixed(2));
    if (calculatedSubtotal < MIN_WHOLESALE_ORDER_USD) {
      const remaining = (MIN_WHOLESALE_ORDER_USD - calculatedSubtotal).toFixed(2);
      res.status(400).json({
        message: `Minimum wholesale order is $${MIN_WHOLESALE_ORDER_USD}.00 USD. Add $${remaining} more to submit.`,
      });
      return;
    }

    const shippingCost =
      shippingMethod === 'express'
        ? calculatedSubtotal >= FREE_EXPRESS_THRESHOLD
          ? 0
          : 29
        : calculatedSubtotal >= FREE_ECONOMY_THRESHOLD
          ? 0
          : 9;

    const totalAmount = Number((calculatedSubtotal + shippingCost).toFixed(2));

    // Apply stock deductions atomically
    for (const { product, qty } of matchedProducts) {
      product.stockCount -= qty;
      product.soldCount += qty;
    }

    const orderNumber = `GLZ-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const newOrder: OrderRecord = {
      id: `ord_${crypto.randomBytes(6).toString('hex')}`,
      userId: req.user!.id,
      orderNumber,
      items: verifiedItems,
      shippingAddress,
      shippingMethod,
      subtotal: calculatedSubtotal,
      shippingCost,
      totalAmount,
      status: 'Processing',
      trackingNumber: shippingMethod === 'express' ? 'DHL-EXP-PENDING' : 'AIR-ECO-PENDING',
      createdAt: new Date().toISOString(),
    };

    store.orders.unshift(newOrder);
    persistStore();

    res.status(201).json(newOrder);
  });

  app.get('/api/orders/my-orders', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const userOrders = store.orders
      .filter((o) => o.userId === req.user!.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(userOrders);
  });

  app.get('/api/orders/:id/shopify-csv', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const order = store.orders.find((o) => o.id === req.params.id && o.userId === req.user!.id);
    if (!order) {
      res.status(404).json({ message: 'Wholesale order not found.' });
      return;
    }

    const headers = [
      'Handle',
      'Title',
      'Body (HTML)',
      'Vendor',
      'Product Category',
      'Type',
      'Tags',
      'Published',
      'Option1 Name',
      'Option1 Value',
      'Variant SKU',
      'Variant Grams',
      'Variant Inventory Tracker',
      'Variant Inventory Qty',
      'Variant Inventory Policy',
      'Variant Fulfillment Service',
      'Variant Price',
      'Cost per item',
      'Image Src',
      'Status',
    ];

    const rows = [headers.join(',')];
    const origin =
      process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
        ? process.env.APP_URL.replace(/\/$/, '')
        : `${req.protocol}://${req.get('host')}`;

    for (const item of order.items) {
      const prod = store.products.find((p) => p.sku === item.sku);
      const handle = `${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${item.sku.toLowerCase()}`;
      const suggestedRetailPrice = (item.price * 3.5).toFixed(2);
      const bodyHtml = `<p>${prod?.description || item.title}</p><ul><li>Material: ${prod?.material || item.material}</li><li>Coating: ${prod?.specs.coating || 'PVD 18K Real Gold (Waterproof, Hypoallergenic, Nickel-Free)'}</li><li>Base Metal: ${prod?.specs.baseMetal || '316L Surgical Stainless Steel'}</li><li>SKU: ${item.sku}</li></ul>`;
      const imageUrl = item.image.startsWith('http') ? item.image : `${origin}${item.image}`;

      rows.push(
        [
          escapeCsvCell(handle),
          escapeCsvCell(item.title),
          escapeCsvCell(bodyHtml),
          escapeCsvCell(prod?.brand || 'GLOZZO'),
          escapeCsvCell('Apparel & Accessories > Jewelry'),
          escapeCsvCell(item.category || prod?.category || 'Jewelry'),
          escapeCsvCell(`Waterproof, 316L Steel, ${prod?.brand || 'Wholesale'}, SKU-${item.sku}`),
          escapeCsvCell('TRUE'),
          escapeCsvCell('Title'),
          escapeCsvCell('Default Title'),
          escapeCsvCell(item.sku),
          escapeCsvCell(prod?.specs.massGrams ?? 12),
          escapeCsvCell('shopify'),
          escapeCsvCell(item.quantity),
          escapeCsvCell('deny'),
          escapeCsvCell('manual'),
          escapeCsvCell(suggestedRetailPrice),
          escapeCsvCell(item.price.toFixed(2)),
          escapeCsvCell(imageUrl),
          escapeCsvCell('active'),
        ].join(',')
      );
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="shopify-import-${order.orderNumber}.csv"`);
    res.status(200).send(rows.join('\n'));
  });

  // ==========================================
  // B2B TRADE INQUIRY ROUTE
  // ==========================================
  app.post('/api/inquiries', (req, res) => {
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const companyName = typeof body.companyName === 'string' ? body.companyName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const topic = typeof body.topic === 'string' ? body.topic.trim() : 'Wholesale Account';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!name || !email || !message) {
      res.status(400).json({ message: 'Please enter your name, business email, and inquiry message.' });
      return;
    }

    const store = getStore();
    const record = {
      id: `inq_${crypto.randomBytes(6).toString('hex')}`,
      name,
      companyName,
      email,
      topic,
      message,
      createdAt: new Date().toISOString(),
    };
    store.inquiries.unshift(record);
    persistStore();

    res.status(201).json({
      id: record.id,
      message: 'Your wholesale inquiry has been received. A B2B account manager will reply within 12 hours.',
    });
  });

  // ==========================================
  // VITE / STATIC SERVING
  // ==========================================
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GLOZZO B2B Wholesale server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
