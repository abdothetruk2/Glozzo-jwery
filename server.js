import 'dotenv/config';
import crypto from 'crypto';
import http from 'http';
import path from 'path';
import fs from 'fs';
import express from 'express';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import {
  hashPassword,
  safeComparePlaintext,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
} from './server/auth.js';
import { DEFAULT_SITE_SETTINGS, getStore, mergeSiteSettings, persistStore } from './server/store.js';
import {
  generateSampleDocxBuffer,
  generateSampleExcelBuffer,
  normalizeProductCandidate,
  parseUploadedCatalogFile,
} from './server/importers.js';

const VALID_ORDER_STATUSES = ['Processing', 'Packed & QA Verified', 'Shipped', 'Delivered'];
const VALID_INQUIRY_STATUSES = ['New', 'In Progress', 'Replied', 'Archived'];
const VALID_FONT_PRESETS = ['editorial', 'architectural', 'atelier'];
const UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'uploads');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = (file.originalname || '').split('.').pop()?.toLowerCase() || '';
    if (['xlsx', 'csv', 'docx'].includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only .xlsx, .csv, and .docx files are supported for bulk product import.'));
    }
  },
});

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = (file.originalname || '').split('.').pop()?.toLowerCase() || '';
    if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PNG, JPG, and WebP images up to 5 MB are supported.'));
    }
  },
});

function detectImageExtension(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return 'png';
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function isSafeLinkOrAssetUrl(url, allowEmpty = true) {
  const trimmed = String(url ?? '').trim();
  if (!trimmed) return allowEmpty;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidHexColor(val) {
  return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim());
}

function extractBearerPayload(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return verifyAuthToken(token);
}

function extractBearerUser(req) {
  const payload = extractBearerPayload(req);
  if (!payload || payload.role === 'admin') return undefined;
  const store = getStore();
  const user = store.users.find((u) => u.id === payload.sub);
  if (!user || user.status === 'suspended' || user.isWholesaleApproved === false) return undefined;
  return user;
}

function optionalAuth(req, _res, next) {
  req.user = extractBearerUser(req);
  next();
}

function requireAuth(req, res, next) {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ message: 'Approved wholesale sign-in required to access this resource.' });
    return;
  }
  req.user = user;
  next();
}

function requireAdminAuth(req, res, next) {
  const payload = extractBearerPayload(req);
  if (!payload || payload.role !== 'admin') {
    res.status(401).json({ message: 'Admin authentication required.' });
    return;
  }
  req.admin = payload;
  next();
}

function getEnvAdminPassword() {
  return process.env.ADMIN_PASSWORD?.trim() || '';
}

function getAdminAuthMode(store) {
  if (getEnvAdminPassword()) return 'env';
  if (store.adminAuth?.passwordHash) return 'claimed';
  return 'unclaimed';
}

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    companyName: user.companyName,
    email: user.email,
    whatsapp: user.whatsapp,
    country: user.country,
    vatId: user.vatId,
    isWholesaleApproved: user.isWholesaleApproved !== false,
    status: user.status === 'suspended' ? 'suspended' : 'active',
    createdAt: user.createdAt,
  };
}

function sanitizeProductForCaller(product, isAuthenticated) {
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

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '""';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // Confined serving for admin-uploaded brand/hero/category images
  app.get('/uploads/:filename', (req, res) => {
    const filename = String(req.params.filename || '');
    if (!/^[a-z0-9_-]+\.(png|jpg|jpeg|webp)$/i.test(filename)) {
      res.status(400).send('Invalid file name.');
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).send('Image not found.');
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(resolved);
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    const store = getStore();
    const settings = mergeSiteSettings(store.siteSettings);
    res.json({
      status: 'ok',
      service: `${settings.siteName} B2B Wholesale API`,
    });
  });

  // Public site branding, theme, navigation, wholesale rules, taxonomy & pages
  app.get('/api/settings', (_req, res) => {
    const store = getStore();
    res.json(mergeSiteSettings(store.siteSettings));
  });

  // ==========================================
  // ADMIN AUTH & SETTINGS ROUTES
  // ==========================================
  app.get('/api/admin/status', (_req, res) => {
    const store = getStore();
    res.json({ mode: getAdminAuthMode(store) });
  });

  app.post('/api/admin/setup', (req, res) => {
    const store = getStore();
    const mode = getAdminAuthMode(store);
    if (mode !== 'unclaimed') {
      res.status(403).json({
        message: 'Admin password is already configured. Please sign in with your admin password.',
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 8) {
      res.status(400).json({ message: 'Please choose an admin password of at least 8 characters.' });
      return;
    }

    store.adminAuth = {
      passwordHash: hashPassword(password),
      claimedAt: new Date().toISOString(),
    };
    persistStore();

    const token = signAuthToken('admin_root', 'admin', 'admin');
    res.status(201).json({ token, role: 'admin', mode: 'claimed' });
  });

  app.post('/api/admin/login', (req, res) => {
    const store = getStore();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ message: 'Admin password is required.' });
      return;
    }

    const envPass = getEnvAdminPassword();
    if (envPass) {
      if (!safeComparePlaintext(password, envPass)) {
        res.status(401).json({ message: 'Invalid admin password.' });
        return;
      }
      const token = signAuthToken('admin_root', 'admin', 'admin');
      res.json({ token, role: 'admin', mode: 'env' });
      return;
    }

    if (!store.adminAuth?.passwordHash) {
      res.status(400).json({ message: 'Admin password has not been configured yet.' });
      return;
    }

    if (!verifyPassword(password, store.adminAuth.passwordHash)) {
      res.status(401).json({ message: 'Invalid admin password.' });
      return;
    }

    const token = signAuthToken('admin_root', 'admin', 'admin');
    res.json({ token, role: 'admin', mode: 'claimed' });
  });

  app.get('/api/admin/me', requireAdminAuth, (_req, res) => {
    const store = getStore();
    res.json({ authenticated: true, role: 'admin', mode: getAdminAuthMode(store) });
  });

  app.put('/api/admin/settings', requireAdminAuth, (req, res) => {
    const body = req.body ?? {};
    const store = getStore();
    const current = mergeSiteSettings(store.siteSettings);

    const cleanField = (val, fallback, maxLen) => {
      if (typeof val !== 'string') return fallback;
      const trimmed = val.trim();
      return trimmed ? trimmed.slice(0, maxLen) : fallback;
    };

    const cleanOptionalField = (val, fallback, maxLen) => {
      if (typeof val !== 'string') return fallback;
      return val.trim().slice(0, maxLen);
    };

    const cleanNumber = (val, fallback, min, max) => {
      if (val === undefined || val === null || val === '') return fallback;
      const num = Number(val);
      if (!Number.isFinite(num)) return fallback;
      return Number(Math.min(max, Math.max(min, num)).toFixed(2));
    };

    const cleanStringList = (val, fallback, maxItems = 30, maxLen = 40) => {
      if (!Array.isArray(val)) return fallback;
      const seen = new Set();
      const cleaned = [];
      for (const item of val) {
        const str = String(item ?? '').trim().slice(0, maxLen);
        if (str && !seen.has(str.toLowerCase())) {
          seen.add(str.toLowerCase());
          cleaned.push(str);
        }
        if (cleaned.length >= maxItems) break;
      }
      return cleaned.length > 0 ? cleaned : fallback;
    };

    const cleanNavList = (val, fallback, maxItems = 6) => {
      if (!Array.isArray(val)) return fallback;
      const cleaned = [];
      for (const item of val) {
        const label = String(item?.label ?? '').trim().slice(0, 32);
        const url = String(item?.url ?? '').trim().slice(0, 200);
        if (label && url && isSafeLinkOrAssetUrl(url, false)) {
          cleaned.push({ label, url });
        }
        if (cleaned.length >= maxItems) break;
      }
      return cleaned.length > 0 ? cleaned : fallback;
    };

    const nextCategoryImages = { ...current.categoryImages };
    if (body.categoryImages && typeof body.categoryImages === 'object') {
      for (const [catName, imgUrl] of Object.entries(body.categoryImages)) {
        const key = String(catName).trim().slice(0, 48);
        const url = String(imgUrl ?? '').trim().slice(0, 300);
        if (key && isSafeLinkOrAssetUrl(url, true)) {
          if (url) nextCategoryImages[key] = url;
          else delete nextCategoryImages[key];
        }
      }
    }

    const nextTermsBlocks =
      Array.isArray(body.tradePages?.termsBlocks) && body.tradePages.termsBlocks.length > 0
        ? body.tradePages.termsBlocks
            .slice(0, 8)
            .map((blk) => ({
              title: String(blk?.title ?? '').trim().slice(0, 90),
              body: String(blk?.body ?? '').trim().slice(0, 600),
            }))
            .filter((blk) => blk.title && blk.body)
        : current.tradePages.termsBlocks;

    const nextSettings = {
      siteName: cleanField(body.siteName, current.siteName, 40),
      pageTitle: cleanField(body.pageTitle, current.pageTitle, 110),
      metaDescription: cleanField(body.metaDescription, current.metaDescription, 280),
      footerDescription: cleanField(body.footerDescription, current.footerDescription, 320),
      heroHeadline: cleanField(body.heroHeadline, current.heroHeadline, 140),
      heroSubheadline: cleanField(body.heroSubheadline, current.heroSubheadline, 360),
      contactEmail: cleanField(body.contactEmail, current.contactEmail, 100),
      contactWhatsapp: cleanField(body.contactWhatsapp, current.contactWhatsapp, 50),
      dispatchHub: cleanField(body.dispatchHub, current.dispatchHub, 100),

      logoUrl:
        body.logoUrl !== undefined && isSafeLinkOrAssetUrl(body.logoUrl, true)
          ? String(body.logoUrl).trim().slice(0, 300)
          : current.logoUrl,
      heroImageUrl:
        body.heroImageUrl !== undefined && isSafeLinkOrAssetUrl(body.heroImageUrl, false)
          ? String(body.heroImageUrl).trim().slice(0, 300)
          : current.heroImageUrl,
      categoryImages: nextCategoryImages,

      accentColor: isValidHexColor(body.accentColor) ? body.accentColor.trim() : current.accentColor,
      accentSoftColor: isValidHexColor(body.accentSoftColor) ? body.accentSoftColor.trim() : current.accentSoftColor,
      fontPreset: VALID_FONT_PRESETS.includes(body.fontPreset) ? body.fontPreset : current.fontPreset,

      announcementBar: {
        enabled:
          typeof body.announcementBar?.enabled === 'boolean'
            ? body.announcementBar.enabled
            : current.announcementBar.enabled,
        text: cleanField(body.announcementBar?.text, current.announcementBar.text, 160),
        linkLabel: cleanOptionalField(body.announcementBar?.linkLabel, current.announcementBar.linkLabel, 36),
        linkUrl:
          body.announcementBar?.linkUrl !== undefined && isSafeLinkOrAssetUrl(body.announcementBar.linkUrl, true)
            ? String(body.announcementBar.linkUrl).trim().slice(0, 200)
            : current.announcementBar.linkUrl,
      },

      sections: {
        showHeroMetrics:
          typeof body.sections?.showHeroMetrics === 'boolean'
            ? body.sections.showHeroMetrics
            : current.sections.showHeroMetrics,
        showBestsellers:
          typeof body.sections?.showBestsellers === 'boolean'
            ? body.sections.showBestsellers
            : current.sections.showBestsellers,
        showCategories:
          typeof body.sections?.showCategories === 'boolean'
            ? body.sections.showCategories
            : current.sections.showCategories,
        showCraftsmanship:
          typeof body.sections?.showCraftsmanship === 'boolean'
            ? body.sections.showCraftsmanship
            : current.sections.showCraftsmanship,
      },

      headerNav: cleanNavList(body.headerNav, current.headerNav, 5),
      footerLinks: cleanNavList(body.footerLinks, current.footerLinks, 8),

      requireLoginForPrices:
        typeof body.requireLoginForPrices === 'boolean'
          ? body.requireLoginForPrices
          : current.requireLoginForPrices,
      minOrderUsd: cleanNumber(body.minOrderUsd, current.minOrderUsd, 0, 50000),
      economyShippingFee: cleanNumber(body.economyShippingFee, current.economyShippingFee, 0, 500),
      freeEconomyThreshold: cleanNumber(body.freeEconomyThreshold, current.freeEconomyThreshold, 0, 50000),
      expressShippingFee: cleanNumber(body.expressShippingFee, current.expressShippingFee, 0, 500),
      freeExpressThreshold: cleanNumber(body.freeExpressThreshold, current.freeExpressThreshold, 0, 50000),

      categories: cleanStringList(body.categories, current.categories, 24, 40),
      collections: cleanStringList(body.collections, current.collections, 24, 40),
      badges: cleanStringList(body.badges, current.badges, 12, 28),

      tradePages: {
        termsBlocks: nextTermsBlocks.length > 0 ? nextTermsBlocks : current.tradePages.termsBlocks,
        shippingNote: cleanField(body.tradePages?.shippingNote, current.tradePages.shippingNote, 400),
        economyTransit: cleanField(body.tradePages?.economyTransit, current.tradePages.economyTransit, 60),
        expressTransit: cleanField(body.tradePages?.expressTransit, current.tradePages.expressTransit, 60),
        warrantyTitle: cleanField(body.tradePages?.warrantyTitle, current.tradePages.warrantyTitle, 110),
        warrantyBody: cleanField(body.tradePages?.warrantyBody, current.tradePages.warrantyBody, 2000),
      },

      maintenanceMode: {
        enabled:
          typeof body.maintenanceMode?.enabled === 'boolean'
            ? body.maintenanceMode.enabled
            : current.maintenanceMode.enabled,
        headline: cleanField(body.maintenanceMode?.headline, current.maintenanceMode.headline, 110),
        message: cleanField(body.maintenanceMode?.message, current.maintenanceMode.message, 500),
      },
    };

    store.siteSettings = nextSettings;
    persistStore();
    res.json(nextSettings);
  });

  // Admin image upload (logo, hero banner, category photos)
  app.post('/api/admin/media/upload', requireAdminAuth, (req, res) => {
    imageUpload.single('image')(req, res, (uploadErr) => {
      if (uploadErr) {
        res.status(400).json({ message: uploadErr.message || 'Image upload failed.' });
        return;
      }
      if (!req.file?.buffer) {
        res.status(400).json({ message: 'Please choose a PNG, JPG, or WebP image file.' });
        return;
      }
      const detectedExt = detectImageExtension(req.file.buffer);
      if (!detectedExt) {
        res.status(400).json({ message: 'Uploaded file is not a valid PNG, JPEG, or WebP image.' });
        return;
      }
      try {
        if (!fs.existsSync(UPLOADS_DIR)) {
          fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        }
        const safeName = `media_${Date.now()}_${crypto.randomBytes(5).toString('hex')}.${detectedExt}`;
        const destPath = path.resolve(UPLOADS_DIR, safeName);
        if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
          res.status(400).json({ message: 'Invalid destination path.' });
          return;
        }
        fs.writeFileSync(destPath, req.file.buffer);
        res.status(201).json({ url: `/uploads/${safeName}`, filename: safeName });
      } catch {
        res.status(500).json({ message: 'Failed to store uploaded image.' });
      }
    });
  });

  // Admin password rotation (for claimed mode)
  app.put('/api/admin/security/password', requireAdminAuth, (req, res) => {
    const store = getStore();
    if (getEnvAdminPassword()) {
      res.status(400).json({
        message:
          'Admin password is currently managed by the ADMIN_PASSWORD server environment variable. Update it in your environment secrets to change it.',
      });
      return;
    }

    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || !store.adminAuth?.passwordHash || !verifyPassword(currentPassword, store.adminAuth.passwordHash)) {
      res.status(401).json({ message: 'Current administrator password is incorrect.' });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ message: 'New administrator password must be at least 8 characters long.' });
      return;
    }

    store.adminAuth = {
      passwordHash: hashPassword(newPassword),
      claimedAt: new Date().toISOString(),
    };
    persistStore();
    const token = signAuthToken('admin_root', 'admin', 'admin');
    res.json({ message: 'Administrator password updated successfully.', token });
  });

  // ==========================================
  // ADMIN BUYER ACCOUNTS & INQUIRIES ROUTES
  // ==========================================
  app.get('/api/admin/buyers', requireAdminAuth, (_req, res) => {
    const store = getStore();
    const buyers = store.users
      .map((u) => {
        const userOrders = store.orders.filter((o) => o.userId === u.id);
        const totalSpend = Number(userOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0).toFixed(2));
        return {
          ...toPublicUser(u),
          orderCount: userOrders.length,
          totalSpend,
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json({
      buyers,
      totalBuyers: buyers.length,
      activeBuyers: buyers.filter((b) => b.status === 'active' && b.isWholesaleApproved).length,
      suspendedBuyers: buyers.filter((b) => b.status === 'suspended' || !b.isWholesaleApproved).length,
    });
  });

  app.post('/api/admin/buyers', requireAdminAuth, (req, res) => {
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const companyName = typeof body.companyName === 'string' ? body.companyName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const whatsapp = typeof body.whatsapp === 'string' ? body.whatsapp.trim() : '';
    const country = typeof body.country === 'string' && body.country.trim() ? body.country.trim() : 'United States';
    const vatId = typeof body.vatId === 'string' ? body.vatId.trim() : '';

    if (!name || !companyName || !email || password.length < 6) {
      res.status(400).json({ message: 'Name, company name, valid email, and password (6+ chars) are required.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ message: 'Please provide a valid email address.' });
      return;
    }

    const store = getStore();
    if (store.users.some((u) => u.email === email)) {
      res.status(409).json({ message: 'A buyer account with this email already exists.' });
      return;
    }

    const newUser = {
      id: `usr_${crypto.randomBytes(6).toString('hex')}`,
      name,
      companyName,
      email,
      passwordHash: hashPassword(password),
      whatsapp,
      country,
      vatId,
      isWholesaleApproved: true,
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    store.users.unshift(newUser);
    persistStore();
    res.status(201).json({ ...toPublicUser(newUser), orderCount: 0, totalSpend: 0 });
  });

  app.patch('/api/admin/buyers/:id', requireAdminAuth, (req, res) => {
    const store = getStore();
    const user = store.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ message: 'Buyer account not found.' });
      return;
    }

    const body = req.body ?? {};
    if (body.status === 'active' || body.status === 'suspended') {
      user.status = body.status;
    }
    if (typeof body.isWholesaleApproved === 'boolean') {
      user.isWholesaleApproved = body.isWholesaleApproved;
    }
    if (typeof body.companyName === 'string' && body.companyName.trim()) {
      user.companyName = body.companyName.trim().slice(0, 100);
    }
    if (typeof body.country === 'string' && body.country.trim()) {
      user.country = body.country.trim().slice(0, 60);
    }
    if (typeof body.vatId === 'string') {
      user.vatId = body.vatId.trim().slice(0, 40);
    }

    persistStore();
    res.json(toPublicUser(user));
  });

  app.delete('/api/admin/buyers/:id', requireAdminAuth, (req, res) => {
    const store = getStore();
    const idx = store.users.findIndex((u) => u.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ message: 'Buyer account not found.' });
      return;
    }
    const [removed] = store.users.splice(idx, 1);
    persistStore();
    res.json({ deletedId: removed.id });
  });

  app.get('/api/admin/inquiries', requireAdminAuth, (_req, res) => {
    const store = getStore();
    const inquiries = [...(store.inquiries || [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    res.json({
      inquiries,
      totalInquiries: inquiries.length,
      openCount: inquiries.filter((i) => i.status === 'New' || i.status === 'In Progress').length,
    });
  });

  app.patch('/api/admin/inquiries/:id', requireAdminAuth, (req, res) => {
    const store = getStore();
    const inquiry = (store.inquiries || []).find((i) => i.id === req.params.id);
    if (!inquiry) {
      res.status(404).json({ message: 'Inquiry not found.' });
      return;
    }
    const body = req.body ?? {};
    if (body.status !== undefined) {
      if (!VALID_INQUIRY_STATUSES.includes(body.status)) {
        res.status(400).json({ message: 'Invalid inquiry status.' });
        return;
      }
      inquiry.status = body.status;
    }
    if (typeof body.adminNotes === 'string') {
      inquiry.adminNotes = body.adminNotes.trim().slice(0, 1000);
    }
    persistStore();
    res.json(inquiry);
  });

  app.delete('/api/admin/inquiries/:id', requireAdminAuth, (req, res) => {
    const store = getStore();
    const idx = (store.inquiries || []).findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ message: 'Inquiry not found.' });
      return;
    }
    const [removed] = store.inquiries.splice(idx, 1);
    persistStore();
    res.json({ deletedId: removed.id });
  });

  // ==========================================
  // ADMIN PRODUCTS CRUD & BULK IMPORT
  // ==========================================
  app.get('/api/admin/products', requireAdminAuth, (_req, res) => {
    const store = getStore();
    const products = [...store.products].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const totalUnits = products.reduce((sum, p) => sum + (Number(p.stockCount) || 0), 0);
    const lowStockCount = products.filter((p) => (Number(p.stockCount) || 0) <= 25).length;

    res.json({
      products,
      totalSkus: products.length,
      totalUnits,
      lowStockCount,
    });
  });

  app.post('/api/admin/products', requireAdminAuth, (req, res) => {
    const store = getStore();
    const existingSkus = new Set(store.products.map((p) => p.sku.toLowerCase()));
    const normalized = normalizeProductCandidate(req.body ?? {}, existingSkus, 1);

    if (normalized.errors.length > 0) {
      res.status(400).json({ message: normalized.errors.join('. ') });
      return;
    }
    if (normalized.isExistingSku) {
      res.status(409).json({ message: `SKU ${normalized.sku} already exists in the catalog.` });
      return;
    }

    const newProduct = {
      id: `prd_${crypto.randomBytes(5).toString('hex')}`,
      sku: normalized.sku,
      title: normalized.title,
      description: normalized.description,
      category: normalized.category,
      brand: normalized.brand,
      material: normalized.material,
      price: normalized.price,
      originalPrice: normalized.originalPrice,
      stockCount: normalized.stockCount,
      images: normalized.images,
      specs: normalized.specs,
      badges: normalized.badges,
      soldCount: 0,
      createdAt: new Date().toISOString(),
    };

    store.products.unshift(newProduct);
    persistStore();
    res.status(201).json(newProduct);
  });

  app.put('/api/admin/products/:id', requireAdminAuth, (req, res) => {
    const store = getStore();
    const index = store.products.findIndex((p) => p.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ message: 'Product not found.' });
      return;
    }

    const existing = store.products[index];
    const otherSkus = new Set(
      store.products.filter((p) => p.id !== existing.id).map((p) => p.sku.toLowerCase())
    );
    const mergedRaw = {
      ...existing,
      ...(req.body ?? {}),
      specs: {
        ...existing.specs,
        ...(req.body?.specs || {}),
      },
    };
    const normalized = normalizeProductCandidate(mergedRaw, otherSkus, 1);

    if (normalized.errors.length > 0) {
      res.status(400).json({ message: normalized.errors.join('. ') });
      return;
    }
    if (normalized.isExistingSku) {
      res.status(409).json({ message: `Another product already uses SKU ${normalized.sku}.` });
      return;
    }

    const updated = {
      ...existing,
      sku: normalized.sku,
      title: normalized.title,
      description: normalized.description,
      category: normalized.category,
      brand: normalized.brand,
      material: normalized.material,
      price: normalized.price,
      originalPrice: normalized.originalPrice,
      stockCount: normalized.stockCount,
      images: Array.isArray(req.body?.images) && req.body.images.length > 0 ? normalized.images : existing.images,
      specs: normalized.specs,
      badges: normalized.badges,
    };

    store.products[index] = updated;
    persistStore();
    res.json(updated);
  });

  app.delete('/api/admin/products/:id', requireAdminAuth, (req, res) => {
    const store = getStore();
    const index = store.products.findIndex((p) => p.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ message: 'Product not found.' });
      return;
    }
    const [removed] = store.products.splice(index, 1);
    persistStore();
    res.json({ deletedId: removed.id, sku: removed.sku });
  });

  app.post('/api/admin/products/parse-import', requireAdminAuth, (req, res) => {
    upload.single('file')(req, res, async (uploadErr) => {
      if (uploadErr) {
        res.status(400).json({ message: uploadErr.message || 'File upload failed.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ message: 'Please select an Excel (.xlsx), CSV (.csv), or Word (.docx) file.' });
        return;
      }

      try {
        const store = getStore();
        const existingSkuSet = new Set(store.products.map((p) => p.sku.toLowerCase()));
        const rows = await parseUploadedCatalogFile(req.file, existingSkuSet);

        if (rows.length === 0) {
          res.status(400).json({
            message:
              'No product rows could be detected in this file. Try downloading our sample Excel or DOCX template first.',
          });
          return;
        }

        const errorRows = rows.filter((r) => r.errors.length > 0).length;
        const duplicateRows = rows.filter((r) => r.isExistingSku).length;

        res.json({
          fileName: req.file.originalname,
          rows,
          totalRows: rows.length,
          validRows: rows.length - errorRows,
          errorRows,
          duplicateRows,
        });
      } catch (err) {
        res.status(400).json({
          message: err instanceof Error ? err.message : 'Unable to parse uploaded file.',
        });
      }
    });
  });

  app.post('/api/admin/products/bulk', requireAdminAuth, (req, res) => {
    const body = req.body ?? {};
    const incomingRows = Array.isArray(body.products) ? body.products : [];
    const duplicateStrategy = body.duplicateStrategy === 'overwrite' ? 'overwrite' : 'skip';

    if (incomingRows.length === 0) {
      res.status(400).json({ message: 'No product rows submitted for import.' });
      return;
    }
    if (incomingRows.length > 500) {
      res.status(400).json({ message: 'Please import at most 500 rows per batch.' });
      return;
    }

    const store = getStore();
    let addedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    let invalidCount = 0;

    for (let i = 0; i < incomingRows.length; i++) {
      const existingSkus = new Set(store.products.map((p) => p.sku.toLowerCase()));
      const candidate = normalizeProductCandidate(incomingRows[i], existingSkus, i + 1);
      if (candidate.errors.length > 0) {
        invalidCount++;
        continue;
      }

      const existingIdx = store.products.findIndex(
        (p) => p.sku.toLowerCase() === candidate.sku.toLowerCase()
      );

      if (existingIdx > -1) {
        if (duplicateStrategy === 'overwrite') {
          const prev = store.products[existingIdx];
          store.products[existingIdx] = {
            ...prev,
            sku: candidate.sku,
            title: candidate.title,
            description: candidate.description,
            category: candidate.category,
            brand: candidate.brand,
            material: candidate.material,
            price: candidate.price,
            originalPrice: candidate.originalPrice,
            stockCount: candidate.stockCount,
            images: candidate.images,
            specs: candidate.specs,
            badges: candidate.badges,
          };
          updatedCount++;
        } else {
          skippedCount++;
        }
      } else {
        store.products.unshift({
          id: `prd_${crypto.randomBytes(5).toString('hex')}`,
          sku: candidate.sku,
          title: candidate.title,
          description: candidate.description,
          category: candidate.category,
          brand: candidate.brand,
          material: candidate.material,
          price: candidate.price,
          originalPrice: candidate.originalPrice,
          stockCount: candidate.stockCount,
          images: candidate.images,
          specs: candidate.specs,
          badges: candidate.badges,
          soldCount: 0,
          createdAt: new Date().toISOString(),
        });
        addedCount++;
      }
    }

    persistStore();
    res.status(201).json({
      addedCount,
      updatedCount,
      skippedCount,
      invalidCount,
      totalCatalogSkus: store.products.length,
    });
  });

  app.get('/api/admin/templates/excel', requireAdminAuth, async (_req, res) => {
    try {
      const buffer = await generateSampleExcelBuffer();
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', 'attachment; filename="wholesale-products-template.xlsx"');
      res.status(200).send(buffer);
    } catch {
      res.status(500).json({ message: 'Failed to generate Excel template.' });
    }
  });

  app.get('/api/admin/templates/docx', requireAdminAuth, async (_req, res) => {
    try {
      const store = getStore();
      const siteName = store.siteSettings?.siteName || DEFAULT_SITE_SETTINGS.siteName;
      const buffer = await generateSampleDocxBuffer(siteName);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader('Content-Disposition', 'attachment; filename="wholesale-products-template.docx"');
      res.status(200).send(buffer);
    } catch {
      res.status(500).json({ message: 'Failed to generate DOCX template.' });
    }
  });

  // ==========================================
  // ADMIN ORDERS & ADMIN-ONLY SHOPIFY CSV
  // ==========================================
  app.get('/api/admin/orders', requireAdminAuth, (_req, res) => {
    const store = getStore();
    const orders = [...store.orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const totalRevenue = Number(orders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0).toFixed(2));
    res.json({
      orders,
      totalOrders: orders.length,
      totalRevenue,
    });
  });

  app.patch('/api/admin/orders/:id', requireAdminAuth, (req, res) => {
    const store = getStore();
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ message: 'Wholesale order not found.' });
      return;
    }

    const { status, trackingNumber } = req.body ?? {};
    if (status !== undefined) {
      if (!VALID_ORDER_STATUSES.includes(status)) {
        res.status(400).json({ message: 'Invalid order status.' });
        return;
      }
      order.status = status;
    }
    if (typeof trackingNumber === 'string') {
      order.trackingNumber = trackingNumber.trim().slice(0, 64) || order.trackingNumber;
    }

    persistStore();
    res.json(order);
  });

  app.get('/api/admin/orders/:id/shopify-csv', requireAdminAuth, (req, res) => {
    const store = getStore();
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ message: 'Wholesale order not found.' });
      return;
    }

    const siteName = store.siteSettings?.siteName || DEFAULT_SITE_SETTINGS.siteName;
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
          escapeCsvCell(prod?.brand || siteName),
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
  // BUYER AUTH ROUTES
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

    const newUser = {
      id: `usr_${crypto.randomBytes(6).toString('hex')}`,
      name,
      companyName,
      email,
      passwordHash: hashPassword(password),
      whatsapp,
      country,
      vatId,
      isWholesaleApproved: true,
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    store.users.push(newUser);
    persistStore();

    const token = signAuthToken(newUser.id, newUser.email, 'buyer');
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
    if (user.status === 'suspended' || user.isWholesaleApproved === false) {
      res.status(403).json({
        message: 'This wholesale account is currently suspended or pending approval. Please contact the trade desk.',
      });
      return;
    }

    const token = signAuthToken(user.id, user.email, 'buyer');
    res.json({ ...toPublicUser(user), token });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    res.json(toPublicUser(req.user));
  });

  // ==========================================
  // PRODUCTS ROUTES (DYNAMIC SERVER-SIDE PRICE GATING)
  // ==========================================
  app.get('/api/products', optionalAuth, (req, res) => {
    const store = getStore();
    const settings = mergeSiteSettings(store.siteSettings);
    const isAuthenticated = Boolean(req.user);
    const pricesVisible = isAuthenticated || !settings.requireLoginForPrices;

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
      if (tags.length > 0 && !tags.some((t) => product.badges.includes(t))) {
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
      if (sort === 'price_asc' && pricesVisible) {
        return a.price - b.price;
      }
      if (sort === 'price_desc' && pricesVisible) {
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

    const countBy = (list, getKeys) => {
      const counts = new Map();
      for (const item of list) {
        for (const key of getKeys(item)) {
          counts.set(key, (counts.get(key) || 0) + 1);
        }
      }
      return Array.from(counts.entries())
        .map(([_id, count]) => ({ _id, count }))
        .sort((a, b) => a._id.localeCompare(b._id));
    };

    const facetScope =
      category && category !== 'All' ? allProducts.filter((p) => p.category === category) : allProducts;

    res.json({
      products: pageItems.map((p) => sanitizeProductForCaller(p, pricesVisible)),
      totalMatching,
      totalCatalogUnitsInStock,
      totalCatalogSkusInStock,
      page,
      pages: Math.max(1, Math.ceil(totalMatching / limit)),
      isAuthenticated,
      pricesVisible,
      facets: {
        categories: countBy(allProducts, (p) => [p.category]),
        brands: countBy(facetScope, (p) => [p.brand]),
        materials: countBy(facetScope, (p) => [p.material]),
        inserts: countBy(facetScope, (p) => [p.specs.inserts]),
        badges: countBy(facetScope, (p) => p.badges),
      },
    });
  });

  app.get('/api/products/:sku', optionalAuth, (req, res) => {
    const store = getStore();
    const settings = mergeSiteSettings(store.siteSettings);
    const isAuthenticated = Boolean(req.user);
    const pricesVisible = isAuthenticated || !settings.requireLoginForPrices;
    const product = store.products.find((p) => p.sku === req.params.sku);
    if (!product) {
      res.status(404).json({ message: 'Product SKU not found.' });
      return;
    }

    const related = store.products
      .filter((p) => p.sku !== product.sku && (p.category === product.category || p.brand === product.brand))
      .slice(0, 4);

    res.json({
      product: sanitizeProductForCaller(product, pricesVisible),
      related: related.map((r) => sanitizeProductForCaller(r, pricesVisible)),
      isAuthenticated,
      pricesVisible,
    });
  });

  // ==========================================
  // BUYER ORDERS ROUTES (CSV EXPORT RESTRICTED TO ADMINS)
  // ==========================================
  app.post('/api/orders', requireAuth, (req, res) => {
    const store = getStore();
    const settings = mergeSiteSettings(store.siteSettings);
    if (settings.maintenanceMode?.enabled) {
      res.status(503).json({
        message: 'Order placement is temporarily paused while the storefront is in maintenance mode.',
      });
      return;
    }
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

    const qtyBySku = new Map();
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
    const verifiedItems = [];
    const matchedProducts = [];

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
    if (calculatedSubtotal < settings.minOrderUsd) {
      const remaining = (settings.minOrderUsd - calculatedSubtotal).toFixed(2);
      res.status(400).json({
        message: `Minimum wholesale order is $${settings.minOrderUsd.toFixed(2)} USD. Add $${remaining} more to submit.`,
      });
      return;
    }

    const shippingCost =
      shippingMethod === 'express'
        ? calculatedSubtotal >= settings.freeExpressThreshold
          ? 0
          : settings.expressShippingFee
        : calculatedSubtotal >= settings.freeEconomyThreshold
          ? 0
          : settings.economyShippingFee;

    const totalAmount = Number((calculatedSubtotal + shippingCost).toFixed(2));

    for (const { product, qty } of matchedProducts) {
      product.stockCount -= qty;
      product.soldCount += qty;
    }

    const orderNumber = `GLZ-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const newOrder = {
      id: `ord_${crypto.randomBytes(6).toString('hex')}`,
      userId: req.user.id,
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

  app.get('/api/orders/my-orders', requireAuth, (req, res) => {
    const store = getStore();
    const userOrders = store.orders
      .filter((o) => o.userId === req.user.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(userOrders);
  });

  // Explicitly block buyer CSV download requests; CSV export is admin-only
  app.get('/api/orders/:id/shopify-csv', (_req, res) => {
    res.status(403).json({ message: 'CSV order exports are restricted to store administrators.' });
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
      status: 'New',
      adminNotes: '',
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
  const httpServer = http.createServer(app);

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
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
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`B2B Wholesale server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
