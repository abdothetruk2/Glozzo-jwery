import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, AlertCircle, ArrowLeft } from 'lucide-react';
import { apiRequest, ApiError } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import JewelryImage from '../components/JewelryImage.jsx';

const Checkout = () => {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const {
    items,
    subtotal,
    totalUnits,
    minOrderUsd,
    economyShippingFee,
    freeEconomyThreshold,
    expressShippingFee,
    freeExpressThreshold,
    isMinOrderMet,
    amountToMinOrder,
    economyFee,
    expressFee,
    clearCart,
  } = useCart();
  const navigate = useNavigate();

  const [shippingMethod, setShippingMethod] = useState('economy');
  const [formData, setFormData] = useState({
    companyName: user?.companyName || '',
    contactName: user?.name || '',
    street: '42 New Bond Street, Mayfair',
    city: 'London',
    postalCode: 'W1S 2SQ',
    country: user?.country || 'United Kingdom',
    phone: user?.whatsapp || '+44 7700 900077',
    vatNumber: user?.vatId || '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <Lock className="w-7 h-7 text-[#B89348] mx-auto" />
        <h1 className="font-display text-3xl font-semibold text-[#111111]">Wholesale Sign-In Required</h1>
        <p className="text-sm text-[#5C5B57]">
          Please sign in with your approved trade account to finalize a wholesale purchase order.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className="bg-[#111111] hover:bg-[#B89348] text-white px-7 py-3.5 text-xs font-semibold tracking-wide transition-colors"
        >
          Sign In to Wholesale Portal
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <h1 className="font-display text-3xl font-semibold text-[#111111]">Your Wholesale Bag is Empty</h1>
        <p className="text-sm text-[#5C5B57]">
          Add items totaling at least ${minOrderUsd.toFixed(0)} USD to submit a wholesale order.
        </p>
        <Link
          to="/catalog"
          className="inline-block bg-[#111111] hover:bg-[#B89348] text-white px-7 py-3.5 text-xs font-semibold tracking-wide transition-colors"
        >
          Browse Wholesale Catalog
        </Link>
      </div>
    );
  }

  const activeShippingFee = shippingMethod === 'express' ? expressFee : economyFee;
  const finalTotal = Number((subtotal + activeShippingFee).toFixed(2));

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setError('');

    if (!isMinOrderMet) {
      setError(`Minimum wholesale order is $${minOrderUsd.toFixed(2)} USD. Add $${amountToMinOrder.toFixed(2)} more.`);
      return;
    }

    setSubmitting(true);
    try {
      const created = await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((i) => ({ sku: i.sku, quantity: i.quantity })),
          shippingAddress: formData,
          shippingMethod,
        }),
      });
      clearCart();
      navigate(`/account?orderSuccess=${encodeURIComponent(created.orderNumber)}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to submit wholesale order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <Link
          to="/catalog"
          className="text-xs text-[#5C5B57] hover:text-[#111111] inline-flex items-center gap-1.5 mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Continue selecting SKUs</span>
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#111111]">Wholesale Checkout</h1>
      </div>

      {!isMinOrderMet && (
        <div
          role="alert"
          className="mb-6 p-4 bg-[#F6F1E6] border border-[#B89348]/60 text-[#111111] text-xs flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 text-[#B89348] shrink-0" />
          <span>
            Your order subtotal is <strong className="font-mono">${subtotal.toFixed(2)}</strong>. Please add{' '}
            <strong className="font-mono">${amountToMinOrder.toFixed(2)}</strong> more to meet the $
            {minOrderUsd.toFixed(0)} USD wholesale minimum.
          </span>
        </div>
      )}

      {error && (
        <div role="alert" className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 text-xs">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-8">
          <section className="border border-[#E6E4DF] p-6 space-y-5">
            <h2 className="text-sm font-semibold text-[#111111]">Commercial Delivery &amp; Invoice Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <label htmlFor="chk-company" className="block text-xs font-medium text-[#5C5B57] mb-1">
                  Company / Boutique Name *
                </label>
                <input
                  id="chk-company"
                  required
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none"
                />
              </div>
              <div>
                <label htmlFor="chk-contact" className="block text-xs font-medium text-[#5C5B57] mb-1">
                  Contact Person *
                </label>
                <input
                  id="chk-contact"
                  required
                  value={formData.contactName}
                  onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                  className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="chk-street" className="block text-xs font-medium text-[#5C5B57] mb-1">
                  Street Address *
                </label>
                <input
                  id="chk-street"
                  required
                  value={formData.street}
                  onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                  className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none"
                />
              </div>
              <div>
                <label htmlFor="chk-city" className="block text-xs font-medium text-[#5C5B57] mb-1">
                  City *
                </label>
                <input
                  id="chk-city"
                  required
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none"
                />
              </div>
              <div>
                <label htmlFor="chk-postal" className="block text-xs font-medium text-[#5C5B57] mb-1">
                  Postal / ZIP Code *
                </label>
                <input
                  id="chk-postal"
                  required
                  value={formData.postalCode}
                  onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                  className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none"
                />
              </div>
              <div>
                <label htmlFor="chk-country" className="block text-xs font-medium text-[#5C5B57] mb-1">
                  Country *
                </label>
                <input
                  id="chk-country"
                  required
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none"
                />
              </div>
              <div>
                <label htmlFor="chk-phone" className="block text-xs font-medium text-[#5C5B57] mb-1">
                  Phone / WhatsApp *
                </label>
                <input
                  id="chk-phone"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="chk-vat" className="block text-xs font-medium text-[#5C5B57] mb-1">
                  VAT / EORI / Tax ID (Optional for commercial invoice)
                </label>
                <input
                  id="chk-vat"
                  value={formData.vatNumber}
                  onChange={(e) => setFormData({ ...formData, vatNumber: e.target.value })}
                  placeholder="GB99482104"
                  className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none"
                />
              </div>
            </div>
          </section>

          <section className="border border-[#E6E4DF] p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#111111]">Worldwide Shipping Method</h2>
            <div className="space-y-3 text-sm">
              <label
                className={`flex items-start justify-between gap-4 p-4 border cursor-pointer transition-colors ${
                  shippingMethod === 'economy' ? 'border-[#111111] bg-[#F7F6F3]' : 'border-[#E6E4DF]'
                }`}
              >
                <span className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="shippingMethod"
                    checked={shippingMethod === 'economy'}
                    onChange={() => setShippingMethod('economy')}
                    className="mt-1 accent-[#111111]"
                  />
                  <span>
                    <span className="block font-semibold text-[#111111]">Economy Air Mail (7–14 business days)</span>
                    <span className="block text-xs text-[#5C5B57] mt-0.5">
                      Tracked worldwide dispatch · Free on orders of ${freeEconomyThreshold.toFixed(0)} USD or more
                    </span>
                  </span>
                </span>
                <span className="font-mono font-semibold text-[#111111] tabular-nums whitespace-nowrap">
                  {economyFee === 0 ? 'Free' : `$${economyShippingFee.toFixed(2)}`}
                </span>
              </label>

              <label
                className={`flex items-start justify-between gap-4 p-4 border cursor-pointer transition-colors ${
                  shippingMethod === 'express' ? 'border-[#111111] bg-[#F7F6F3]' : 'border-[#E6E4DF]'
                }`}
              >
                <span className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="shippingMethod"
                    checked={shippingMethod === 'express'}
                    onChange={() => setShippingMethod('express')}
                    className="mt-1 accent-[#111111]"
                  />
                  <span>
                    <span className="block font-semibold text-[#111111]">
                      DHL / UPS Priority Express (3–5 business days)
                    </span>
                    <span className="block text-xs text-[#5C5B57] mt-0.5">
                      Door-to-door courier with commercial customs invoice · Free on orders of $
                      {freeExpressThreshold.toFixed(0)} USD or more
                    </span>
                  </span>
                </span>
                <span className="font-mono font-semibold text-[#111111] tabular-nums whitespace-nowrap">
                  {expressFee === 0 ? 'Free' : `$${expressShippingFee.toFixed(2)}`}
                </span>
              </label>
            </div>
          </section>
        </div>

        <aside className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="border border-[#E6E4DF] bg-[#F7F6F3] p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-3">
              <h2 className="text-sm font-semibold text-[#111111]">Purchase Order Summary</h2>
              <span className="font-mono text-xs text-[#5C5B57] tabular-nums">{totalUnits} pcs</span>
            </div>

            <div className="divide-y divide-[#E6E4DF] max-h-72 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.sku} className="py-3 flex items-center gap-3 text-xs">
                  <div className="w-12 h-12 shrink-0 bg-white border border-[#E6E4DF] overflow-hidden">
                    <JewelryImage src={item.image} alt={item.title} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[#111111] truncate">{item.title}</p>
                    <p className="font-mono text-[#5C5B57] tabular-nums mt-0.5">
                      SKU {item.sku} · {item.quantity} × ${item.price.toFixed(2)}
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-[#111111] tabular-nums">
                    ${(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-[#E6E4DF] pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-[#5C5B57]">
                <span>Wholesale Subtotal</span>
                <span className="font-mono font-medium text-[#111111] tabular-nums">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#5C5B57]">
                <span>Shipping ({shippingMethod === 'express' ? 'DHL/UPS Express' : 'Economy Air'})</span>
                <span className="font-mono font-medium text-[#111111] tabular-nums">
                  {activeShippingFee === 0 ? 'Free' : `$${activeShippingFee.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#111111] border-t border-[#E6E4DF] pt-3">
                <span>Total Due (USD)</span>
                <span className="font-mono tabular-nums">${finalTotal.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={!isMinOrderMet || submitting}
              className="w-full bg-[#111111] hover:bg-[#B89348] text-white py-4 px-5 text-xs font-semibold tracking-wide transition-colors disabled:bg-[#E6E4DF] disabled:text-[#5C5B57] disabled:cursor-not-allowed"
            >
              {submitting ? 'Submitting Purchase Order...' : 'Confirm & Place Wholesale Order'}
            </button>

            <p className="text-[11px] text-[#5C5B57] leading-relaxed">
              Every confirmed wholesale order undergoes 3-stage QA inspection before dispatch, with live status and
              tracking visible in your Account portal.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
};

export default Checkout;
