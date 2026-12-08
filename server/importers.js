import ExcelJS from 'exceljs';
import mammoth from 'mammoth';
import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  BorderStyle,
} from 'docx';
import { CATEGORY_DEFAULT_IMAGES } from './store.js';

export const ALLOWED_CATEGORIES = [
  'Bracelets',
  'Necklaces',
  'Earrings',
  'Rings',
  'Charms',
  'Ear Cuffs',
  'Brooches',
  'Anklets',
  "Men's Jewelry",
];

export const ALLOWED_BRANDS = [
  'Intensity',
  'Bangles',
  'Ear Stack',
  'Prime Code',
  'Crystallic',
  'Dopamine',
  'Charm Bar',
];

export const ALLOWED_MATERIALS = ['18K Gold-Plated Steel', 'Uncoated Steel'];
export const ALLOWED_INSERTS = ['None', 'Cubic Zirconia', 'Natural Pearl', 'Enamel', 'Crystal Glass'];
export const ALLOWED_BADGES = ['Bestseller', 'New', 'Sale'];

const HEADER_ALIASES = {
  sku: 'sku',
  'sku code': 'sku',
  'item code': 'sku',
  code: 'sku',
  model: 'sku',
  article: 'sku',
  'variant sku': 'sku',

  title: 'title',
  name: 'title',
  'product name': 'title',
  'product title': 'title',
  'item name': 'title',

  description: 'description',
  desc: 'description',
  details: 'description',
  overview: 'description',

  category: 'category',
  type: 'category',
  department: 'category',

  brand: 'brand',
  collection: 'brand',
  line: 'brand',
  vendor: 'brand',

  material: 'material',
  finish: 'material',
  metal: 'material',

  price: 'price',
  'wholesale price': 'price',
  'unit price': 'price',
  cost: 'price',
  'price usd': 'price',
  'wholesale usd': 'price',

  'original price': 'originalPrice',
  'compare at price': 'originalPrice',
  'old price': 'originalPrice',
  originalprice: 'originalPrice',

  stock: 'stockCount',
  stockcount: 'stockCount',
  'stock count': 'stockCount',
  qty: 'stockCount',
  quantity: 'stockCount',
  inventory: 'stockCount',

  length: 'lengthCm',
  'length cm': 'lengthCm',
  lengthcm: 'lengthCm',
  size: 'lengthCm',

  width: 'widthCm',
  'width cm': 'widthCm',
  widthcm: 'widthCm',

  inserts: 'inserts',
  insert: 'inserts',
  stone: 'inserts',
  stones: 'inserts',

  mass: 'massGrams',
  'mass grams': 'massGrams',
  massgrams: 'massGrams',
  weight: 'massGrams',
  grams: 'massGrams',

  badges: 'badges',
  badge: 'badges',
  tags: 'badges',
  tag: 'badges',

  image: 'image',
  'image url': 'image',
  images: 'image',
  photo: 'image',
};

function normalizeHeaderKey(raw) {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');
  return HEADER_ALIASES[cleaned] || null;
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)));
}

function stripHtmlTags(html) {
  return decodeHtmlEntities(String(html || '').replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function parseNumeric(value, fallback = NaN) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const cleaned = String(value ?? '')
    .replace(/[^0-9.-]/g, '')
    .trim();
  if (!cleaned) return fallback;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function isSafeImageUrl(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/uploads/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function matchCategory(raw) {
  const input = String(raw || '').trim();
  if (!input) return 'Necklaces';
  const lower = input.toLowerCase();
  const exact = ALLOWED_CATEGORIES.find((c) => c.toLowerCase() === lower);
  if (exact) return exact;
  if (lower.includes('bracelet') || lower.includes('bangle') || lower.includes('cuff')) return 'Bracelets';
  if (lower.includes('necklace') || lower.includes('chain') || lower.includes('pendant')) return 'Necklaces';
  if (lower.includes('ear cuff')) return 'Ear Cuffs';
  if (lower.includes('earring') || lower.includes('hoop') || lower.includes('stud')) return 'Earrings';
  if (lower.includes('ring') || lower.includes('band')) return 'Rings';
  if (lower.includes('charm')) return 'Charms';
  if (lower.includes('brooch') || lower.includes('pin')) return 'Brooches';
  if (lower.includes('anklet')) return 'Anklets';
  if (lower.includes('men')) return "Men's Jewelry";
  return input.slice(0, 48);
}

function matchBrand(raw) {
  const input = String(raw || '').trim();
  if (!input) return 'Intensity';
  const exact = ALLOWED_BRANDS.find((b) => b.toLowerCase() === input.toLowerCase());
  return exact || input.slice(0, 48);
}

function matchMaterial(raw) {
  const input = String(raw || '').trim();
  if (!input) return '18K Gold-Plated Steel';
  const lower = input.toLowerCase();
  if (lower.includes('uncoated') || lower.includes('raw') || lower.includes('silver')) {
    return 'Uncoated Steel';
  }
  return '18K Gold-Plated Steel';
}

function matchInserts(raw) {
  const input = String(raw || '').trim();
  if (!input) return 'None';
  const exact = ALLOWED_INSERTS.find((i) => i.toLowerCase() === input.toLowerCase());
  if (exact) return exact;
  const lower = input.toLowerCase();
  if (lower.includes('zircon') || lower.includes('cz')) return 'Cubic Zirconia';
  if (lower.includes('pearl')) return 'Natural Pearl';
  if (lower.includes('enamel')) return 'Enamel';
  if (lower.includes('crystal') || lower.includes('glass')) return 'Crystal Glass';
  return 'None';
}

function parseBadges(raw) {
  if (Array.isArray(raw)) {
    return raw
      .map((b) => String(b || '').trim().slice(0, 32))
      .filter(Boolean);
  }
  const str = String(raw || '').trim();
  if (!str) return [];
  return str
    .split(/[,;|/]/)
    .map((s) => s.trim())
    .map((s) => ALLOWED_BADGES.find((b) => b.toLowerCase() === s.toLowerCase()) || s.slice(0, 32))
    .filter(Boolean);
}

export function normalizeProductCandidate(rawObj, existingSkuSet = new Set(), rowNumber = 1) {
  const warnings = [];
  const errors = [];

  const sku = String(rawObj.sku ?? '').trim();
  const title = String(rawObj.title ?? '').trim();
  const category = matchCategory(rawObj.category);
  const brand = matchBrand(rawObj.brand);
  const material = matchMaterial(rawObj.material);
  const price = parseNumeric(rawObj.price, NaN);
  const originalPriceNum = parseNumeric(rawObj.originalPrice, NaN);
  const originalPrice = Number.isFinite(originalPriceNum) && originalPriceNum > 0 ? Number(originalPriceNum.toFixed(2)) : null;
  const stockRaw = parseNumeric(rawObj.stockCount, 25);
  const stockCount = Number.isFinite(stockRaw) && stockRaw >= 0 ? Math.floor(stockRaw) : 25;
  const description =
    String(rawObj.description ?? '').trim() ||
    `${title || 'Waterproof wholesale jewelry model'} crafted in ${material} (${category} · ${brand} collection).`;

  const lengthCm = String(rawObj.lengthCm ?? rawObj.specs?.lengthCm ?? '40.0').trim() || '40.0';
  const widthCm = String(rawObj.widthCm ?? rawObj.specs?.widthCm ?? '0.6').trim() || '0.6';
  const inserts = matchInserts(rawObj.inserts ?? rawObj.specs?.inserts);
  const massParsed = parseNumeric(rawObj.massGrams ?? rawObj.specs?.massGrams, 10.0);
  const massGrams = Number.isFinite(massParsed) && massParsed > 0 ? Number(massParsed.toFixed(1)) : 10.0;
  const badges = parseBadges(rawObj.badges);

  const rawImageField = Array.isArray(rawObj.images) ? rawObj.images[0] : rawObj.image;
  const defaultImages = CATEGORY_DEFAULT_IMAGES[category] || CATEGORY_DEFAULT_IMAGES.Necklaces;
  const images = isSafeImageUrl(rawImageField)
    ? [String(rawImageField).trim(), defaultImages[0]]
    : [...defaultImages];

  if (!sku) errors.push('Missing SKU');
  if (!title) errors.push('Missing product title');
  if (!Number.isFinite(price) || price <= 0) errors.push('Valid positive wholesale price required');

  const isExistingSku = Boolean(sku && existingSkuSet.has(sku.toLowerCase()));
  if (isExistingSku) {
    warnings.push('SKU already exists in catalog');
  }

  return {
    rowNumber,
    sku,
    title,
    description,
    category,
    brand,
    material,
    price: Number.isFinite(price) && price > 0 ? Number(price.toFixed(2)) : 0,
    originalPrice,
    stockCount,
    images,
    specs: {
      lengthCm,
      widthCm,
      inserts,
      massGrams,
      coating:
        material === 'Uncoated Steel'
          ? 'Raw Mirror-Polished 316L Surgical Steel (Zero Plating)'
          : 'PVD 18K Real Gold (Waterproof, Hypoallergenic, Nickel-Free)',
      baseMetal: '316L Surgical Stainless Steel',
    },
    badges,
    isExistingSku,
    errors,
    warnings,
  };
}

function parseCsvMatrix(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((v) => v !== '')) rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((v) => v !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((v) => v !== '')) rows.push(row);
  return rows;
}

function mapMatrixToRawProducts(matrix) {
  if (!matrix || matrix.length < 2) return [];
  // Find header row (first row with at least 2 recognized headers)
  let headerRowIndex = 0;
  let headerKeys = [];
  for (let r = 0; r < Math.min(matrix.length, 5); r++) {
    const mapped = matrix[r].map((h) => normalizeHeaderKey(h));
    const recognizedCount = mapped.filter(Boolean).length;
    if (recognizedCount >= 2) {
      headerRowIndex = r;
      headerKeys = mapped;
      break;
    }
  }
  if (headerKeys.filter(Boolean).length === 0) {
    // Fallback to standard template column order
    headerKeys = ['sku', 'title', 'category', 'brand', 'material', 'price', 'stockCount', 'description'];
    headerRowIndex = 0;
  }

  const results = [];
  for (let r = headerRowIndex + 1; r < matrix.length; r++) {
    const cells = matrix[r];
    if (!cells || cells.every((c) => !String(c || '').trim())) continue;
    const obj = {};
    for (let c = 0; c < headerKeys.length; c++) {
      const key = headerKeys[c];
      if (!key) continue;
      const val = cells[c];
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        obj[key] = typeof val === 'object' && val.text ? val.text : val;
      }
    }
    if (Object.keys(obj).length > 0) {
      results.push({ raw: obj, rowNumber: r + 1 });
    }
  }
  return results;
}

function extractCellValue(cellValue) {
  if (cellValue === null || cellValue === undefined) return '';
  if (typeof cellValue === 'object') {
    if (Array.isArray(cellValue.richText)) {
      return cellValue.richText.map((part) => part.text || '').join('');
    }
    if ('result' in cellValue && cellValue.result !== undefined) {
      return cellValue.result;
    }
    if ('text' in cellValue && cellValue.text !== undefined) {
      return cellValue.text;
    }
  }
  return cellValue;
}

async function parseExcelBuffer(buffer) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets.find((ws) => ws.rowCount > 0);
  if (!sheet) return [];

  const matrix = [];
  sheet.eachRow({ includeEmpty: false }, (row) => {
    const values = [];
    for (let col = 1; col <= row.cellCount; col++) {
      values.push(extractCellValue(row.getCell(col).value));
    }
    if (values.some((v) => String(v ?? '').trim() !== '')) {
      matrix.push(values);
    }
  });
  return mapMatrixToRawProducts(matrix);
}

function parseDocxHtmlTables(html) {
  const allRows = [];
  const tableMatches = html.match(/<table[\s\S]*?<\/table>/gi) || [];

  for (const tableHtml of tableMatches) {
    const matrix = [];
    const trMatches = tableHtml.match(/<tr[\s\S]*?<\/tr>/gi) || [];
    for (const trHtml of trMatches) {
      const cellMatches = trHtml.match(/<t[hd][^>]*>[\s\S]*?<\/t[hd]>/gi) || [];
      const rowValues = cellMatches.map((cellHtml) => stripHtmlTags(cellHtml));
      if (rowValues.some((v) => v !== '')) {
        matrix.push(rowValues);
      }
    }
    const mapped = mapMatrixToRawProducts(matrix);
    allRows.push(...mapped);
  }
  return allRows;
}

function parseDocxKeyValueText(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim());

  const records = [];
  let current = {};
  let blockIndex = 1;

  const flushCurrent = () => {
    if (Object.keys(current).length >= 2) {
      records.push({ raw: current, rowNumber: blockIndex++ });
    }
    current = {};
  };

  for (const line of lines) {
    if (!line || /^-{3,}$/.test(line)) {
      flushCurrent();
      continue;
    }
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0 && colonIdx < 32) {
      const rawKey = line.slice(0, colonIdx).replace(/^[-•*\d.)\s]+/, '');
      const val = line.slice(colonIdx + 1).trim();
      const mappedKey = normalizeHeaderKey(rawKey);
      if (mappedKey && val) {
        if (mappedKey === 'sku' && current.sku) {
          flushCurrent();
        }
        current[mappedKey] = val;
      }
    }
  }
  flushCurrent();
  return records;
}

async function parseDocxBuffer(buffer) {
  const htmlResult = await mammoth.convertToHtml({ buffer });
  const tableRecords = parseDocxHtmlTables(htmlResult.value || '');
  if (tableRecords.length > 0) {
    return tableRecords;
  }
  const textResult = await mammoth.extractRawText({ buffer });
  return parseDocxKeyValueText(textResult.value || '');
}

export async function parseUploadedCatalogFile(file, existingSkuSet) {
  const ext = (file.originalname || '').split('.').pop()?.toLowerCase() || '';
  let rawEntries = [];

  if (ext === 'xlsx') {
    rawEntries = await parseExcelBuffer(file.buffer);
  } else if (ext === 'csv') {
    const csvText = file.buffer.toString('utf8').replace(/^\uFEFF/, '');
    rawEntries = mapMatrixToRawProducts(parseCsvMatrix(csvText));
  } else if (ext === 'docx') {
    rawEntries = await parseDocxBuffer(file.buffer);
  } else {
    throw new Error('Unsupported file format. Please upload an Excel (.xlsx), CSV (.csv), or Word (.docx) file.');
  }

  return rawEntries.map(({ raw, rowNumber }) =>
    normalizeProductCandidate(raw, existingSkuSet, rowNumber)
  );
}

const TEMPLATE_COLUMNS = [
  'SKU',
  'Title',
  'Category',
  'Brand',
  'Material',
  'Price',
  'Original Price',
  'Stock',
  'Length Cm',
  'Width Cm',
  'Inserts',
  'Mass Grams',
  'Badges',
  'Description',
];

const TEMPLATE_SAMPLE_ROWS = [
  [
    '99201-4',
    'Sculpted Rope Chain Waterproof Toggle Bracelet in 18K PVD Gold',
    'Bracelets',
    'Intensity',
    '18K Gold-Plated Steel',
    '5.90',
    '7.20',
    '120',
    '18.5',
    '0.5',
    'None',
    '16.4',
    'New, Bestseller',
    'Waterproof 316L surgical steel rope bracelet with front T-bar toggle clasp.',
  ],
  [
    '99315-8',
    'Minimalist Baguette Solitaire Pendant Necklace in Raw 316L Steel',
    'Necklaces',
    'Crystallic',
    'Uncoated Steel',
    '6.10',
    '',
    '95',
    '42.0 + 5.0',
    '0.7',
    'Cubic Zirconia',
    '9.2',
    'New',
    'Mirror-polished uncoated surgical stainless steel chain with channel-set baguette zirconia.',
  ],
];

export async function generateSampleExcelBuffer() {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Wholesale Products');
  sheet.addRow(TEMPLATE_COLUMNS);
  for (const row of TEMPLATE_SAMPLE_ROWS) {
    sheet.addRow(row);
  }

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };
  sheet.columns.forEach((col, idx) => {
    col.width = idx === 1 || idx === 13 ? 38 : 18;
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

export async function generateSampleDocxBuffer(siteName = 'GLOZZO') {
  const makeCell = (text, bold = false) =>
    new TableCell({
      borders: {
        top: { style: BorderStyle.SINGLE, size: 1, color: 'D4D4D4' },
        bottom: { style: BorderStyle.SINGLE, size: 1, color: 'D4D4D4' },
        left: { style: BorderStyle.SINGLE, size: 1, color: 'D4D4D4' },
        right: { style: BorderStyle.SINGLE, size: 1, color: 'D4D4D4' },
      },
      children: [
        new Paragraph({
          children: [new TextRun({ text: String(text), bold, size: 18 })],
        }),
      ],
    });

  const docxColumns = ['SKU', 'Title', 'Category', 'Brand', 'Material', 'Price', 'Stock', 'Description'];
  const docxRows = [
    new TableRow({
      children: docxColumns.map((header) => makeCell(header, true)),
    }),
    ...TEMPLATE_SAMPLE_ROWS.map(
      (r) =>
        new TableRow({
          children: [r[0], r[1], r[2], r[3], r[4], r[5], r[7], r[13]].map((val) => makeCell(val, false)),
        })
    ),
  ];

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            children: [
              new TextRun({
                text: `${siteName} Wholesale Bulk Product Import Template (DOCX)`,
                bold: true,
                size: 28,
              }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({
                text: 'Add one product per row in the table below, then upload this .docx file in the Admin Dashboard -> Bulk Import tab.',
                size: 20,
              }),
            ],
          }),
          new Paragraph({ text: '' }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: docxRows,
          }),
        ],
      },
    ],
  });

  return await Packer.toBuffer(doc);
}
