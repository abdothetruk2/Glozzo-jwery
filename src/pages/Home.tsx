import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Lock } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import JewelryImage from '../components/JewelryImage';
import type { CatalogResponse, Product } from '../types';

const HERO_IMAGE = '/src/assets/images/hero_gold_jewelry_editorial_1796478308385.jpg';

const FEATURED_CATEGORIES = [
  {
    name: 'Bracelets',
    subtitle: 'Architectural cuffs & locking bangles',
    image: '/src/assets/images/product_cuff_bangle_gold_1796478312251.jpg',
  },
  {
    name: 'Necklaces',
    subtitle: 'Liquid herringbone & talisman pendants',
    image: '/src/assets/images/product_necklace_herringbone_gold_1796478312546.jpg',
  },
  {
    name: 'Earrings',
    subtitle: 'Hollow teardrops & pavé ear stacks',
    image: '/src/assets/images/product_earrings_teardrop_hoops_1796478312236.jpg',
  },
  {
    name: 'Rings',
    subtitle: 'Molten signets & 316L baguette bands',
    image: '/src/assets/images/product_rings_signet_eternity_1796478312776.jpg',
  },
];

const Home: React.FC = () => {
  const { isAuthenticated, openAuthModal } = useAuth();
  const [bestsellers, setBestsellers] = useState<Product[]>([]);
  const [totalUnitsInStock, setTotalUnitsInStock] = useState<number>(2153);
  const [totalSkus, setTotalSkus] = useState<number>(14);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<CatalogResponse>('/products?tag=Bestseller&limit=6')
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
  }, [isAuthenticated]);

  return (
    <div>
      {/* Section 1: Storefront Split Hero + Full-Width Wholesale Terms Row */}
      <section className="bg-[#F7F6F3] border-b border-[#E6E4DF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-12 lg:pt-16 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-medium text-[#5C5B57] tabular-nums">
                Direct B2B Wholesale · {totalUnitsInStock.toLocaleString()} units across {totalSkus} stocked SKUs ready
                to dispatch
              </p>

              <h1 className="font-display text-[clamp(2.4rem,4.2vw,3.65rem)] font-semibold leading-[1.08] tracking-tight text-[#111111]">
                Waterproof 18K PVD Gold &amp; 316L Steel Jewelry for Retail Buyers.
              </h1>

              <p className="text-[15px] text-[#5C5B57] max-w-xl leading-relaxed">
                Minimalist European silhouettes engineered for independent boutiques and Shopify stores. Vacuum-bonded
                18K gold over surgical stainless steel, zero minimum quantity per SKU, and a $150 USD order minimum.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/catalog?tag=Bestseller"
                  className="bg-[#111111] hover:bg-[#B89348] text-white px-7 py-3.5 text-xs font-semibold tracking-wide transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <span>Explore Bestsellers</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                {!isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="bg-white hover:bg-[#111111] text-[#111111] hover:text-white border border-[#111111] px-6 py-3.5 text-xs font-semibold tracking-wide transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <Lock className="w-3.5 h-3.5 text-[#B89348]" />
                    <span>Unlock Wholesale Prices</span>
                  </button>
                ) : (
                  <Link
                    to="/catalog"
                    className="text-xs font-semibold text-[#111111] hover:text-[#B89348] underline underline-offset-4 transition-colors py-2"
                  >
                    Browse Full Catalog
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="aspect-[4/3] lg:aspect-auto lg:h-full w-full overflow-hidden border border-[#E6E4DF] bg-white">
                <JewelryImage
                  src={HERO_IMAGE}
                  alt="Waterproof 18K PVD gold ribbed cuff bangle, liquid herringbone necklace, and dome ring on travertine stone"
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Full-width 4-column B2B wholesale terms strip below the hero split */}
          <div className="mt-12 pt-8 border-t border-[#E6E4DF] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-mono text-sm font-semibold text-[#111111] tabular-nums">18K PVD / 316L Steel</p>
              <p className="text-xs text-[#5C5B57] mt-1 leading-relaxed">
                Waterproof, nickel-free vacuum plating engineered for 3+ years of daily wear.
              </p>
            </div>
            <div>
              <p className="font-mono text-sm font-semibold text-[#111111] tabular-nums">$150 Min · No SKU MOQ</p>
              <p className="text-xs text-[#5C5B57] mt-1 leading-relaxed">
                Order from 1 piece per model to test new assortments without excess inventory.
              </p>
            </div>
            <div>
              <p className="font-mono text-sm font-semibold text-[#111111] tabular-nums">Free Shipping $300+</p>
              <p className="text-xs text-[#5C5B57] mt-1 leading-relaxed">
                $9 Economy Air (free from $300) or $29 DHL/UPS Express (free from $600).
              </p>
            </div>
            <div>
              <p className="font-mono text-sm font-semibold text-[#111111] tabular-nums">1-Click Shopify CSV</p>
              <p className="text-xs text-[#5C5B57] mt-1 leading-relaxed">
                Export any completed wholesale order with SKUs, imagery, and 3.5x retail pricing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Featured Bestsellers Grid (3-column desktop) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium text-[#B89348] mb-1">High-Velocity Wholesale Core</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#111111]">
              Start with Proven Bestsellers
            </h2>
          </div>
          <Link
            to="/catalog?tag=Bestseller"
            className="text-xs font-semibold text-[#111111] hover:text-[#B89348] underline underline-offset-4 transition-colors whitespace-nowrap"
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

      {/* Section 3: Categories & Materials Craftsmanship Story */}
      <section className="bg-[#F7F6F3] border-y border-[#E6E4DF] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium text-[#B89348] mb-1">Shop by Department</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#111111]">
                Core Wholesale Categories
              </h2>
            </div>
            <Link
              to="/catalog"
              className="text-xs font-semibold text-[#111111] hover:text-[#B89348] underline underline-offset-4 transition-colors whitespace-nowrap"
            >
              Open full catalog
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURED_CATEGORIES.map((cat) => (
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

          {/* Craftsmanship & Proof row */}
          <div className="mt-14 pt-12 border-t border-[#E6E4DF] grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-[#B89348] mb-2">Engineering &amp; Margin Clarity</p>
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
                  Boutique partners price our $4.20–$9.80 wholesale SKUs between $18 and $42 at retail, with instant
                  Shopify CSV exports ready the moment an order ships.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
