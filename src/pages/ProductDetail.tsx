import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Lock, Plus, Minus, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/ProductCard';
import JewelryImage from '../components/JewelryImage';
import type { Product, ProductDetailResponse } from '../types';

const QUICK_QTY_PRESETS = [1, 5, 10, 25];

const ProductDetail: React.FC = () => {
  const { sku } = useParams<{ sku: string }>();
  const { isAuthenticated, openAuthModal } = useAuth();
  const { getItemQuantity, updateQuantity, setIsCartOpen } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sku) return;
    let active = true;
    setLoading(true);
    setError('');
    setActiveImgIndex(0);

    apiRequest<ProductDetailResponse>(`/products/${encodeURIComponent(sku)}`)
      .then((data) => {
        if (!active) return;
        setProduct(data.product);
        setRelated(data.related || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load product SKU.');
        setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sku, isAuthenticated]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 aspect-square bg-[#F7F6F3] animate-pulse border border-[#E6E4DF]" />
          <div className="lg:col-span-6 space-y-4">
            <div className="h-6 w-40 bg-[#F7F6F3] animate-pulse" />
            <div className="h-12 w-3/4 bg-[#F7F6F3] animate-pulse" />
            <div className="h-32 w-full bg-[#F7F6F3] animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold text-[#111111]">SKU Not Found</h1>
        <p className="text-sm text-[#5C5B57]">{error || 'This wholesale model could not be located.'}</p>
        <Link
          to="/catalog"
          className="inline-flex items-center gap-2 bg-[#111111] text-white px-6 py-3 text-xs font-semibold tracking-wide"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Catalog</span>
        </Link>
      </div>
    );
  }

  const qtyInCart = getItemQuantity(product.sku);
  const priceUnlocked = isAuthenticated && !product.priceGated && typeof product.price === 'number';
  const suggestedRetail = priceUnlocked ? (product.price! * 3.5).toFixed(2) : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#5C5B57] mb-8 flex items-center gap-1.5 flex-wrap">
        <Link to="/" className="hover:text-[#111111]">
          Home
        </Link>
        <span>/</span>
        <Link to="/catalog" className="hover:text-[#111111]">
          Catalog
        </Link>
        <span>/</span>
        <Link to={`/catalog/${encodeURIComponent(product.category)}`} className="hover:text-[#111111]">
          {product.category}
        </Link>
        <span>/</span>
        <span className="font-mono text-[#111111]">SKU {product.sku}</span>
      </nav>

      {/* Contiguous PDP Split: Sticky Gallery Left, Contiguous Purchase Module Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
          <div className="aspect-square bg-[#F7F6F3] border border-[#E6E4DF] overflow-hidden">
            <JewelryImage
              src={product.images[activeImgIndex] || product.images[0]}
              alt={product.title}
              loading="eager"
            />
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((imgUrl, idx) => (
                <button
                  key={`${product.sku}-img-${idx}`}
                  type="button"
                  onClick={() => setActiveImgIndex(idx)}
                  aria-label={`View photo ${idx + 1} for ${product.title}`}
                  className={`aspect-square overflow-hidden border transition-colors ${
                    activeImgIndex === idx ? 'border-[#111111]' : 'border-[#E6E4DF] hover:border-[#5C5B57]'
                  }`}
                >
                  <JewelryImage src={imgUrl} alt={`${product.title} view ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 space-y-7">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5B57] mb-2">
              <span className="font-medium text-[#111111]">{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">SKU {product.sku}</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-800 font-medium inline-flex items-center gap-1 tabular-nums">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{product.stockCount} pcs in stock</span>
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#111111] leading-tight">
              {product.title}
            </h1>
          </div>

          {/* Contiguous Purchase Module */}
          <div className="p-6 bg-[#F7F6F3] border border-[#E6E4DF] space-y-5">
            {!priceUnlocked ? (
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-semibold text-[#111111]">Wholesale Pricing Locked</p>
                  <p className="text-xs text-[#5C5B57] mt-1 leading-relaxed">
                    Trade pricing is reserved for approved retail partners. Sign in or use the instant demo buyer login
                    to view unit costs and order from 1 piece per SKU.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="w-full bg-[#111111] hover:bg-[#B89348] text-white py-3.5 px-6 text-xs font-semibold tracking-wide transition-colors flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>Sign In to View Wholesale Price</span>
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-end justify-between gap-4 flex-wrap">
                  <div>
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-3xl font-semibold text-[#111111] tabular-nums">
                        ${product.price!.toFixed(2)}
                      </span>
                      {typeof product.originalPrice === 'number' && (
                        <span className="font-mono text-sm text-[#5C5B57] line-through tabular-nums">
                          ${product.originalPrice.toFixed(2)}
                        </span>
                      )}
                      <span className="text-xs text-[#5C5B57]">USD / piece</span>
                    </div>
                    <p className="text-xs text-[#5C5B57] mt-1 tabular-nums">
                      Suggested boutique MSRP (3.5x): <strong className="font-mono text-[#111111]">${suggestedRetail}</strong>
                    </p>
                  </div>
                  <p className="text-xs text-[#5C5B57]">Zero SKU MOQ · $150 order min</p>
                </div>

                {/* Quick wholesale pack presets */}
                <div>
                  <p className="text-xs text-[#5C5B57] mb-2">Quick set quantity</p>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_QTY_PRESETS.filter((q) => q <= product.stockCount).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => updateQuantity(product, preset)}
                        className={`px-3.5 py-2 text-xs font-mono font-medium border transition-colors tabular-nums ${
                          qtyInCart === preset
                            ? 'bg-[#111111] text-white border-[#111111]'
                            : 'bg-white text-[#111111] border-[#E6E4DF] hover:border-[#111111]'
                        }`}
                      >
                        {preset} {preset === 1 ? 'pc' : 'pcs'}
                      </button>
                    ))}
                  </div>
                </div>

                {qtyInCart === 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      updateQuantity(product, 1);
                      setIsCartOpen(true);
                    }}
                    disabled={product.stockCount < 1}
                    className="w-full bg-[#111111] hover:bg-[#B89348] text-white py-3.5 px-6 text-xs font-semibold tracking-wide transition-colors disabled:opacity-40"
                  >
                    Add to Wholesale Order
                  </button>
                ) : (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <div className="flex items-center justify-between border border-[#111111] bg-white">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => updateQuantity(product, qtyInCart - 1)}
                        className="p-3 hover:bg-[#F7F6F3] transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="px-6 font-mono text-sm font-semibold tabular-nums">{qtyInCart}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => updateQuantity(product, qtyInCart + 1)}
                        disabled={qtyInCart >= product.stockCount}
                        className="p-3 hover:bg-[#F7F6F3] disabled:opacity-30 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsCartOpen(true)}
                      className="flex-1 bg-[#111111] hover:bg-[#B89348] text-white py-3.5 px-5 text-xs font-semibold tracking-wide transition-colors font-mono tabular-nums"
                    >
                      Open Order Bag (${(qtyInCart * product.price!).toFixed(2)})
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <h2 className="text-xs font-semibold text-[#111111]">Product Overview</h2>
            <p className="text-sm text-[#5C5B57] leading-relaxed">{product.description}</p>
          </div>

          {/* Technical Specifications Table */}
          <div>
            <h2 className="text-xs font-semibold text-[#111111] mb-3">Technical Specifications</h2>
            <table className="w-full text-xs border-t border-[#E6E4DF]">
              <tbody className="divide-y divide-[#E6E4DF]">
                <tr>
                  <td className="py-3 text-[#5C5B57] w-40">Base Metal</td>
                  <td className="py-3 font-medium text-[#111111]">{product.specs.baseMetal}</td>
                </tr>
                <tr>
                  <td className="py-3 text-[#5C5B57]">Finish &amp; Coating</td>
                  <td className="py-3 font-medium text-[#111111]">{product.specs.coating}</td>
                </tr>
                <tr>
                  <td className="py-3 text-[#5C5B57]">Material Group</td>
                  <td className="py-3 font-medium text-[#111111]">{product.material}</td>
                </tr>
                <tr>
                  <td className="py-3 text-[#5C5B57]">Length / Size</td>
                  <td className="py-3 font-mono text-[#111111] tabular-nums">{product.specs.lengthCm} cm</td>
                </tr>
                <tr>
                  <td className="py-3 text-[#5C5B57]">Width</td>
                  <td className="py-3 font-mono text-[#111111] tabular-nums">{product.specs.widthCm} cm</td>
                </tr>
                <tr>
                  <td className="py-3 text-[#5C5B57]">Stone / Inserts</td>
                  <td className="py-3 font-medium text-[#111111]">{product.specs.inserts}</td>
                </tr>
                <tr>
                  <td className="py-3 text-[#5C5B57]">Unit Mass</td>
                  <td className="py-3 font-mono text-[#111111] tabular-nums">{product.specs.massGrams} g</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Related Wholesale Models */}
      {related.length > 0 && (
        <section className="mt-20 pt-12 border-t border-[#E6E4DF]">
          <div className="flex items-end justify-between mb-8">
            <h2 className="font-display text-3xl font-semibold text-[#111111]">Related Wholesale Models</h2>
            <Link
              to={`/catalog/${encodeURIComponent(product.category)}`}
              className="text-xs font-semibold text-[#111111] hover:text-[#B89348] underline underline-offset-4"
            >
              More in {product.category}
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((item) => (
              <ProductCard key={item.sku} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductDetail;
