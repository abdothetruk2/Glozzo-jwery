import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Globe,
  Save,
  RotateCcw,
  Upload,
  Image as ImageIcon,
  Palette,
  Type,
  Trash2,
} from 'lucide-react';
import { adminRequest, ApiError } from '../../lib/api.js';
import {
  ACCENT_PRESETS,
  DEFAULT_SITE_SETTINGS,
  FONT_PRESETS,
  useSiteSettings,
} from '../../context/SiteSettingsContext.jsx';

const AdminBrandingPanel = () => {
  const { settings, setSettings } = useSiteSettings();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);

  const logoInputRef = useRef(null);
  const heroInputRef = useRef(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const showcaseCategories = (form.categories?.length ? form.categories : DEFAULT_SITE_SETTINGS.categories).slice(
    0,
    4
  );

  const isDirty =
    form.siteName !== settings.siteName ||
    form.pageTitle !== settings.pageTitle ||
    form.metaDescription !== settings.metaDescription ||
    form.footerDescription !== settings.footerDescription ||
    form.heroHeadline !== settings.heroHeadline ||
    form.heroSubheadline !== settings.heroSubheadline ||
    form.contactEmail !== settings.contactEmail ||
    form.contactWhatsapp !== settings.contactWhatsapp ||
    form.dispatchHub !== settings.dispatchHub ||
    form.logoUrl !== settings.logoUrl ||
    form.heroImageUrl !== settings.heroImageUrl ||
    form.accentColor !== settings.accentColor ||
    form.accentSoftColor !== settings.accentSoftColor ||
    form.fontPreset !== settings.fontPreset ||
    JSON.stringify(form.categoryImages || {}) !== JSON.stringify(settings.categoryImages || {});

  const handleImageUpload = async (file, targetKey, categoryName = null) => {
    if (!file) return;
    setUploadingKey(targetKey);
    setStatusMessage(null);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const uploaded = await adminRequest('/admin/media/upload', {
        method: 'POST',
        body: fd,
      });

      if (targetKey === 'logo') {
        setForm((prev) => ({ ...prev, logoUrl: uploaded.url }));
      } else if (targetKey === 'hero') {
        setForm((prev) => ({ ...prev, heroImageUrl: uploaded.url }));
      } else if (categoryName) {
        setForm((prev) => ({
          ...prev,
          categoryImages: {
            ...(prev.categoryImages || {}),
            [categoryName]: uploaded.url,
          },
        }));
      }

      setStatusMessage({
        type: 'success',
        text: 'Image uploaded. Click "Save Branding & Theme" to publish it live on the storefront.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to upload image file.',
      });
    } finally {
      setUploadingKey(null);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    try {
      const updated = await adminRequest('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          siteName: form.siteName,
          pageTitle: form.pageTitle,
          metaDescription: form.metaDescription,
          footerDescription: form.footerDescription,
          heroHeadline: form.heroHeadline,
          heroSubheadline: form.heroSubheadline,
          contactEmail: form.contactEmail,
          contactWhatsapp: form.contactWhatsapp,
          dispatchHub: form.dispatchHub,
          logoUrl: form.logoUrl,
          heroImageUrl: form.heroImageUrl,
          categoryImages: form.categoryImages,
          accentColor: form.accentColor,
          accentSoftColor: form.accentSoftColor,
          fontPreset: form.fontPreset,
        }),
      });
      setSettings(updated);
      setForm(updated);
      setStatusMessage({
        type: 'success',
        text: 'Store name, browser title, media assets, colors, and typography updated live.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to save site branding.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetChanges = () => {
    setForm(settings);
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

      {/* 1. Store & Website Identity */}
      <div className="border border-[#E6E4DF] bg-white p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E6E4DF]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#111111]">
              Store &amp; Website Name, Title &amp; Copy
            </h2>
            <p className="text-xs text-[#5C5B57] mt-1">
              Update your website name, browser tab title, hero messaging, and wholesale contact desk in real time.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-xs text-[#5C5B57] bg-[#F7F6F3] border border-[#E6E4DF] px-3 py-2 shrink-0">
            <Globe className="w-3.5 h-3.5 text-brand-accent" />
            <span className="font-mono text-[#111111] truncate max-w-[240px]">{form.pageTitle}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label htmlFor="brand-site-name" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Store / Website Name *
            </label>
            <input
              id="brand-site-name"
              type="text"
              required
              maxLength={40}
              value={form.siteName}
              onChange={(e) => setForm({ ...form, siteName: e.target.value })}
              placeholder="GLOZZO"
              className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3.5 py-2.5 text-sm outline-none transition-colors"
            />
            <p className="text-[11px] text-[#5C5B57] mt-1">
              Appears in the top header wordmark, footer copyright, maintenance screen, and exports.
            </p>
          </div>

          <div>
            <label htmlFor="brand-page-title" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Browser Tab Title (&lt;title&gt;) *
            </label>
            <input
              id="brand-page-title"
              type="text"
              required
              maxLength={110}
              value={form.pageTitle}
              onChange={(e) => setForm({ ...form, pageTitle: e.target.value })}
              placeholder="GLOZZO — Wholesale Stainless Steel Jewelry B2B"
              className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3.5 py-2.5 text-sm outline-none transition-colors"
            />
            <p className="text-[11px] text-[#5C5B57] mt-1">
              Synced immediately to browser tabs, bookmarks, and OpenGraph social link cards.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label htmlFor="brand-meta-desc" className="block text-xs font-semibold text-[#111111] mb-1.5">
              SEO Meta Description
            </label>
            <textarea
              id="brand-meta-desc"
              rows={2}
              maxLength={280}
              value={form.metaDescription}
              onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
              className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3.5 py-2.5 text-sm outline-none transition-colors resize-y"
            />
          </div>

          <div>
            <label htmlFor="brand-footer-desc" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Footer Brand Summary
            </label>
            <textarea
              id="brand-footer-desc"
              rows={2}
              maxLength={320}
              value={form.footerDescription || ''}
              onChange={(e) => setForm({ ...form, footerDescription: e.target.value })}
              className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3.5 py-2.5 text-sm outline-none transition-colors resize-y"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[#E6E4DF] space-y-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C5B57]">Homepage Hero Copy</h3>

          <div>
            <label htmlFor="brand-hero-headline" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Hero Headline *
            </label>
            <input
              id="brand-hero-headline"
              type="text"
              required
              maxLength={140}
              value={form.heroHeadline}
              onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
              className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3.5 py-2.5 text-sm outline-none transition-colors"
            />
          </div>

          <div>
            <label htmlFor="brand-hero-sub" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Hero Subheadline *
            </label>
            <textarea
              id="brand-hero-sub"
              rows={3}
              required
              maxLength={360}
              value={form.heroSubheadline}
              onChange={(e) => setForm({ ...form, heroSubheadline: e.target.value })}
              className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3.5 py-2.5 text-sm outline-none transition-colors resize-y"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[#E6E4DF] space-y-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C5B57]">
            Wholesale Trade Desk Contact &amp; Dispatch
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label htmlFor="brand-email" className="block text-xs font-semibold text-[#111111] mb-1.5">
                Trade Desk Email *
              </label>
              <input
                id="brand-email"
                type="email"
                required
                maxLength={100}
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3.5 py-2.5 text-sm outline-none transition-colors"
              />
            </div>

            <div>
              <label htmlFor="brand-whatsapp" className="block text-xs font-semibold text-[#111111] mb-1.5">
                WhatsApp / Trade Phone *
              </label>
              <input
                id="brand-whatsapp"
                type="text"
                required
                maxLength={50}
                value={form.contactWhatsapp}
                onChange={(e) => setForm({ ...form, contactWhatsapp: e.target.value })}
                className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3.5 py-2.5 text-sm outline-none transition-colors"
              />
            </div>

            <div>
              <label htmlFor="brand-dispatch" className="block text-xs font-semibold text-[#111111] mb-1.5">
                Dispatch Hub Location
              </label>
              <input
                id="brand-dispatch"
                type="text"
                maxLength={120}
                value={form.dispatchHub || ''}
                onChange={(e) => setForm({ ...form, dispatchHub: e.target.value })}
                placeholder="Bangkok International Free Trade Zone"
                className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3.5 py-2.5 text-sm outline-none transition-colors"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Storefront Media Uploads */}
      <div className="border border-[#E6E4DF] bg-white p-6 space-y-6">
        <div className="pb-4 border-b border-[#E6E4DF] flex items-center gap-2.5">
          <ImageIcon className="w-4 h-4 text-brand-accent" />
          <div>
            <h3 className="font-display text-xl font-semibold text-[#111111]">
              Logo, Hero Banner &amp; Category Showcase Photos
            </h3>
            <p className="text-xs text-[#5C5B57] mt-0.5">
              Upload PNG, JPG, or WebP files (up to 5 MB each). Files are stored directly on your server.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Brand Logo */}
          <div className="border border-[#E6E4DF] p-5 bg-[#F7F6F3]/60 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#111111]">Storefront Logo Image</p>
                <p className="text-[11px] text-[#5C5B57] mt-0.5">
                  Replaces the text wordmark in Header &amp; Footer when uploaded.
                </p>
              </div>
              {form.logoUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, logoUrl: '' })}
                  className="text-[11px] font-semibold text-red-700 hover:underline inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Use Text Wordmark</span>
                </button>
              )}
            </div>

            <div className="h-20 bg-white border border-[#E6E4DF] flex items-center justify-center px-4">
              {form.logoUrl ? (
                <img src={form.logoUrl} alt={`${form.siteName} logo preview`} className="max-h-12 max-w-[200px] object-contain" />
              ) : (
                <span className="font-display text-2xl font-semibold tracking-[0.22em] text-[#111111]">
                  {form.siteName || 'BRAND'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImageUpload(file, 'logo');
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingKey === 'logo'}
                onClick={() => logoInputRef.current?.click()}
                className="border border-[#E6E4DF] bg-white hover:border-[#111111] text-[#111111] px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingKey === 'logo' ? 'Uploading...' : 'Upload Logo'}</span>
              </button>
              <input
                type="text"
                value={form.logoUrl || ''}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                placeholder="Or paste /uploads/... or https:// URL"
                className="flex-1 border border-[#E6E4DF] bg-white focus:border-[#111111] px-3 py-2 text-xs font-mono outline-none"
              />
            </div>
          </div>

          {/* Hero Banner */}
          <div className="border border-[#E6E4DF] p-5 bg-[#F7F6F3]/60 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#111111]">Homepage Hero Editorial Banner</p>
                <p className="text-[11px] text-[#5C5B57] mt-0.5">Recommended landscape 16:10 or 4:3 photography.</p>
              </div>
              {form.heroImageUrl !== DEFAULT_SITE_SETTINGS.heroImageUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, heroImageUrl: DEFAULT_SITE_SETTINGS.heroImageUrl })}
                  className="text-[11px] font-semibold text-[#5C5B57] hover:text-[#111111] underline"
                >
                  Reset Default
                </button>
              )}
            </div>

            <div className="h-32 bg-[#111111] border border-[#E6E4DF] overflow-hidden">
              <img
                src={form.heroImageUrl || DEFAULT_SITE_SETTINGS.heroImageUrl}
                alt="Hero banner preview"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={heroInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImageUpload(file, 'hero');
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingKey === 'hero'}
                onClick={() => heroInputRef.current?.click()}
                className="border border-[#E6E4DF] bg-white hover:border-[#111111] text-[#111111] px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingKey === 'hero' ? 'Uploading...' : 'Upload Hero'}</span>
              </button>
              <input
                type="text"
                value={form.heroImageUrl || ''}
                onChange={(e) => setForm({ ...form, heroImageUrl: e.target.value })}
                placeholder="/uploads/... or https:// URL"
                className="flex-1 border border-[#E6E4DF] bg-white focus:border-[#111111] px-3 py-2 text-xs font-mono outline-none"
              />
            </div>
          </div>
        </div>

        {/* Category Showcase Photos */}
        <div className="pt-2 space-y-3">
          <div>
            <p className="text-xs font-semibold text-[#111111]">Homepage Category Showcase Cards (Top 4 Categories)</p>
            <p className="text-[11px] text-[#5C5B57] mt-0.5">
              Customize the studio photos shown on your homepage category cards.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {showcaseCategories.map((catName) => {
              const currentSrc =
                form.categoryImages?.[catName] ||
                DEFAULT_SITE_SETTINGS.categoryImages[catName] ||
                DEFAULT_SITE_SETTINGS.heroImageUrl;
              const uploadKey = `cat_${catName}`;
              return (
                <div key={catName} className="border border-[#E6E4DF] bg-[#F7F6F3]/60 p-3 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#111111] truncate">{catName}</span>
                    {DEFAULT_SITE_SETTINGS.categoryImages[catName] &&
                      form.categoryImages?.[catName] !== DEFAULT_SITE_SETTINGS.categoryImages[catName] && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              categoryImages: {
                                ...(prev.categoryImages || {}),
                                [catName]: DEFAULT_SITE_SETTINGS.categoryImages[catName],
                              },
                            }))
                          }
                          className="text-[10px] text-[#5C5B57] hover:text-[#111111] underline"
                        >
                          Reset
                        </button>
                      )}
                  </div>
                  <div className="aspect-[4/3] bg-white border border-[#E6E4DF] overflow-hidden">
                    <img src={currentSrc} alt={`${catName} card preview`} className="w-full h-full object-cover" />
                  </div>
                  <label className="w-full border border-[#E6E4DF] bg-white hover:border-[#111111] text-[#111111] px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                    <Upload className="w-3 h-3" />
                    <span>{uploadingKey === uploadKey ? 'Uploading...' : 'Replace Photo'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload(file, uploadKey, catName);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Accent Colors & Typography Theme */}
      <div className="border border-[#E6E4DF] bg-white p-6 space-y-6">
        <div className="pb-4 border-b border-[#E6E4DF] flex items-center gap-2.5">
          <Palette className="w-4 h-4 text-brand-accent" />
          <div>
            <h3 className="font-display text-xl font-semibold text-[#111111]">
              Brand Accent Color &amp; Typography Theme
            </h3>
            <p className="text-xs text-[#5C5B57] mt-0.5">
              Customize accent highlights and switch between curated luxury font pairings across the entire site.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Accent Presets & Custom Picker */}
          <div className="space-y-4">
            <p className="text-xs font-semibold text-[#111111]">Accent Palette Presets</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ACCENT_PRESETS.map((preset) => {
                const selected =
                  form.accentColor?.toLowerCase() === preset.accent.toLowerCase() &&
                  form.accentSoftColor?.toLowerCase() === preset.soft.toLowerCase();
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        accentColor: preset.accent,
                        accentSoftColor: preset.soft,
                      })
                    }
                    className={`flex items-center gap-3 p-3 border text-left transition-colors ${
                      selected
                        ? 'border-[#111111] bg-[#F7F6F3]'
                        : 'border-[#E6E4DF] hover:border-[#111111] bg-white'
                    }`}
                  >
                    <span
                      className="w-6 h-6 shrink-0 border border-black/15"
                      style={{ backgroundColor: preset.accent }}
                    />
                    <div className="min-w-0">
                      <span className="block text-xs font-semibold text-[#111111]">{preset.name}</span>
                      <span className="block text-[10px] font-mono text-[#5C5B57]">{preset.accent}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div>
                <label htmlFor="accent-primary-hex" className="block text-xs font-semibold text-[#111111] mb-1.5">
                  Primary Accent Hex
                </label>
                <div className="flex items-center gap-2 border border-[#E6E4DF] px-2.5 py-1.5 bg-white">
                  <input
                    type="color"
                    aria-label="Pick primary accent color"
                    value={/^#[0-9A-Fa-f]{6}$/.test(form.accentColor) ? form.accentColor : '#B89348'}
                    onChange={(e) => setForm({ ...form, accentColor: e.target.value.toUpperCase() })}
                    className="w-7 h-7 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <input
                    id="accent-primary-hex"
                    type="text"
                    value={form.accentColor}
                    onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                    placeholder="#B89348"
                    className="w-full font-mono text-xs outline-none uppercase"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="accent-soft-hex" className="block text-xs font-semibold text-[#111111] mb-1.5">
                  Soft Surface Tint Hex
                </label>
                <div className="flex items-center gap-2 border border-[#E6E4DF] px-2.5 py-1.5 bg-white">
                  <input
                    type="color"
                    aria-label="Pick soft surface tint"
                    value={/^#[0-9A-Fa-f]{6}$/.test(form.accentSoftColor) ? form.accentSoftColor : '#F6F1E6'}
                    onChange={(e) => setForm({ ...form, accentSoftColor: e.target.value.toUpperCase() })}
                    className="w-7 h-7 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <input
                    id="accent-soft-hex"
                    type="text"
                    value={form.accentSoftColor}
                    onChange={(e) => setForm({ ...form, accentSoftColor: e.target.value })}
                    placeholder="#F6F1E6"
                    className="w-full font-mono text-xs outline-none uppercase"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Typography Presets */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Type className="w-4 h-4 text-[#5C5B57]" />
              <p className="text-xs font-semibold text-[#111111]">Typography Pairing</p>
            </div>

            <div className="space-y-3">
              {Object.values(FONT_PRESETS).map((preset) => {
                const selected = (form.fontPreset || 'editorial') === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setForm({ ...form, fontPreset: preset.id })}
                    className={`w-full text-left p-4 border transition-colors ${
                      selected
                        ? 'border-[#111111] bg-[#F7F6F3]'
                        : 'border-[#E6E4DF] hover:border-[#111111] bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#111111]">{preset.label}</span>
                      {selected && <span className="text-[11px] font-mono text-brand-accent font-semibold">Active</span>}
                    </div>
                    <p
                      className="text-xl text-[#111111] mt-1.5 leading-snug"
                      style={{ fontFamily: preset.display }}
                    >
                      {form.siteName || 'GLOZZO'} — Waterproof 18K PVD Steel
                    </p>
                    <p className="text-[11px] text-[#5C5B57] mt-1" style={{ fontFamily: preset.sans }}>
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Save Action Footer */}
      <div className="border border-[#E6E4DF] bg-white p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs text-[#5C5B57]">
          Live Preview:{' '}
          <span className="font-display text-base font-semibold tracking-[0.22em] text-[#111111] ml-2">
            {form.siteName || 'BRAND'}
          </span>
          <span className="mx-2 text-[#E6E4DF]">|</span>
          <span className="font-mono text-[11px]" style={{ color: form.accentColor }}>
            {form.accentColor}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={!isDirty || saving}
            onClick={handleResetChanges}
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
            <span>{saving ? 'Saving...' : 'Save Branding & Theme'}</span>
          </button>
        </div>
      </div>
    </form>
  );
};

export default AdminBrandingPanel;
