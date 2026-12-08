import React, { useMemo, useState } from 'react';
import { Download, Save, Truck, CheckCircle2, ClipboardList } from 'lucide-react';
import { adminDownloadBlob, adminRequest, ApiError } from '../../lib/api.js';
import JewelryImage from '../JewelryImage.jsx';

const ORDER_STATUSES = ['Processing', 'Packed & QA Verified', 'Shipped', 'Delivered'];

const AdminOrdersPanel = ({ ordersData, loading, onRefresh }) => {
  const orders = ordersData?.orders || [];
  const [statusFilter, setStatusFilter] = useState('All');
  const [drafts, setDrafts] = useState({});
  const [savingOrderId, setSavingOrderId] = useState(null);
  const [exportingOrderId, setExportingOrderId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'All') return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const pendingCount = useMemo(
    () => orders.filter((o) => o.status === 'Processing' || o.status === 'Packed & QA Verified').length,
    [orders]
  );

  const updateDraft = (order, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [order.id]: {
        status: prev[order.id]?.status ?? order.status,
        trackingNumber: prev[order.id]?.trackingNumber ?? order.trackingNumber,
        [field]: value,
      },
    }));
  };

  const handleSaveOrder = async (order) => {
    const draft = drafts[order.id];
    if (!draft) return;
    setSavingOrderId(order.id);
    setFeedback(null);
    try {
      await adminRequest(`/admin/orders/${encodeURIComponent(order.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: draft.status,
          trackingNumber: draft.trackingNumber,
        }),
      });
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[order.id];
        return next;
      });
      setFeedback({ type: 'success', text: `Updated order ${order.orderNumber} (${draft.status}).` });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to update order.',
      });
    } finally {
      setSavingOrderId(null);
    }
  };

  const handleAdminExportCsv = async (orderId, orderNumber) => {
    setExportingOrderId(orderId);
    setFeedback(null);
    try {
      const blob = await adminDownloadBlob(`/admin/orders/${encodeURIComponent(orderId)}/shopify-csv`);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `shopify-import-${orderNumber}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to export Shopify CSV.',
      });
    } finally {
      setExportingOrderId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-[#E6E4DF] bg-white p-5">
          <p className="text-xs text-[#5C5B57]">Total Wholesale Orders</p>
          <p className="font-mono text-2xl font-semibold text-[#111111] tabular-nums mt-1">
            {(ordersData?.totalOrders ?? orders.length).toLocaleString()}
          </p>
        </div>
        <div className="border border-[#E6E4DF] bg-white p-5">
          <p className="text-xs text-[#5C5B57]">Total Order Revenue</p>
          <p className="font-mono text-2xl font-semibold text-[#111111] tabular-nums mt-1">
            ${(ordersData?.totalRevenue ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>
        <div className="border border-[#E6E4DF] bg-white p-5">
          <p className="text-xs text-[#5C5B57]">Awaiting Shipment</p>
          <p className="font-mono text-2xl font-semibold text-[#B89348] tabular-nums mt-1">
            {pendingCount.toLocaleString()}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`p-3.5 text-xs flex items-center gap-2 border ${
            feedback.type === 'success'
              ? 'bg-[#F6F1E6] border-[#B89348]/60 text-[#111111]'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 p-1 bg-[#F7F6F3] border border-[#E6E4DF]">
          {['All', ...ORDER_STATUSES].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-white text-[#111111] border border-[#E6E4DF]'
                  : 'text-[#5C5B57] hover:text-[#111111]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <p className="text-xs text-[#5C5B57]">
          Shopify CSV downloads are visible and enabled exclusively for administrators.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(2)].map((_, idx) => (
            <div key={idx} className="h-44 bg-[#F7F6F3] border border-[#E6E4DF] animate-pulse" />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="border border-[#E6E4DF] bg-white p-12 text-center space-y-3">
          <ClipboardList className="w-6 h-6 text-[#B89348] mx-auto" />
          <p className="text-sm font-semibold text-[#111111]">No wholesale orders match this status</p>
          <p className="text-xs text-[#5C5B57]">Select another status filter to view orders.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredOrders.map((order) => {
            const draft = drafts[order.id];
            const statusVal = draft?.status ?? order.status;
            const trackingVal = draft?.trackingNumber ?? order.trackingNumber;
            const isDirty = Boolean(
              draft && (draft.status !== order.status || draft.trackingNumber !== order.trackingNumber)
            );
            const totalPieces = order.items.reduce((sum, i) => sum + i.quantity, 0);
            const orderDate = new Date(order.createdAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            });

            return (
              <article key={order.id} className="border border-[#E6E4DF] bg-white">
                <div className="p-5 bg-[#F7F6F3] border-b border-[#E6E4DF] flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                    <div>
                      <span className="block text-[#5C5B57]">Order</span>
                      <span className="font-mono font-semibold text-[#111111]">{order.orderNumber}</span>
                    </div>
                    <div>
                      <span className="block text-[#5C5B57]">Buyer / Company</span>
                      <span className="font-semibold text-[#111111]">
                        {order.shippingAddress?.companyName || 'Wholesale Partner'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#5C5B57]">Placed</span>
                      <span className="text-[#111111]">{orderDate}</span>
                    </div>
                    <div>
                      <span className="block text-[#5C5B57]">Destination</span>
                      <span className="text-[#111111]">
                        {order.shippingAddress?.city}, {order.shippingAddress?.country}
                      </span>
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
                    onClick={() => handleAdminExportCsv(order.id, order.orderNumber)}
                    className="bg-[#111111] hover:bg-[#B89348] text-white px-4 py-2 text-xs font-semibold tracking-wide inline-flex items-center gap-2 self-start xl:self-auto whitespace-nowrap transition-colors disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{exportingOrderId === order.id ? 'Generating CSV...' : 'Download Shopify CSV'}</span>
                  </button>
                </div>

                <div className="px-5 py-4 border-b border-[#E6E4DF] flex flex-col md:flex-row md:items-end gap-4 bg-white">
                  <div className="w-full md:w-56">
                    <label className="block text-[11px] font-semibold text-[#5C5B57] mb-1">Fulfillment Status</label>
                    <select
                      value={statusVal}
                      onChange={(e) => updateDraft(order, 'status', e.target.value)}
                      className="w-full border border-[#E6E4DF] focus:border-[#111111] bg-white px-3 py-2 text-xs font-medium text-[#111111] outline-none"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex-1">
                    <label className="block text-[11px] font-semibold text-[#5C5B57] mb-1">
                      Courier Tracking Number
                    </label>
                    <div className="relative">
                      <Truck className="w-3.5 h-3.5 text-[#5C5B57] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={trackingVal}
                        onChange={(e) => updateDraft(order, 'trackingNumber', e.target.value)}
                        placeholder="DHL-EXP-99102834"
                        className="w-full font-mono border border-[#E6E4DF] focus:border-[#111111] pl-9 pr-3 py-2 text-xs text-[#111111] outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!isDirty || savingOrderId === order.id}
                    onClick={() => handleSaveOrder(order)}
                    className="bg-[#111111] hover:bg-[#B89348] text-white px-5 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-35 whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingOrderId === order.id ? 'Updating...' : 'Update Order'}</span>
                  </button>
                </div>

                <div className="p-5 divide-y divide-[#E6E4DF]">
                  {order.items.map((item) => (
                    <div
                      key={`${order.id}-${item.sku}`}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center gap-3 text-xs"
                    >
                      <div className="w-11 h-11 shrink-0 bg-[#F7F6F3] border border-[#E6E4DF] overflow-hidden">
                        <JewelryImage src={item.image} alt={item.title} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-[#111111] truncate">{item.title}</p>
                        <p className="font-mono text-[#5C5B57] tabular-nums mt-0.5">
                          SKU {item.sku} · {item.material}
                        </p>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <p className="font-semibold text-[#111111]">${(item.price * item.quantity).toFixed(2)}</p>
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
    </div>
  );
};

export default AdminOrdersPanel;
