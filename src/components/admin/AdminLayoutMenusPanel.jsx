import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Megaphone,
  LayoutGrid,
  Navigation,
} from 'lucide-react';
import { adminRequest, ApiError } from '../../lib/api.js';
import { useSiteSettings } from '../../context/SiteSettingsContext.jsx';

const SECTION_ITEMS = [
  {
    key: 'showHeroMetrics',
    title: 'Hero Specification Strip',
    desc: 'Displays minimum order, zero SKU MOQ, and dispatch window metrics below the hero banner.',
  },
  {
    key: 'showBestsellers',
    title: 'Bestsellers Grid',
    desc: 'Showcases top-selling wholesale SKUs directly on the homepage.',
  },
  {
    key: 'showCategories',
    title: 'Category Editorial Cards',
    desc: 'Displays the 4 primary category photography cards linking straight to filtered collections.',
  },
  {
    key: 'showCraftsmanship',
    title: 'Engineering & Quality Standards Block',
    desc: 'Highlights 316L stainless steel, 18K PVD coating, and retail margin structure.',
  },
];

const AdminLayoutMenusPanel = () => {
  const { settings, setSettings } = useSiteSettings();
  const [announcementBar, setAnnouncementBar] = useState(settings.announcementBar);
  const [sections, setSections] = useState(settings.sections);
  const [headerNav, setHeaderNav] = useState(settings.headerNav || []);
  const [footerLinks, setFooterLinks] = useState(settings.footerLinks || []);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  useEffect(() => {
    setAnnouncementBar(settings.announcementBar);
    setSections(settings.sections);
    setHeaderNav(settings.headerNav || []);
    setFooterLinks(settings.footerLinks || []);
  }, [settings]);

  const isDirty =
    JSON.stringify(announcementBar) !== JSON.stringify(settings.announcementBar) ||
    JSON.stringify(sections) !== JSON.stringify(settings.sections) ||
    JSON.stringify(headerNav) !== JSON.stringify(settings.headerNav || []) ||
    JSON.stringify(footerLinks) !== JSON.stringify(settings.footerLinks || []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    try {
      const updated = await adminRequest('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          announcementBar,
          sections,
          headerNav: headerNav.filter((item) => item.label.trim() && item.url.trim()),
          footerLinks: footerLinks.filter((item) => item.label.trim() && item.url.trim()),
        }),
      });
      setSettings(updated);
      setStatusMessage({
        type: 'success',
        text: 'Announcement bar, homepage sections, and navigation menus updated live.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to save layout and menus.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setAnnouncementBar(settings.announcementBar);
    setSections(settings.sections);
    setHeaderNav(settings.headerNav || []);
    setFooterLinks(settings.footerLinks || []);
    setStatusMessage(null);
  };

  const updateNavList = (setter, index, field, value) => {
    setter((prev) => prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)));
  };

  const moveNavItem = (setter, index, direction) => {
    setter((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const removeNavItem = (setter, index) => {
    setter((prev) => prev.filter((_, idx) => idx !== index));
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

      {/* 1. Announcement Bar */}
      <div className="border border-[#E6E4DF] bg-white p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E6E4DF]">
          <div className="flex items-center gap-2.5">
            <Megaphone className="w-4 h-4 text-brand-accent" />
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111111]">Top Announcement Bar</h2>
              <p className="text-xs text-[#5C5B57] mt-0.5">
                Display a slim dismissible promotional or shipping notice above the storefront header.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#111111] cursor-pointer select-none border border-[#E6E4DF] bg-[#F7F6F3] px-3.5 py-2">
            <input
              type="checkbox"
              checked={Boolean(announcementBar?.enabled)}
              onChange={(e) => setAnnouncementBar({ ...announcementBar, enabled: e.target.checked })}
              className="accent-[#111111] w-4 h-4"
            />
            <span>{announcementBar?.enabled ? 'Visible on Storefront' : 'Hidden'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6">
            <label htmlFor="ann-text" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Announcement Copy
            </label>
            <input
              id="ann-text"
              type="text"
              maxLength={160}
              value={announcementBar?.text || ''}
              onChange={(e) => setAnnouncementBar({ ...announcementBar, text: e.target.value })}
              placeholder="Direct Factory Wholesale — Free Express Courier on Orders $600+ USD"
              className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 text-xs outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <label htmlFor="ann-link-label" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Link Label (Optional)
            </label>
            <input
              id="ann-link-label"
              type="text"
              maxLength={40}
              value={announcementBar?.linkLabel || ''}
              onChange={(e) => setAnnouncementBar({ ...announcementBar, linkLabel: e.target.value })}
              placeholder="Explore Bestsellers"
              className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 text-xs outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <label htmlFor="ann-link-url" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Link Path / URL
            </label>
            <input
              id="ann-link-url"
              type="text"
              maxLength={240}
              value={announcementBar?.linkUrl || ''}
              onChange={(e) => setAnnouncementBar({ ...announcementBar, linkUrl: e.target.value })}
              placeholder="/catalog?tag=Bestseller"
              className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 text-xs font-mono outline-none"
            />
          </div>
        </div>
      </div>

      {/* 2. Homepage Section Visibility */}
      <div className="border border-[#E6E4DF] bg-white p-6 space-y-5">
        <div className="flex items-center gap-2.5 pb-4 border-b border-[#E6E4DF]">
          <LayoutGrid className="w-4 h-4 text-brand-accent" />
          <div>
            <h3 className="font-display text-xl font-semibold text-[#111111]">Homepage Section Visibility</h3>
            <p className="text-xs text-[#5C5B57] mt-0.5">
              Toggle individual homepage sections on or off without losing any underlying catalog data.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SECTION_ITEMS.map((item) => {
            const enabled = sections?.[item.key] !== false;
            return (
              <label
                key={item.key}
                className={`flex items-start justify-between gap-4 p-4 border cursor-pointer transition-colors ${
                  enabled ? 'border-[#111111] bg-[#F7F6F3]/60' : 'border-[#E6E4DF] bg-white'
                }`}
              >
                <div className="space-y-1">
                  <span className="block text-xs font-semibold text-[#111111]">{item.title}</span>
                  <span className="block text-[11px] text-[#5C5B57] leading-relaxed">{item.desc}</span>
                </div>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setSections({ ...sections, [item.key]: e.target.checked })}
                  className="accent-[#111111] w-4 h-4 mt-0.5 shrink-0"
                />
              </label>
            );
          })}
        </div>
      </div>

      {/* 3. Header & Footer Menus */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Header Nav */}
        <div className="border border-[#E6E4DF] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E6E4DF]">
            <div className="flex items-center gap-2">
              <Navigation className="w-4 h-4 text-brand-accent" />
              <div>
                <h3 className="font-display text-xl font-semibold text-[#111111]">Header Navigation</h3>
                <p className="text-[11px] text-[#5C5B57]">Up to 5 primary top-bar links.</p>
              </div>
            </div>
            <button
              type="button"
              disabled={headerNav.length >= 5}
              onClick={() => setHeaderNav((prev) => [...prev, { label: 'New Link', url: '/catalog' }])}
              className="border border-[#E6E4DF] hover:border-[#111111] text-[#111111] px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40"
            >
              <Plus className="w-3 h-3" />
              <span>Add Link</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {headerNav.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={item.label}
                  maxLength={32}
                  aria-label={`Header link ${idx + 1} label`}
                  onChange={(e) => updateNavList(setHeaderNav, idx, 'label', e.target.value)}
                  placeholder="Label"
                  className="col-span-4 border border-[#E6E4DF] focus:border-[#111111] px-2.5 py-2 text-xs outline-none"
                />
                <input
                  type="text"
                  value={item.url}
                  maxLength={240}
                  aria-label={`Header link ${idx + 1} URL`}
                  onChange={(e) => updateNavList(setHeaderNav, idx, 'url', e.target.value)}
                  placeholder="/catalog"
                  className="col-span-5 border border-[#E6E4DF] focus:border-[#111111] px-2.5 py-2 text-xs font-mono outline-none"
                />
                <div className="col-span-3 flex items-center justify-end gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveNavItem(setHeaderNav, idx, -1)}
                    aria-label="Move link up"
                    className="p-1.5 border border-[#E6E4DF] hover:border-[#111111] text-[#5C5B57] disabled:opacity-30"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === headerNav.length - 1}
                    onClick={() => moveNavItem(setHeaderNav, idx, 1)}
                    aria-label="Move link down"
                    className="p-1.5 border border-[#E6E4DF] hover:border-[#111111] text-[#5C5B57] disabled:opacity-30"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeNavItem(setHeaderNav, idx)}
                    aria-label="Remove header link"
                    className="p-1.5 border border-[#E6E4DF] hover:border-red-600 hover:text-red-700 text-[#5C5B57]"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Links */}
        <div className="border border-[#E6E4DF] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E6E4DF]">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#111111]">Footer Policy &amp; Trade Links</h3>
              <p className="text-[11px] text-[#5C5B57]">Up to 8 footer quick links in the Trade Support column.</p>
            </div>
            <button
              type="button"
              disabled={footerLinks.length >= 8}
              onClick={() => setFooterLinks((prev) => [...prev, { label: 'Wholesale Policy', url: '/info' }])}
              className="border border-[#E6E4DF] hover:border-[#111111] text-[#111111] px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40"
            >
              <Plus className="w-3 h-3" />
              <span>Add Link</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {footerLinks.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={item.label}
                  maxLength={48}
                  aria-label={`Footer link ${idx + 1} label`}
                  onChange={(e) => updateNavList(setFooterLinks, idx, 'label', e.target.value)}
                  placeholder="Link title"
                  className="col-span-5 border border-[#E6E4DF] focus:border-[#111111] px-2.5 py-2 text-xs outline-none"
                />
                <input
                  type="text"
                  value={item.url}
                  maxLength={240}
                  aria-label={`Footer link ${idx + 1} URL`}
                  onChange={(e) => updateNavList(setFooterLinks, idx, 'url', e.target.value)}
                  placeholder="/info?tab=shipping"
                  className="col-span-6 border border-[#E6E4DF] focus:border-[#111111] px-2.5 py-2 text-xs font-mono outline-none"
                />
                <div className="col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeNavItem(setFooterLinks, idx)}
                    aria-label="Remove footer link"
                    className="p-1.5 border border-[#E6E4DF] hover:border-red-600 hover:text-red-700 text-[#5C5B57]"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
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
          <span>{saving ? 'Saving...' : 'Save Layout & Menus'}</span>
        </button>
      </div>
    </form>
  );
};

export default AdminLayoutMenusPanel;
