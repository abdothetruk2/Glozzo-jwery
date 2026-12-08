import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Trash2, Plus, Minus, Truck, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSiteSettings } from '../context/SiteSettingsContext.jsx';
import JewelryImage from './JewelryImage.jsx';

const CartDrawer = () => {
  const {
    items,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeItem,
    totalUnits,
    totalSkus,
    subtotal,
    minOrderUsd,
    economyShippingFee,
    freeEconomyThreshold,
    expressShippingFee,
    freeExpressThreshold,
    isMinOrderMet,
    amountToMinOrder,
    minOrderProgress,
    economyFee,
    amountToFreeEconomy,
    amountToFreeExpress,
  } = useCart();

  const { isAuthenticated, openAuthModal } = useAuth();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();

  if (!isCartOpen) return null;

  const canBrowseBag = isAuthenticated || !settings.requireLoginForPrices;

  const handleProceedToCheckout = () => {
    setIsCartOpen(false);
    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }
    navigate('/checkout');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Wholesale Order Bag"
      className="fixed inset-0 z-50 flex justify-end bg-black/50"
    >
      <div className="bg-white w-full max-w-md h-full flex flex-col border-l border-[#E6E4DF] shadow-2xl">
        <div className="px-6 py-5 border-b border-[#E6E4DF] flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#111111]">Wholesale Order Bag</h2>
            <p className="text-xs text-[#5C5B57] tabular-nums mt-0.5">
              {totalSkus} SKUs · {totalUnits} total pieces
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close wholesale order bag"
            className="p-2 text-[#5C5B57] hover:text-[#111111] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-[#F7F6F3] px-6 py-4 border-b border-[#E6E4DF] space-y-3 text-xs">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              {!isMinOrderMet ? (
                <span className="font-medium text-[#111111] flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-brand-accent shrink-0" />
                  <span>
                    Add <strong className="font-mono tabular-nums">${amountToMinOrder.toFixed(2)}</strong> to reach $
                    {minOrderUsd.toFixed(0)} minimum
                  </span>
                </span>
              ) : (
                <span className="font-semibold text-emerald-800 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>${minOrderUsd.toFixed(0)} wholesale minimum reached</span>
                </span>
              )}
              <span className="font-mono font-semibold text-[#111111] tabular-nums shrink-0">
                ${subtotal.toFixed(2)} / ${minOrderUsd.toFixed(0)}
              </span>
            </div>
            <div className="w-full h-1.5 bg-[#E6E4DF] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${isMinOrderMet ? 'bg-emerald-700' : 'bg-brand-accent'}`}
                style={{ width: `${minOrderProgress}%` }}
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[#E6E4DF] space-y-1 text-[#5C5B57]">
            <div className="flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-[#111111] shrink-0" />
              {amountToFreeEconomy > 0 ? (
                <span>
                  Economy Air (${economyShippingFee}):{' '}
                  <strong className="font-mono text-[#111111] tabular-nums">${amountToFreeEconomy.toFixed(2)}</strong>{' '}
                  away from free (${freeEconomyThreshold}+)
                </span>
              ) : (
                <span className="font-semibold text-emerald-800">Free Economy Air shipping unlocked</span>
              )}
            </div>
            <div className="pl-5">
              {amountToFreeExpress > 0 ? (
                <span>
                  DHL/UPS Express (${expressShippingFee}):{' '}
                  <strong className="font-mono text-[#111111] tabular-nums">${amountToFreeExpress.toFixed(2)}</strong>{' '}
                  away from free (${freeExpressThreshold}+)
                </span>
              ) : (
                <span className="font-semibold text-emerald-800">Free DHL/UPS Express shipping unlocked</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E6E4DF] px-6">
          {!canBrowseBag ? (
            <div className="py-16 text-center space-y-4">
              <p className="text-sm text-[#5C5B57]">
                Sign in with your wholesale trade account to unlock unit prices and build an order.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  openAuthModal('login');
                }}
                className="inline-block bg-[#111111] hover-bg-brand-accent text-white px-6 py-3 text-xs font-semibold tracking-wide transition-colors"
              >
                Sign In to Wholesale Portal
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="text-sm text-[#5C5B57]">Your wholesale bag is currently empty.</p>
              <Link
                to="/catalog"
                onClick={() => setIsCartOpen(false)}
                className="inline-block bg-[#111111] hover-bg-brand-accent text-white px-6 py-3 text-xs font-semibold tracking-wide transition-colors"
              >
                Browse Wholesale Catalog
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.sku} className="py-4 flex gap-4">
                <Link
                  to={`/product/${encodeURIComponent(item.sku)}`}
                  onClick={() => setIsCartOpen(false)}
                  className="w-18 h-18 shrink-0 bg-[#F7F6F3] border border-[#E6E4DF] overflow-hidden"
                >
                  <JewelryImage src={item.image} alt={item.title} />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[#5C5B57]">SKU {item.sku}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${item.title}`}
                      onClick={() => removeItem(item.sku)}
                      className="text-[#5C5B57] hover:text-red-700 p-1 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <Link
                    to={`/product/${encodeURIComponent(item.sku)}`}
                    onClick={() => setIsCartOpen(false)}
                    className="block text-xs font-semibold text-[#111111] line-clamp-1 hover-text-brand-accent transition-colors mt-0.5"
                  >
                    {item.title}
                  </Link>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex items-center border border-[#E6E4DF]">
                      <button
                        type="button"
                        aria-label={`Decrease quantity for ${item.title}`}
                        onClick={() => updateQuantity(item, item.quantity - 1)}
                        className="p-1.5 hover:bg-[#F7F6F3] transition-colors"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-3 font-mono text-xs font-semibold tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase quantity for ${item.title}`}
                        onClick={() => updateQuantity(item, item.quantity + 1)}
                        disabled={item.quantity >= item.stockCount}
                        className="p-1.5 hover:bg-[#F7F6F3] disabled:opacity-30 transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-xs font-semibold text-[#111111] tabular-nums">
                        ${(item.price * item.quantity).toFixed(2)}
                      </div>
                      <div className="font-mono text-[11px] text-[#5C5B57] tabular-nums">
                        ${item.price.toFixed(2)} / pc
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {canBrowseBag && items.length > 0 && (
          <div className="p-6 border-t border-[#E6E4DF] bg-white space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5C5B57]">
                <span>Wholesale Subtotal ({totalUnits} pcs)</span>
                <span className="font-mono font-semibold text-[#111111] tabular-nums">
                  ${subtotal.toFixed(2)} USD
                </span>
              </div>
              <div className="flex justify-between text-[#5C5B57] text-xs">
                <span>Estimated Economy Air</span>
                <span className="font-mono tabular-nums">
                  {economyFee === 0 ? 'Free' : `$${economyFee.toFixed(2)}`}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleProceedToCheckout}
              disabled={!isMinOrderMet}
              className={`w-full py-3.5 px-4 text-xs font-semibold tracking-wide flex items-center justify-center gap-2 transition-colors ${
                isMinOrderMet
                  ? 'bg-[#111111] hover-bg-brand-accent text-white'
                  : 'bg-[#E6E4DF] text-[#5C5B57] cursor-not-allowed'
              }`}
            >
              <span>
                {!isMinOrderMet
                  ? `Add $${amountToMinOrder.toFixed(2)} more ($${minOrderUsd.toFixed(0)} minimum)`
                  : isAuthenticated
                    ? 'Proceed to Wholesale Checkout'
                    : 'Sign In to Complete Order'}
              </span>
              {isMinOrderMet && <ArrowRight className="w-4 h-4" />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartDrawer;
