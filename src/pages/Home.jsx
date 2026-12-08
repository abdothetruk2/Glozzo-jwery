import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Lock } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSiteSettings } from '../context/SiteSettingsContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import JewelryImage from '../components/JewelryImage.jsx';

const CATEGORY_SUBTITLES = {
  Bracelets: 'Architectural cuffs & locking bangles',
  Necklaces: 'Liquid herringbone & talisman pendants',
  Earrings: 'Hollow teardrops & pavé ear stacks',
  Rings: 'Molten signets & 316L baguette bands',
  Charms: 'Modular clip-on charm bar pieces',
  'Ear Cuffs': 'No-piercing sculptural ear cuffs',
  Brooches: 'Architectural blazer & lapel pins',
  Anklets: 'Saltwater-proof resort chains',
  "Men's Jewelry": 'Heavyweight 316L surgical steel chains',
};

const DEFAULT_FALLBACK_IMG = '/src/assets/images/hero_gold_jewelry_editorial_1796478308385.jpg';

const Home = () => {
  const { isAuthenticated, openAuthModal } = useAuth();
  const { settings } = useSiteSettings();
  const [bestsellers, setBestsellers] = useState([]);
  const [totalUnitsInStock, setTotalUnitsInStock] = useState(2153);
  const [totalSkus, setTotalSkus] = useState(14);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest('/products?tag=Bestseller&limit=6')
      .then((data) => {
        if (!active) return;
        setBestsellers(data.products || []);
        if (data.totalCatalogUnitsInStock) setTotalUnitsInStock(data.totalCatalogUnitsInStock);
        if (data.totalCatalogSkusInStock) setTotalSkus(data.totalCatalogSkusInStock);
      })
      .catch(() => {
        // Keep graceful fallback state
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, settings.requireLoginForPrices]);

  const sections = settings.sections || {};
  const showHeroMetrics = sections.showHeroMetrics !== false;
  const showBestsellers = sections.showBestsellers !== false;
  const showCategories = sections.showCategories !== false;
  const showCraftsmanship = sections.showCraftsmanship !== false;

  const featuredCategories = (settings.categories || ['Bracelets', 'Necklaces', 'Earrings', 'Rings'])
    .slice(0, 4)
    .map((name) => ({
      name,
      subtitle: CATEGORY_SUBTITLES[name] || 'Waterproof 316L surgical steel assortment',
      image: settings.categoryImages?.[name] || DEFAULT_FALLBACK_IMG,
    }));

  const minOrderUsd = Number(settings.minOrderUsd ?? 150);
  const econFee = Number(settings.economyShippingFee ?? 9);
  const freeEcon = Number(settings.freeEconomyThreshold ?? 300);
  const expFee = Number(settings.expressShippingFee ?? 29);
  const freeExp = Number(settings.freeExpressThreshold ?? 600);

  return (
    <div>
      <section className="bg-[#F7F6F3] border-b border-[#E6E4DF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-12 lg:pt-16 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-medium text-[#5C5B57] tabular-nums">
                Direct B2B Wholesale · {totalUnitsInStock.toLocaleString()} units across {totalSkus} stocked SKUs ready
                to dispatch
              </p>

              <h1 className="font-display text-[clamp(2.4rem,4.2vw,3.65rem)] font-semibold leading-[1.08] tracking-tight text-[#111111]">
                {settings.heroHeadline}
              </h1>

              <p className="text-[15px] text-[#5C5B57] max-w-xl leading-relaxed">{settings.heroSubheadline}</p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/catalog?tag=Bestseller"
                  className="bg-[#111111] hover-bg-brand-accent text-white px-7 py-3.5 text-xs font-semibold tracking-wide transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <span>Explore Bestsellers</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                {!isAuthenticated && settings.requireLoginForPrices ? (
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="bg-white hover:bg-[#111111] text-[#111111] hover:text-white border border-[#111111] px-6 py-3.5 text-xs font-semibold tracking-wide transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <Lock className="w-3.5 h-3.5 text-brand-accent" />
                    <span>Unlock Wholesale Prices</span>
                  </button>
                ) : (
                  <Link
                    to="/catalog"
                    className="text-xs font-semibold text-[#111111] hover-text-brand-accent underline underline-offset-4 transition-colors py-2"
                  >
                    Browse Full Catalog
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="aspect-[4/3] lg:aspect-auto lg:h-full w-full overflow-hidden border border-[#E6E4DF] bg-white">
                <JewelryImage
                  src={settings.heroImageUrl || DEFAULT_FALLBACK_IMG}
                  alt={`${settings.siteName} wholesale waterproof stainless steel jewelry showcase`}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {showHeroMetrics && (
            <div className="mt-12 pt-8 border-t border-[#E6E4DF] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <p className="font-mono text-sm font-semibold text-[#111111] tabular-nums">18K PVD / 316L Steel</p>
                <p className="text-xs text-[#5C5B57] mt-1 leading-relaxed">
                  Waterproof, nickel-free vacuum plating engineered for 3+ years of daily wear.
                </p>
              </div>
              <div>
                <p className="font-mono text-sm font-semibold text-[#111111] tabular-nums">
                  ${minOrderUsd.toFixed(0)} Min · No SKU MOQ
                </p>
                <p className="text-xs text-[#5C5B57] mt-1 leading-relaxed">
                  Order from 1 piece per model to test new assortments without excess inventory.
                </p>
              </div>
              <div>
                <p className="font-mono text-sm font-semibold text-[#111111] tabular-nums">
                  Free Shipping ${freeEcon.toFixed(0)}+
                </p>
                <p className="text-xs text-[#5C5B57] mt-1 leading-relaxed">
                  ${econFee} Economy Air (free from ${freeEcon}) or ${expFee} DHL/UPS Express (free from ${freeExp}).
                </p>
              </div>
              <div>
                <p className="font-mono text-sm font-semibold text-[#111111] tabular-nums">180-Day B2B Warranty</p>
                <p className="text-xs text-[#5C5B57] mt-1 leading-relaxed">
                  Every shipment undergoes 3-stage QA inspection with rapid credit or replacement coverage.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {showBestsellers && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium text-brand-accent mb-1">High-Velocity Wholesale Core</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#111111]">
                Start with Proven Bestsellers
              </h2>
            </div>
            <Link
              to="/catalog?tag=Bestseller"
              className="text-xs font-semibold text-[#111111] hover-text-brand-accent underline underline-offset-4 transition-colors whitespace-nowrap"
            >
              View all bestsellers
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, idx) => (
                <div key={idx} className="aspect-[3/4] bg-[#F7F6F3] border border-[#E6E4DF] animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {bestsellers.map((product) => (
                <ProductCard key={product.sku} product={product} />
              ))}
            </div>
          )}
        </section>
      )}

      {(showCategories || showCraftsmanship) && (
        <section className="bg-[#F7F6F3] border-y border-[#E6E4DF] py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            {showCategories && (
              <>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                  <div>
                    <p className="text-xs font-medium text-brand-accent mb-1">Shop by Department</p>
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#111111]">
                      Core Wholesale Categories
                    </h2>
                  </div>
                  <Link
                    to="/catalog"
                    className="text-xs font-semibold text-[#111111] hover-text-brand-accent underline underline-offset-4 transition-colors whitespace-nowrap"
                  >
                    Open full catalog
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {featuredCategories.map((cat) => (
                    <Link
                      key={cat.name}
                      to={`/catalog/${encodeURIComponent(cat.name)}`}
                      className="group bg-white border border-[#E6E4DF] hover:border-[#111111] transition-colors flex flex-col"
                    >
                      <div className="aspect-square overflow-hidden bg-[#F7F6F3]">
                        <JewelryImage
                          src={cat.image}
                          alt={`${cat.name} wholesale stainless steel jewelry`}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="p-4 flex items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold text-[#111111]">{cat.name}</h3>
                          <p className="text-xs text-[#5C5B57] mt-0.5">{cat.subtitle}</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#5C5B57] group-hover:text-[#111111] transition-colors shrink-0" />
                      </div>
                    </Link>
                  ))}
                </div>
              </>
            )}

            {showCraftsmanship && (
              <div
                className={`${
                  showCategories ? 'mt-14 pt-12 border-t border-[#E6E4DF]' : ''
                } grid grid-cols-1 lg:grid-cols-12 gap-8 items-start`}
              >
                <div className="lg:col-span-5">
                  <p className="text-xs font-medium text-brand-accent mb-2">Engineering &amp; Margin Clarity</p>
                  <h2 className="font-display text-3xl font-semibold text-[#111111] leading-tight">
                    Built for zero-return retail merchandising.
                  </h2>
                </div>
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-8 text-sm text-[#5C5B57] leading-relaxed">
                  <div>
                    <h3 className="text-sm font-semibold text-[#111111] mb-2">3-Stage Quality Inspection</h3>
                    <p>
                      Every piece is individually checked for clasp tension, stone seating, and PVD coating uniformity
                      before packing, backed by our 180-day B2B replacement warranty.
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#111111] mb-2">3.5x Retail Margin Benchmark</h3>
                    <p>
                      Boutique partners price our wholesale SKUs with strong 3.5x–4.5x retail margins, fast 24–48 hour
                      warehouse dispatch, and individually barcoded pouches.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};

export default Home;
