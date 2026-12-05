import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, Lock, LogOut, CheckCircle2, FileSpreadsheet } from 'lucide-react';
import { apiDownloadBlob, apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import JewelryImage from '../components/JewelryImage';
import type { WholesaleOrder } from '../types';

const Account: React.FC = () => {
  const { user, isAuthenticated, openAuthModal, logout } = useAuth();
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<WholesaleOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [exportingOrderId, setExportingOrderId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const orderSuccessNumber = searchParams.get('orderSuccess');

  useEffect(() => {
    if (!isAuthenticated) {
      setOrders([]);
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    apiRequest<WholesaleOrder[]>('/orders/my-orders')
      .then((data) => {
        if (active) setOrders(data || []);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load order history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleExportShopifyCsv = async (orderId: string, orderNumber: string) => {
    setExportingOrderId(orderId);
    setError('');
    try {
      const blob = await apiDownloadBlob(`/orders/${encodeURIComponent(orderId)}/shopify-csv`);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `shopify-import-${orderNumber}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export Shopify CSV.');
    } finally {
      setExportingOrderId(null);
    }
  };

  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <Lock className="w-7 h-7 text-[#B89348] mx-auto" />
        <h1 className="font-display text-3xl font-semibold text-[#111111]">Wholesale Account Portal</h1>
        <p className="text-sm text-[#5C5B57]">
          Sign in to access your order history, commercial invoices, tracking numbers, and 1-Click Shopify CSV exports.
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Header */}
      <div className="border-b border-[#E6E4DF] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#B89348] mb-1">Approved Wholesale Partner</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#111111]">{user.companyName}</h1>
          <p className="text-xs text-[#5C5B57] mt-1.5">
            {user.name} · {user.email} · {user.country}
            {user.vatId ? ` · VAT ${user.vatId}` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={logout}
          className="border border-[#E6E4DF] hover:border-[#111111] px-4 py-2.5 text-xs font-semibold text-[#111111] inline-flex items-center gap-2 self-start sm:self-auto transition-colors whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Order Confirmation Banner */}
      {orderSuccessNumber && (
        <div className="p-5 bg-[#F6F1E6] border border-[#B89348]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#111111]">
                Order #{orderSuccessNumber} Confirmed — Preparing QA Inspection &amp; Dispatch
              </p>
              <p className="text-xs text-[#5C5B57] mt-1">
                Your wholesale purchase order has been logged. You can download your Shopify-ready product import CSV
                immediately below.
              </p>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-800 text-xs">
          {error}
        </div>
      )}

      {/* Orders List */}
      <section className="space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111111]">Wholesale Order History</h2>
            <p className="text-xs text-[#5C5B57] mt-1">
              Export any order directly into Shopify with pre-filled SKUs, descriptions, grams, inventory, and 3.5x retail
              pricing.
            </p>
          </div>
          <Link
            to="/catalog"
            className="text-xs font-semibold text-[#111111] hover:text-[#B89348] underline underline-offset-4 whitespace-nowrap"
          >
            Start new order
          </Link>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[...Array(2)].map((_, idx) => (
              <div key={idx} className="h-44 bg-[#F7F6F3] border border-[#E6E4DF] animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="border border-[#E6E4DF] bg-[#F7F6F3] p-12 text-center space-y-4">
            <FileSpreadsheet className="w-6 h-6 text-[#B89348] mx-auto" />
            <p className="text-sm font-semibold text-[#111111]">No wholesale orders placed yet.</p>
            <Link
              to="/catalog?tag=Bestseller"
              className="inline-block bg-[#111111] hover:bg-[#B89348] text-white px-6 py-3 text-xs font-semibold tracking-wide transition-colors"
            >
              Start with Proven Bestsellers
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const totalPieces = order.items.reduce((sum, i) => sum + i.quantity, 0);
              const orderDate = new Date(order.createdAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              });

              return (
                <article key={order.id} className="border border-[#E6E4DF] bg-white">
                  <div className="px-6 py-4 bg-[#F7F6F3] border-b border-[#E6E4DF] flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                      <div>
                        <span className="block text-[#5C5B57]">Order Number</span>
                        <span className="font-mono font-semibold text-[#111111]">{order.orderNumber}</span>
                      </div>
                      <div>
                        <span className="block text-[#5C5B57]">Date</span>
                        <span className="font-medium text-[#111111]">{orderDate}</span>
                      </div>
                      <div>
                        <span className="block text-[#5C5B57]">Status</span>
                        <span className="font-semibold text-emerald-800">{order.status}</span>
                      </div>
                      <div>
                        <span className="block text-[#5C5B57]">Tracking</span>
                        <span className="font-mono text-[#111111]">{order.trackingNumber}</span>
                      </div>
                      <div>
                        <span className="block text-[#5C5B57]">Total ({totalPieces} pcs)</span>
                        <span className="font-mono font-semibold text-[#111111] tabular-nums">
                          ${order.totalAmount.toFixed(2)} USD
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={exportingOrderId === order.id}
                      onClick={() => handleExportShopifyCsv(order.id, order.orderNumber)}
                      className="bg-[#111111] hover:bg-[#B89348] text-white px-4 py-2.5 text-xs font-semibold tracking-wide transition-colors inline-flex items-center gap-2 self-start md:self-auto whitespace-nowrap disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>
                        {exportingOrderId === order.id ? 'Generating CSV...' : 'Download Shopify CSV'}
                      </span>
                    </button>
                  </div>

                  <div className="p-6 divide-y divide-[#E6E4DF]">
                    {order.items.map((item) => (
                      <div key={`${order.id}-${item.sku}`} className="py-3 first:pt-0 last:pb-0 flex items-center gap-4 text-xs">
                        <Link
                          to={`/product/${encodeURIComponent(item.sku)}`}
                          className="w-14 h-14 shrink-0 bg-[#F7F6F3] border border-[#E6E4DF] overflow-hidden"
                        >
                          <JewelryImage src={item.image} alt={item.title} />
                        </Link>
                        <div className="flex-1 min-w-0">
                          <Link
                            to={`/product/${encodeURIComponent(item.sku)}`}
                            className="font-semibold text-[#111111] hover:text-[#B89348] line-clamp-1"
                          >
                            {item.title}
                          </Link>
                          <p className="text-[#5C5B57] mt-0.5 font-mono tabular-nums">
                            SKU {item.sku} · {item.material}
                          </p>
                        </div>
                        <div className="text-right font-mono tabular-nums shrink-0">
                          <p className="font-semibold text-[#111111]">
                            ${(item.price * item.quantity).toFixed(2)}
                          </p>
                          <p className="text-[#5C5B57]">
                            {item.quantity} × ${item.price.toFixed(2)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default Account;
