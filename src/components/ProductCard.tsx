import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Plus, Minus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import JewelryImage from './JewelryImage';
import type { Product } from '../types';

interface ProductCardProps {
  product: Product;
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { isAuthenticated, openAuthModal } = useAuth();
  const { getItemQuantity, updateQuantity } = useCart();
  const [hovered, setHovered] = useState(false);

  const qtyInCart = getItemQuantity(product.sku);
  const primaryImg = product.images[0];
  const secondaryImg = product.images[1] || primaryImg;
  const primaryLabel = product.badges[0];

  return (
    <article
      className="group bg-white border border-[#E6E4DF] flex flex-col justify-between transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-[#111111]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div>
        <Link
          to={`/product/${encodeURIComponent(product.sku)}`}
          className="block relative aspect-square bg-[#F7F6F3] overflow-hidden"
        >
          <JewelryImage
            src={hovered ? secondaryImg : primaryImg}
            alt={product.title}
            className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          />
          {primaryLabel && (
            <span className="absolute top-3 left-3 bg-white/95 text-[#111111] px-2.5 py-1 text-[11px] font-medium tracking-wide">
              {primaryLabel}
            </span>
          )}
        </Link>

        <div className="p-4">
          <div className="flex items-center gap-1.5 text-xs text-[#5C5B57] mb-1.5 truncate">
            <span>{product.brand}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{product.sku}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{product.stockCount} pcs</span>
          </div>

          <Link
            to={`/product/${encodeURIComponent(product.sku)}`}
            className="block text-[15px] font-semibold leading-snug text-[#111111] line-clamp-2 min-h-[2.6rem] hover:text-[#B89348] transition-colors"
          >
            {product.title}
          </Link>

          <p className="mt-1.5 text-xs text-[#5C5B57] truncate">{product.material}</p>
        </div>
      </div>

      <div className="px-4 pb-4 pt-3 border-t border-[#E6E4DF]">
        {!isAuthenticated || product.priceGated || typeof product.price !== 'number' ? (
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="w-full bg-[#F7F6F3] hover:bg-[#111111] text-[#111111] hover:text-white border border-[#E6E4DF] hover:border-[#111111] py-2.5 px-3 text-xs font-semibold tracking-wide transition-colors flex items-center justify-center gap-2"
          >
            <Lock className="w-3.5 h-3.5 text-[#B89348]" />
            <span>Sign in to view price</span>
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-[15px] font-semibold text-[#111111] tabular-nums">
                  ${product.price.toFixed(2)}
                </span>
                {typeof product.originalPrice === 'number' && (
                  <span className="font-mono text-xs text-[#5C5B57] line-through tabular-nums">
                    ${product.originalPrice.toFixed(2)}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-[#5C5B57]">USD / piece</span>
            </div>

            {qtyInCart === 0 ? (
              <button
                type="button"
                onClick={() => updateQuantity(product, 1)}
                disabled={product.stockCount < 1}
                className="bg-[#111111] hover:bg-[#B89348] text-white px-4 py-2 text-xs font-semibold tracking-wide transition-colors flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            ) : (
              <div className="flex items-center border border-[#111111] bg-white">
                <button
                  type="button"
                  aria-label={`Decrease quantity for ${product.title}`}
                  onClick={() => updateQuantity(product, qtyInCart - 1)}
                  className="p-2 hover:bg-[#F7F6F3] transition-colors"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-3 font-mono text-xs font-semibold tabular-nums">{qtyInCart}</span>
                <button
                  type="button"
                  aria-label={`Increase quantity for ${product.title}`}
                  onClick={() => updateQuantity(product, qtyInCart + 1)}
                  disabled={qtyInCart >= product.stockCount}
                  className="p-2 hover:bg-[#F7F6F3] disabled:opacity-30 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
};

export default ProductCard;
