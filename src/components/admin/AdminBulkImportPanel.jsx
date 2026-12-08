import React, { useMemo, useRef, useState } from 'react';
import {
  Upload,
  FileSpreadsheet,
  FileText,
  Download,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { adminDownloadBlob, adminRequest, ApiError } from '../../lib/api.js';
import { useSiteSettings } from '../../context/SiteSettingsContext.jsx';

const MATERIALS = ['18K Gold-Plated Steel', 'Uncoated Steel'];

function validateRowClient(row, existingSkuSet) {
  const errors = [];
  const sku = String(row.sku || '').trim();
  const title = String(row.title || '').trim();
  const price = Number(row.price);
  if (!sku) errors.push('Missing SKU');
  if (!title) errors.push('Missing title');
  if (!Number.isFinite(price) || price <= 0) errors.push('Price > 0 required');
  const isExistingSku = Boolean(sku && existingSkuSet.has(sku.toLowerCase()));
  return { errors, isExistingSku };
}

const AdminBulkImportPanel = ({ existingSkus = [], onImportComplete }) => {
  const { settings } = useSiteSettings();
  const categories = settings.categories?.length ? settings.categories : ['Necklaces', 'Bracelets', 'Earrings', 'Rings'];
  const brands = settings.collections?.length ? settings.collections : ['Intensity'];
  const fileInputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState(null);
  const [fileName, setFileName] = useState('');
  const [rows, setRows] = useState([]);
  const [duplicateStrategy, setDuplicateStrategy] = useState('skip');
  const [error, setError] = useState('');
  const [importSummary, setImportSummary] = useState(null);

  const existingSkuSet = useMemo(
    () => new Set(existingSkus.map((s) => String(s || '').trim().toLowerCase())),
    [existingSkus]
  );

  const evaluatedRows = useMemo(
    () =>
      rows.map((row) => {
        const { errors, isExistingSku } = validateRowClient(row, existingSkuSet);
        return { ...row, errors, isExistingSku };
      }),
    [rows, existingSkuSet]
  );

  const stats = useMemo(() => {
    const total = evaluatedRows.length;
    const errorCount = evaluatedRows.filter((r) => r.errors.length > 0).length;
    const duplicateCount = evaluatedRows.filter((r) => r.errors.length === 0 && r.isExistingSku).length;
    const readyCount = evaluatedRows.filter((r) => r.errors.length === 0).length;
    return { total, errorCount, duplicateCount, readyCount };
  }, [evaluatedRows]);

  const handleTemplateDownload = async (format) => {
    setDownloadingTemplate(format);
    setError('');
    try {
      const path = format === 'excel' ? '/admin/templates/excel' : '/admin/templates/docx';
      const filename =
        format === 'excel' ? 'wholesale-products-template.xlsx' : 'wholesale-products-template.docx';
      const blob = await adminDownloadBlob(path);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to download template.');
    } finally {
      setDownloadingTemplate(null);
    }
  };

  const uploadAndParseFile = async (file) => {
    if (!file) return;
    setError('');
    setImportSummary(null);
    setParsing(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const result = await adminRequest('/admin/products/parse-import', {
        method: 'POST',
        body: formData,
      });

      const parsedRows = (result.rows || []).map((r, idx) => ({
        _clientId: `imp_${Date.now()}_${idx}`,
        rowNumber: r.rowNumber ?? idx + 1,
        sku: r.sku || '',
        title: r.title || '',
        category: r.category || 'Necklaces',
        brand: r.brand || 'Intensity',
        material: r.material || '18K Gold-Plated Steel',
        price: r.price > 0 ? String(r.price) : '',
        originalPrice: r.originalPrice ? String(r.originalPrice) : '',
        stockCount: String(r.stockCount ?? 25),
        description: r.description || '',
        specs: r.specs || { lengthCm: '40.0', widthCm: '0.6', inserts: 'None', massGrams: 10 },
        badges: r.badges || [],
        images: r.images || [],
      }));

      setFileName(result.fileName || file.name);
      setRows(parsedRows);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to parse uploaded file.');
    } finally {
      setParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (selected) uploadAndParseFile(selected);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) uploadAndParseFile(dropped);
  };

  const updateRowField = (clientId, field, value) => {
    setRows((prev) => prev.map((r) => (r._clientId === clientId ? { ...r, [field]: value } : r)));
  };

  const removeRow = (clientId) => {
    setRows((prev) => prev.filter((r) => r._clientId !== clientId));
  };

  const addBlankRow = () => {
    setRows((prev) => [
      ...prev,
      {
        _clientId: `imp_manual_${Date.now()}`,
        rowNumber: prev.length + 1,
        sku: '',
        title: '',
        category: 'Necklaces',
        brand: 'Intensity',
        material: '18K Gold-Plated Steel',
        price: '5.50',
        originalPrice: '',
        stockCount: '50',
        description: '',
        specs: { lengthCm: '42.0', widthCm: '0.5', inserts: 'None', massGrams: 10 },
        badges: ['New'],
        images: [],
      },
    ]);
  };

  const handleCommitImport = async () => {
    const validPayload = evaluatedRows
      .filter((r) => r.errors.length === 0)
      .map((r) => ({
        sku: r.sku.trim(),
        title: r.title.trim(),
        category: r.category,
        brand: r.brand,
        material: r.material,
        price: Number(r.price),
        originalPrice: r.originalPrice ? Number(r.originalPrice) : null,
        stockCount: Math.max(0, Number.parseInt(r.stockCount, 10) || 0),
        description: r.description.trim(),
        specs: r.specs,
        badges: r.badges,
        images: r.images,
      }));

    if (validPayload.length === 0) {
      setError('Fix validation errors on at least one row before importing.');
      return;
    }

    setCommitting(true);
    setError('');
    setImportSummary(null);

    try {
      const res = await adminRequest('/admin/products/bulk', {
        method: 'POST',
        body: JSON.stringify({
          products: validPayload,
          duplicateStrategy,
        }),
      });
      setImportSummary(res);
      setRows([]);
      setFileName('');
      if (onImportComplete) await onImportComplete();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Bulk product import failed.');
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 border border-[#E6E4DF] bg-white p-6 space-y-5">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#111111]">Bulk Product Importer</h2>
            <p className="text-xs text-[#5C5B57] mt-1">
              Upload an Excel spreadsheet (<span className="font-mono">.xlsx</span> /{' '}
              <span className="font-mono">.csv</span>) or Microsoft Word document (<span className="font-mono">.docx</span>{' '}
              table or key-value blocks). Review and edit every parsed product before committing to the catalog.
            </p>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
            }}
            className={`border border-dashed p-8 text-center cursor-pointer transition-colors ${
              dragging
                ? 'border-[#B89348] bg-[#F6F1E6]'
                : 'border-[#CFCBC2] bg-[#F7F6F3] hover:border-[#111111]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.csv,.docx"
              onChange={handleFileChange}
              className="hidden"
            />
            <Upload className="w-6 h-6 text-[#B89348] mx-auto mb-3" />
            <p className="text-sm font-semibold text-[#111111]">
              {parsing ? 'Parsing catalog file...' : 'Drop an Excel (.xlsx), CSV, or Word (.docx) file here'}
            </p>
            <p className="text-xs text-[#5C5B57] mt-1">
              Or click to browse from your computer · Max 10 MB · Up to 500 SKUs per batch
            </p>
          </div>
        </div>

        <div className="lg:col-span-4 border border-[#E6E4DF] bg-white p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#111111]">Download Import Templates</h3>
            <p className="text-xs text-[#5C5B57] leading-relaxed">
              Use our pre-formatted templates with recognized columns (SKU, Title, Category, Brand, Material, Price,
              Stock, Description) for zero-friction parsing.
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              disabled={downloadingTemplate === 'excel'}
              onClick={() => handleTemplateDownload('excel')}
              className="w-full border border-[#E6E4DF] hover:border-[#111111] bg-[#F7F6F3] px-4 py-3 text-xs font-semibold text-[#111111] flex items-center justify-between transition-colors disabled:opacity-50"
            >
              <span className="inline-flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-800" />
                <span>Sample Excel Template (.xlsx)</span>
              </span>
              <Download className="w-3.5 h-3.5 text-[#5C5B57]" />
            </button>

            <button
              type="button"
              disabled={downloadingTemplate === 'docx'}
              onClick={() => handleTemplateDownload('docx')}
              className="w-full border border-[#E6E4DF] hover:border-[#111111] bg-[#F7F6F3] px-4 py-3 text-xs font-semibold text-[#111111] flex items-center justify-between transition-colors disabled:opacity-50"
            >
              <span className="inline-flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#B89348]" />
                <span>Sample Word Template (.docx)</span>
              </span>
              <Download className="w-3.5 h-3.5 text-[#5C5B57]" />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {importSummary && (
        <div
          role="status"
          className="p-5 bg-[#F6F1E6] border border-[#B89348]/60 text-xs text-[#111111] flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />
            <span className="font-semibold">
              Bulk import complete: {importSummary.addedCount} added, {importSummary.updatedCount} updated,{' '}
              {importSummary.skippedCount} skipped
              {importSummary.invalidCount > 0 ? `, ${importSummary.invalidCount} invalid` : ''}.
            </span>
          </div>
          <span className="font-mono text-[#5C5B57] tabular-nums">
            Live Catalog: {importSummary.totalCatalogSkus} SKUs
          </span>
        </div>
      )}

      {evaluatedRows.length > 0 && (
        <div className="border border-[#E6E4DF] bg-white">
          <div className="p-5 border-b border-[#E6E4DF] flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#F7F6F3]">
            <div>
              <p className="text-xs font-semibold text-[#111111]">
                Staging Preview · <span className="font-mono">{fileName || 'Manual Batch'}</span>
              </p>
              <p className="text-xs text-[#5C5B57] mt-1 font-mono tabular-nums">
                {stats.total} parsed · {stats.readyCount} valid · {stats.duplicateCount} existing SKU ·{' '}
                {stats.errorCount} error{stats.errorCount === 1 ? '' : 's'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs bg-white border border-[#E6E4DF] px-3 py-1.5">
                <span className="text-[#5C5B57] font-medium">Duplicate SKUs:</span>
                <select
                  aria-label="Duplicate SKU strategy"
                  value={duplicateStrategy}
                  onChange={(e) => setDuplicateStrategy(e.target.value)}
                  className="text-xs font-semibold text-[#111111] bg-transparent outline-none cursor-pointer"
                >
                  <option value="skip">Skip existing SKUs</option>
                  <option value="overwrite">Overwrite existing SKUs</option>
                </select>
              </div>

              <button
                type="button"
                onClick={addBlankRow}
                className="border border-[#E6E4DF] bg-white hover:border-[#111111] text-[#111111] px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Row</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRows([]);
                  setFileName('');
                }}
                className="border border-[#E6E4DF] bg-white hover:border-red-600 hover:text-red-700 text-[#5C5B57] px-3 py-2 text-xs font-semibold transition-colors"
              >
                Clear Batch
              </button>

              <button
                type="button"
                disabled={committing || stats.readyCount === 0}
                onClick={handleCommitImport}
                className="bg-[#111111] hover:bg-[#B89348] text-white px-5 py-2 text-xs font-semibold tracking-wide inline-flex items-center gap-2 transition-colors disabled:opacity-40"
              >
                {committing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>
                  {committing ? 'Importing...' : `Import ${stats.readyCount} Valid Product${stats.readyCount === 1 ? '' : 's'}`}
                </span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[1040px]">
              <thead className="bg-white border-b border-[#E6E4DF] text-[#5C5B57]">
                <tr>
                  <th className="py-3 px-3 font-semibold w-28">Status</th>
                  <th className="py-3 px-3 font-semibold w-28">SKU *</th>
                  <th className="py-3 px-3 font-semibold min-w-[210px]">Product Title *</th>
                  <th className="py-3 px-3 font-semibold w-32">Category</th>
                  <th className="py-3 px-3 font-semibold w-28">Collection</th>
                  <th className="py-3 px-3 font-semibold w-40">Material</th>
                  <th className="py-3 px-3 font-semibold w-24">Price ($) *</th>
                  <th className="py-3 px-3 font-semibold w-20">Stock</th>
                  <th className="py-3 px-3 font-semibold min-w-[200px]">Description</th>
                  <th className="py-3 px-3 font-semibold w-10 text-right">Del</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DF]">
                {evaluatedRows.map((row) => {
                  const hasErrors = row.errors.length > 0;
                  return (
                    <tr
                      key={row._clientId}
                      className={
                        hasErrors
                          ? 'bg-red-50/40'
                          : row.isExistingSku
                            ? 'bg-[#F6F1E6]/45'
                            : 'hover:bg-[#F7F6F3]/60'
                      }
                    >
                      <td className="py-2.5 px-3 align-top">
                        {hasErrors ? (
                          <span className="text-[11px] font-semibold text-red-700 leading-snug block">
                            {row.errors.join(' · ')}
                          </span>
                        ) : row.isExistingSku ? (
                          <span className="text-[11px] font-semibold text-[#8A6B29] leading-snug block">
                            {duplicateStrategy === 'overwrite' ? 'Will overwrite SKU' : 'Existing (will skip)'}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-emerald-800">Ready</span>
                        )}
                      </td>

                      <td className="py-2 px-2 align-top">
                        <input
                          type="text"
                          value={row.sku}
                          onChange={(e) => updateRowField(row._clientId, 'sku', e.target.value)}
                          placeholder="99201-4"
                          className="w-full font-mono border border-[#E6E4DF] focus:border-[#111111] bg-white px-2 py-1.5 text-xs outline-none"
                        />
                      </td>

                      <td className="py-2 px-2 align-top">
                        <input
                          type="text"
                          value={row.title}
                          onChange={(e) => updateRowField(row._clientId, 'title', e.target.value)}
                          placeholder="Product title"
                          className="w-full border border-[#E6E4DF] focus:border-[#111111] bg-white px-2 py-1.5 text-xs outline-none"
                        />
                      </td>

                      <td className="py-2 px-2 align-top">
                        <select
                          value={categories.includes(row.category) ? row.category : categories[0]}
                          onChange={(e) => updateRowField(row._clientId, 'category', e.target.value)}
                          className="w-full border border-[#E6E4DF] focus:border-[#111111] bg-white px-2 py-1.5 text-xs outline-none"
                        >
                          {categories.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-2 px-2 align-top">
                        <select
                          value={brands.includes(row.brand) ? row.brand : brands[0]}
                          onChange={(e) => updateRowField(row._clientId, 'brand', e.target.value)}
                          className="w-full border border-[#E6E4DF] focus:border-[#111111] bg-white px-2 py-1.5 text-xs outline-none"
                        >
                          {brands.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-2 px-2 align-top">
                        <select
                          value={MATERIALS.includes(row.material) ? row.material : '18K Gold-Plated Steel'}
                          onChange={(e) => updateRowField(row._clientId, 'material', e.target.value)}
                          className="w-full border border-[#E6E4DF] focus:border-[#111111] bg-white px-2 py-1.5 text-xs outline-none"
                        >
                          {MATERIALS.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-2 px-2 align-top">
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={row.price}
                          onChange={(e) => updateRowField(row._clientId, 'price', e.target.value)}
                          className="w-full font-mono tabular-nums border border-[#E6E4DF] focus:border-[#111111] bg-white px-2 py-1.5 text-xs outline-none"
                        />
                      </td>

                      <td className="py-2 px-2 align-top">
                        <input
                          type="number"
                          min="0"
                          value={row.stockCount}
                          onChange={(e) => updateRowField(row._clientId, 'stockCount', e.target.value)}
                          className="w-full font-mono tabular-nums border border-[#E6E4DF] focus:border-[#111111] bg-white px-2 py-1.5 text-xs outline-none"
                        />
                      </td>

                      <td className="py-2 px-2 align-top">
                        <input
                          type="text"
                          value={row.description}
                          onChange={(e) => updateRowField(row._clientId, 'description', e.target.value)}
                          placeholder="Optional product overview"
                          className="w-full border border-[#E6E4DF] focus:border-[#111111] bg-white px-2 py-1.5 text-xs outline-none"
                        />
                      </td>

                      <td className="py-2 px-2 align-top text-right">
                        <button
                          type="button"
                          onClick={() => removeRow(row._clientId)}
                          aria-label={`Remove row ${row.sku || row.rowNumber}`}
                          className="p-1.5 text-[#5C5B57] hover:text-red-700 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBulkImportPanel;
