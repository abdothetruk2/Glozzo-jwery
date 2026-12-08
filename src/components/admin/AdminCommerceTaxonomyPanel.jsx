import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Save,
  RotateCcw,
  Lock,
  Unlock,
  DollarSign,
  Tags,
  Plus,
  X,
} from 'lucide-react';
import { adminRequest, ApiError } from '../../lib/api.js';
import { useSiteSettings } from '../../context/SiteSettingsContext.jsx';

const TaxonomyEditorCard = ({ title, subtitle, items, onAdd, onRemove, placeholder, maxItems }) => {
  const [draft, setDraft] = useState('');

  const handleAdd = () => {
    const cleaned = draft.trim();
    if (!cleaned) return;
    if (items.some((i) => i.toLowerCase() === cleaned.toLowerCase())) {
      setDraft('');
      return;
    }
    if (items.length >= maxItems) return;
    onAdd(cleaned);
    setDraft('');
  };

  return (
    <div className="border border-[#E6E4DF] bg-[#F7F6F3]/60 p-5 flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        <div>
          <h4 className="text-xs font-semibold text-[#111111]">{title}</h4>
          <p className="text-[11px] text-[#5C5B57] mt-0.5">{subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {items.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 bg-white border border-[#E6E4DF] px-2.5 py-1 text-xs text-[#111111]"
            >
              <span>{item}</span>
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemove(item)}
                  aria-label={`Remove ${item}`}
                  className="text-[#5C5B57] hover:text-red-700"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 pt-2 border-t border-[#E6E4DF]">
        <input
          type="text"
          value={draft}
          maxLength={40}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder}
          className="flex-1 border border-[#E6E4DF] bg-white focus:border-[#111111] px-2.5 py-1.5 text-xs outline-none"
        />
        <button
          type="button"
          disabled={!draft.trim() || items.length >= maxItems}
          onClick={handleAdd}
          className="border border-[#111111] bg-[#111111] hover-bg-brand-accent text-white px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
        >
          <Plus className="w-3 h-3" />
          <span>Add</span>
        </button>
      </div>
    </div>
  );
};

const AdminCommerceTaxonomyPanel = () => {
  const { settings, setSettings } = useSiteSettings();
  const [form, setForm] = useState({
    requireLoginForPrices: settings.requireLoginForPrices,
    minOrderUsd: String(settings.minOrderUsd),
    economyShippingFee: String(settings.economyShippingFee),
    freeEconomyThreshold: String(settings.freeEconomyThreshold),
    expressShippingFee: String(settings.expressShippingFee),
    freeExpressThreshold: String(settings.freeExpressThreshold),
    categories: settings.categories || [],
    collections: settings.collections || [],
    badges: settings.badges || [],
  });
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  useEffect(() => {
    setForm({
      requireLoginForPrices: settings.requireLoginForPrices,
      minOrderUsd: String(settings.minOrderUsd),
      economyShippingFee: String(settings.economyShippingFee),
      freeEconomyThreshold: String(settings.freeEconomyThreshold),
      expressShippingFee: String(settings.expressShippingFee),
      freeExpressThreshold: String(settings.freeExpressThreshold),
      categories: settings.categories || [],
      collections: settings.collections || [],
      badges: settings.badges || [],
    });
  }, [settings]);

  const isDirty =
    form.requireLoginForPrices !== settings.requireLoginForPrices ||
    Number(form.minOrderUsd) !== settings.minOrderUsd ||
    Number(form.economyShippingFee) !== settings.economyShippingFee ||
    Number(form.freeEconomyThreshold) !== settings.freeEconomyThreshold ||
    Number(form.expressShippingFee) !== settings.expressShippingFee ||
    Number(form.freeExpressThreshold) !== settings.freeExpressThreshold ||
    JSON.stringify(form.categories) !== JSON.stringify(settings.categories || []) ||
    JSON.stringify(form.collections) !== JSON.stringify(settings.collections || []) ||
    JSON.stringify(form.badges) !== JSON.stringify(settings.badges || []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    try {
      const updated = await adminRequest('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          requireLoginForPrices: form.requireLoginForPrices,
          minOrderUsd: Number(form.minOrderUsd),
          economyShippingFee: Number(form.economyShippingFee),
          freeEconomyThreshold: Number(form.freeEconomyThreshold),
          expressShippingFee: Number(form.expressShippingFee),
          freeExpressThreshold: Number(form.freeExpressThreshold),
          categories: form.categories,
          collections: form.collections,
          badges: form.badges,
        }),
      });
      setSettings(updated);
      setStatusMessage({
        type: 'success',
        text: 'Wholesale pricing rules, shipping thresholds, and catalog taxonomy saved live.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to save wholesale rules.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setForm({
      requireLoginForPrices: settings.requireLoginForPrices,
      minOrderUsd: String(settings.minOrderUsd),
      economyShippingFee: String(settings.economyShippingFee),
      freeEconomyThreshold: String(settings.freeEconomyThreshold),
      expressShippingFee: String(settings.expressShippingFee),
      freeExpressThreshold: String(settings.freeExpressThreshold),
      categories: settings.categories || [],
      collections: settings.collections || [],
      badges: settings.badges || [],
    });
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

      {/* 1. Price Visibility & B2B Gating */}
      <div className="border border-[#E6E4DF] bg-white p-6 space-y-5">
        <div className="flex items-center gap-2.5 pb-4 border-b border-[#E6E4DF]">
          {form.requireLoginForPrices ? (
            <Lock className="w-4 h-4 text-brand-accent" />
          ) : (
            <Unlock className="w-4 h-4 text-emerald-800" />
          )}
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#111111]">Wholesale Price Visibility</h2>
            <p className="text-xs text-[#5C5B57] mt-0.5">
              Control whether visitors must sign in to view unit wholesale prices and add items to cart. Enforced on both server API and storefront UI.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setForm({ ...form, requireLoginForPrices: true })}
            className={`text-left p-4 border transition-colors ${
              form.requireLoginForPrices
                ? 'border-[#111111] bg-[#F7F6F3]'
                : 'border-[#E6E4DF] hover:border-[#111111] bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#111111] inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-brand-accent" />
                <span>Login-Only Prices (Gated B2B)</span>
              </span>
              {form.requireLoginForPrices && (
                <span className="text-[11px] font-mono font-semibold text-brand-accent">Active</span>
              )}
            </div>
            <p className="text-[11px] text-[#5C5B57] mt-1.5 leading-relaxed">
              Guests see locked pricing prompts until they sign into an approved buyer account. Recommended for protecting retail partner margins.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setForm({ ...form, requireLoginForPrices: false })}
            className={`text-left p-4 border transition-colors ${
              !form.requireLoginForPrices
                ? 'border-[#111111] bg-[#F7F6F3]'
                : 'border-[#E6E4DF] hover:border-[#111111] bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#111111] inline-flex items-center gap-1.5">
                <Unlock className="w-3.5 h-3.5 text-emerald-800" />
                <span>Public Wholesale Prices</span>
              </span>
              {!form.requireLoginForPrices && (
                <span className="text-[11px] font-mono font-semibold text-emerald-800">Active</span>
              )}
            </div>
            <p className="text-[11px] text-[#5C5B57] mt-1.5 leading-relaxed">
              All unit prices are visible immediately to guests browsing the catalog. Buyers still sign in at checkout to place wholesale orders.
            </p>
          </button>
        </div>
      </div>

      {/* 2. Minimum Order & Shipping Economics */}
      <div className="border border-[#E6E4DF] bg-white p-6 space-y-5">
        <div className="flex items-center gap-2.5 pb-4 border-b border-[#E6E4DF]">
          <DollarSign className="w-4 h-4 text-brand-accent" />
          <div>
            <h3 className="font-display text-xl font-semibold text-[#111111]">
              Order Minimum &amp; Worldwide Shipping Thresholds
            </h3>
            <p className="text-xs text-[#5C5B57] mt-0.5">
              Applied live across the Cart Drawer progress bars, Checkout order calculation, Trade Info table, and server-side order validation.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label htmlFor="rule-min-order" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Min Order (USD) *
            </label>
            <input
              id="rule-min-order"
              type="number"
              min="0"
              max="50000"
              step="1"
              required
              value={form.minOrderUsd}
              onChange={(e) => setForm({ ...form, minOrderUsd: e.target.value })}
              className="w-full font-mono tabular-nums border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 text-sm outline-none"
            />
          </div>

          <div>
            <label htmlFor="rule-eco-fee" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Economy Fee ($)
            </label>
            <input
              id="rule-eco-fee"
              type="number"
              min="0"
              max="1000"
              step="1"
              required
              value={form.economyShippingFee}
              onChange={(e) => setForm({ ...form, economyShippingFee: e.target.value })}
              className="w-full font-mono tabular-nums border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 text-sm outline-none"
            />
          </div>

          <div>
            <label htmlFor="rule-eco-free" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Free Economy At ($)
            </label>
            <input
              id="rule-eco-free"
              type="number"
              min="0"
              max="50000"
              step="1"
              required
              value={form.freeEconomyThreshold}
              onChange={(e) => setForm({ ...form, freeEconomyThreshold: e.target.value })}
              className="w-full font-mono tabular-nums border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 text-sm outline-none"
            />
          </div>

          <div>
            <label htmlFor="rule-exp-fee" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Express Fee ($)
            </label>
            <input
              id="rule-exp-fee"
              type="number"
              min="0"
              max="1000"
              step="1"
              required
              value={form.expressShippingFee}
              onChange={(e) => setForm({ ...form, expressShippingFee: e.target.value })}
              className="w-full font-mono tabular-nums border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 text-sm outline-none"
            />
          </div>

          <div>
            <label htmlFor="rule-exp-free" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Free Express At ($)
            </label>
            <input
              id="rule-exp-free"
              type="number"
              min="0"
              max="50000"
              step="1"
              required
              value={form.freeExpressThreshold}
              onChange={(e) => setForm({ ...form, freeExpressThreshold: e.target.value })}
              className="w-full font-mono tabular-nums border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 text-sm outline-none"
            />
          </div>
        </div>
      </div>

      {/* 3. Taxonomy: Categories, Collections, Promotional Badges */}
      <div className="border border-[#E6E4DF] bg-white p-6 space-y-5">
        <div className="flex items-center gap-2.5 pb-4 border-b border-[#E6E4DF]">
          <Tags className="w-4 h-4 text-brand-accent" />
          <div>
            <h3 className="font-display text-xl font-semibold text-[#111111]">
              Categories, Collections &amp; Promotional Badges
            </h3>
            <p className="text-xs text-[#5C5B57] mt-0.5">
              Changes populate catalog filters, footer links, product editors, and the Excel/Word bulk importer.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <TaxonomyEditorCard
            title="Product Categories"
            subtitle="Up to 20 catalog categories"
            items={form.categories}
            maxItems={20}
            placeholder="e.g. Watch Straps"
            onAdd={(val) => setForm((prev) => ({ ...prev, categories: [...prev.categories, val] }))}
            onRemove={(val) =>
              setForm((prev) => ({ ...prev, categories: prev.categories.filter((c) => c !== val) }))
            }
          />

          <TaxonomyEditorCard
            title="Brand Collections / Lines"
            subtitle="Up to 20 wholesale collections"
            items={form.collections}
            maxItems={20}
            placeholder="e.g. Solstice"
            onAdd={(val) => setForm((prev) => ({ ...prev, collections: [...prev.collections, val] }))}
            onRemove={(val) =>
              setForm((prev) => ({ ...prev, collections: prev.collections.filter((c) => c !== val) }))
            }
          />

          <TaxonomyEditorCard
            title="Promotional Badges"
            subtitle="Up to 12 merchandising tags"
            items={form.badges}
            maxItems={12}
            placeholder="e.g. Limited Drop"
            onAdd={(val) => setForm((prev) => ({ ...prev, badges: [...prev.badges, val] }))}
            onRemove={(val) =>
              setForm((prev) => ({ ...prev, badges: prev.badges.filter((b) => b !== val) }))
            }
          />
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
          <span>{saving ? 'Saving...' : 'Save Wholesale Rules'}</span>
        </button>
      </div>
    </form>
  );
};

export default AdminCommerceTaxonomyPanel;
