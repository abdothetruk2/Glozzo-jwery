import React from 'react';
import { Link } from 'react-router-dom';
import { useSiteSettings } from '../context/SiteSettingsContext.jsx';

const Footer = () => {
  const { settings } = useSiteSettings();
  const categories = (settings.categories || []).slice(0, 6);
  const collections = (settings.collections || []).slice(0, 7);
  const footerLinks = Array.isArray(settings.footerLinks) ? settings.footerLinks : [];

  return (
    <footer className="bg-[#111111] text-white border-t border-[#262624] mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 md:grid-cols-12 gap-10 text-sm">
        <div className="md:col-span-4 space-y-4">
          {settings.logoUrl ? (
            <img
              src={settings.logoUrl}
              alt={settings.siteName}
              referrerPolicy="no-referrer"
              className="h-8 w-auto max-w-[160px] object-contain brightness-0 invert"
            />
          ) : (
            <div className="font-display text-2xl font-semibold tracking-[0.24em]">{settings.siteName}</div>
          )}
          <p className="text-neutral-300 leading-relaxed max-w-sm tracking-[0.01em]">{settings.footerDescription}</p>
          <p className="text-xs text-neutral-400">
            Trade Desk: {settings.contactWhatsapp} (WhatsApp, Daily) · {settings.contactEmail}
          </p>
        </div>

        <div className="md:col-span-3 space-y-3">
          <h3 className="text-xs font-semibold tracking-wider text-neutral-400">Wholesale Catalog</h3>
          <ul className="space-y-2.5 text-neutral-300">
            <li>
              <Link to="/catalog?tag=Bestseller" className="hover:text-white transition-colors">
                Proven Bestsellers
              </Link>
            </li>
            {categories.map((cat) => (
              <li key={cat}>
                <Link to={`/catalog/${encodeURIComponent(cat)}`} className="hover:text-white transition-colors">
                  {cat}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-2 space-y-3">
          <h3 className="text-xs font-semibold tracking-wider text-neutral-400">Collections</h3>
          <ul className="space-y-2.5 text-neutral-300">
            {collections.map((brand) => (
              <li key={brand}>
                <Link
                  to={`/catalog?brand=${encodeURIComponent(brand)}`}
                  className="hover:text-white transition-colors"
                >
                  {brand}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-3 space-y-3">
          <h3 className="text-xs font-semibold tracking-wider text-neutral-400">Trade &amp; Operations</h3>
          <ul className="space-y-2.5 text-neutral-300">
            {footerLinks.map((item) => (
              <li key={`${item.label}-${item.url}`}>
                {/^https?:\/\//i.test(item.url) ? (
                  <a href={item.url} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
                    {item.label}
                  </a>
                ) : (
                  <Link to={item.url} className="hover:text-white transition-colors">
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
            <li>
              <Link to="/admin" className="text-brand-accent hover:text-white transition-colors">
                Admin Dashboard
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#262624]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-400">
          <span>
            © {new Date().getFullYear()} {settings.siteName}. All rights reserved.
          </span>
          <span className="tabular-nums">
            ${Number(settings.minOrderUsd ?? 150).toFixed(0)} USD minimum order · Zero SKU MOQ · 3-Stage QA Inspection
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
