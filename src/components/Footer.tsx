import React from 'react';
import { Link } from 'react-router-dom';

const COLLECTIONS = ['Intensity', 'Bangles', 'Ear Stack', 'Prime Code', 'Crystallic', 'Dopamine', 'Charm Bar'];

const Footer: React.FC = () => {
  return (
    <footer className="bg-[#111111] text-white border-t border-[#262624] mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 md:grid-cols-12 gap-10 text-sm">
        <div className="md:col-span-4 space-y-4">
          <div className="font-display text-2xl font-semibold tracking-[0.24em]">GLOZZO</div>
          <p className="text-neutral-300 leading-relaxed max-w-sm tracking-[0.01em]">
            Direct B2B wholesale supplier of waterproof 18K PVD gold-plated 316L surgical stainless steel jewelry for
            boutiques and retail brands worldwide.
          </p>
          <p className="text-xs text-neutral-400">
            Trade Desk: +66 95 428 9100 (WhatsApp, Daily) · b2b@glozzo.store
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
            <li>
              <Link to="/catalog/Bracelets" className="hover:text-white transition-colors">
                Bracelets &amp; Bangles
              </Link>
            </li>
            <li>
              <Link to="/catalog/Necklaces" className="hover:text-white transition-colors">
                Waterproof Necklaces
              </Link>
            </li>
            <li>
              <Link to="/catalog/Earrings" className="hover:text-white transition-colors">
                Earrings &amp; Ear Cuffs
              </Link>
            </li>
            <li>
              <Link to="/catalog/Rings" className="hover:text-white transition-colors">
                Signet &amp; Eternity Rings
              </Link>
            </li>
            <li>
              <Link to="/catalog/Men's%20Jewelry" className="hover:text-white transition-colors">
                Men&apos;s 316L Steel
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-2 space-y-3">
          <h3 className="text-xs font-semibold tracking-wider text-neutral-400">Collections</h3>
          <ul className="space-y-2.5 text-neutral-300">
            {COLLECTIONS.map((brand) => (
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
            <li>
              <Link to="/info?tab=shipping" className="hover:text-white transition-colors">
                Worldwide Delivery Rates
              </Link>
            </li>
            <li>
              <Link to="/info?tab=warranty" className="hover:text-white transition-colors">
                180-Day Wholesale Warranty
              </Link>
            </li>
            <li>
              <Link to="/info?tab=shopify" className="text-[#D4B36A] hover:text-white transition-colors">
                1-Click Shopify CSV Guide
              </Link>
            </li>
            <li>
              <Link to="/info?tab=contacts" className="hover:text-white transition-colors">
                Contact Wholesale Desk
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#262624]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-400">
          <span>© {new Date().getFullYear()} GLOZZO Wholesale Jewelry. All rights reserved.</span>
          <span>$150 USD minimum order · Zero SKU MOQ · 3-Stage QA Inspection</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
