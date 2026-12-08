import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  Wrench,
  FileText,
  Truck,
  ShieldCheck,
} from 'lucide-react';
import { adminRequest, ApiError } from '../../lib/api.js';
import { useSiteSettings } from '../../context/SiteSettingsContext.jsx';

const AdminPagesMaintenancePanel = () => {
  const { settings, setSettings } = useSiteSettings();
  const [maintenanceMode, setMaintenanceMode] = useState(settings.maintenanceMode);
  const [tradePages, setTradePages] = useState(settings.tradePages);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  useEffect(() => {
    setMaintenanceMode(settings.maintenanceMode);
    setTradePages(settings.tradePages);
  }, [settings]);

  const isDirty =
    JSON.stringify(maintenanceMode) !== JSON.stringify(settings.maintenanceMode) ||
    JSON.stringify(tradePages) !== JSON.stringify(settings.tradePages);

  const updateTermBlock = (idx, field, value) => {
    setTradePages((prev) => ({
      ...prev,
      termsBlocks: (prev.termsBlocks || []).map((block, i) =>
        i === idx ? { ...block, [field]: value } : block
      ),
    }));
  };

  const addTermBlock = () => {
    setTradePages((prev) => ({
      ...prev,
      termsBlocks: [
        ...(prev.termsBlocks || []),
        {
          title: `0${(prev.termsBlocks?.length || 0) + 1}. Wholesale Policy`,
          body: '',
        },
      ],
    }));
  };

  const removeTermBlock = (idx) => {
    setTradePages((prev) => ({
      ...prev,
      termsBlocks: (prev.termsBlocks || []).filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    try {
      const cleanedTerms = (tradePages.termsBlocks || []).filter(
        (b) => b.title.trim() && b.body.trim()
      );
      const updated = await adminRequest('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          maintenanceMode,
          tradePages: {
            ...tradePages,
            termsBlocks: cleanedTerms,
          },
        }),
      });
      setSettings(updated);
      setStatusMessage({
        type: 'success',
        text: 'Maintenance mode settings and Trade Info policy pages saved live.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to save page settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setMaintenanceMode(settings.maintenanceMode);
    setTradePages(settings.tradePages);
    setStatusMessage(null);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {statusMessage && (
        <div
          role="status"
          className={`p-3.5 text-xs flex items-center gap-2 border ${
            statusMessage.type === 'success'
              ? 'bg-[#F6F1E6] border-[#B89348]/60 text-[#111111]'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {statusMessage.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* 1. Store Maintenance Mode */}
      <div
        className={`border p-6 space-y-5 ${
          maintenanceMode?.enabled ? 'border-[#B89348] bg-[#F6F1E6]/45' : 'border-[#E6E4DF] bg-white'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E6E4DF]">
          <div className="flex items-center gap-2.5">
            <Wrench className="w-4 h-4 text-brand-accent" />
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111111]">Store Maintenance Mode</h2>
              <p className="text-xs text-[#5C5B57] mt-0.5">
                Temporarily close the public storefront and checkout while keeping this Admin Dashboard accessible.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#111111] cursor-pointer select-none border border-[#E6E4DF] bg-white px-4 py-2.5">
            <input
              type="checkbox"
              checked={Boolean(maintenanceMode?.enabled)}
              onChange={(e) => setMaintenanceMode({ ...maintenanceMode, enabled: e.target.checked })}
              className="accent-[#111111] w-4 h-4"
            />
            <span>{maintenanceMode?.enabled ? 'Maintenance Active (Store Closed)' : 'Storefront Online'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5">
            <label htmlFor="maint-headline" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Maintenance Headline
            </label>
            <input
              id="maint-headline"
              type="text"
              maxLength={110}
              value={maintenanceMode?.headline || ''}
              onChange={(e) => setMaintenanceMode({ ...maintenanceMode, headline: e.target.value })}
              className="w-full border border-[#E6E4DF] bg-white focus:border-[#111111] px-3 py-2 text-xs outline-none"
            />
          </div>
          <div className="md:col-span-7">
            <label htmlFor="maint-message" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Buyer Message
            </label>
            <textarea
              id="maint-message"
              rows={2}
              maxLength={500}
              value={maintenanceMode?.message || ''}
              onChange={(e) => setMaintenanceMode({ ...maintenanceMode, message: e.target.value })}
              className="w-full border border-[#E6E4DF] bg-white focus:border-[#111111] px-3 py-2 text-xs outline-none resize-y"
            />
          </div>
        </div>
      </div>

      {/* 2. Wholesale Trade Terms Blocks */}
      <div className="border border-[#E6E4DF] bg-white p-6 space-y-5">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E6E4DF]">
          <div className="flex items-center gap-2.5">
            <FileText className="w-4 h-4 text-brand-accent" />
            <div>
              <h3 className="font-display text-xl font-semibold text-[#111111]">Trade Info — Wholesale Terms</h3>
              <p className="text-xs text-[#5C5B57] mt-0.5">
                Shown in the &ldquo;Trade Terms&rdquo; tab of <span className="font-mono">/info</span>.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={(tradePages.termsBlocks || []).length >= 8}
            onClick={addTermBlock}
            className="border border-[#E6E4DF] hover:border-[#111111] text-[#111111] px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Section</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(tradePages.termsBlocks || []).map((block, idx) => (
            <div key={idx} className="border border-[#E6E4DF] bg-[#F7F6F3]/50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  maxLength={100}
                  value={block.title}
                  onChange={(e) => updateTermBlock(idx, 'title', e.target.value)}
                  placeholder="Section heading"
                  className="flex-1 border border-[#E6E4DF] bg-white focus:border-[#111111] px-3 py-1.5 text-xs font-semibold outline-none"
                />
                {(tradePages.termsBlocks || []).length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeTermBlock(idx)}
                    aria-label="Delete term section"
                    className="p-1.5 border border-[#E6E4DF] bg-white hover:border-red-600 hover:text-red-700 text-[#5C5B57]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <textarea
                rows={4}
                maxLength={600}
                value={block.body}
                onChange={(e) => updateTermBlock(idx, 'body', e.target.value)}
                placeholder="Wholesale terms detail..."
                className="w-full border border-[#E6E4DF] bg-white focus:border-[#111111] px-3 py-2 text-xs outline-none resize-y"
              />
            </div>
          ))}
        </div>
      </div>

      {/* 3. Delivery Copy & Warranty Copy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border border-[#E6E4DF] bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 pb-4 border-b border-[#E6E4DF]">
            <Truck className="w-4 h-4 text-brand-accent" />
            <div>
              <h3 className="font-display text-xl font-semibold text-[#111111]">Worldwide Delivery Page</h3>
              <p className="text-[11px] text-[#5C5B57]">Shipping fees and thresholds are controlled under Wholesale Rules.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="eco-transit" className="block text-xs font-semibold text-[#111111] mb-1.5">
                Economy Transit Window
              </label>
              <input
                id="eco-transit"
                type="text"
                maxLength={60}
                value={tradePages.economyTransit || ''}
                onChange={(e) => setTradePages({ ...tradePages, economyTransit: e.target.value })}
                placeholder="7–14 business days"
                className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 text-xs outline-none"
              />
            </div>
            <div>
              <label htmlFor="exp-transit" className="block text-xs font-semibold text-[#111111] mb-1.5">
                Express Transit Window
              </label>
              <input
                id="exp-transit"
                type="text"
                maxLength={60}
                value={tradePages.expressTransit || ''}
                onChange={(e) => setTradePages({ ...tradePages, expressTransit: e.target.value })}
                placeholder="3–5 business days"
                className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 text-xs outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="shipping-note" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Dispatch &amp; Packaging Note
            </label>
            <textarea
              id="shipping-note"
              rows={4}
              maxLength={400}
              value={tradePages.shippingNote || ''}
              onChange={(e) => setTradePages({ ...tradePages, shippingNote: e.target.value })}
              className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 text-xs outline-none resize-y"
            />
          </div>
        </div>

        <div className="border border-[#E6E4DF] bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 pb-4 border-b border-[#E6E4DF]">
            <ShieldCheck className="w-4 h-4 text-brand-accent" />
            <div>
              <h3 className="font-display text-xl font-semibold text-[#111111]">Quality &amp; Warranty Policy</h3>
              <p className="text-[11px] text-[#5C5B57]">Use blank lines to separate paragraphs.</p>
            </div>
          </div>

          <div>
            <label htmlFor="warranty-title" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Warranty Headline
            </label>
            <input
              id="warranty-title"
              type="text"
              maxLength={120}
              value={tradePages.warrantyTitle || ''}
              onChange={(e) => setTradePages({ ...tradePages, warrantyTitle: e.target.value })}
              className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 text-xs outline-none"
            />
          </div>

          <div>
            <label htmlFor="warranty-body" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Warranty Terms Body
            </label>
            <textarea
              id="warranty-body"
              rows={6}
              maxLength={1800}
              value={tradePages.warrantyBody || ''}
              onChange={(e) => setTradePages({ ...tradePages, warrantyBody: e.target.value })}
              className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 text-xs outline-none resize-y"
            />
          </div>
        </div>
      </div>

      {/* Save Bar */}
      <div className="border border-[#E6E4DF] bg-white p-5 flex items-center justify-end gap-3">
        <button
          type="button"
          disabled={!isDirty || saving}
          onClick={handleDiscard}
          className="border border-[#E6E4DF] hover:border-[#111111] text-[#111111] px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-40"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Discard</span>
        </button>
        <button
          type="submit"
          disabled={!isDirty || saving}
          className="bg-[#111111] hover-bg-brand-accent text-white px-6 py-2.5 text-xs font-semibold tracking-wide inline-flex items-center gap-2 transition-colors disabled:opacity-40"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : 'Save Pages & Maintenance'}</span>
        </button>
      </div>
    </form>
  );
};

export default AdminPagesMaintenancePanel;
