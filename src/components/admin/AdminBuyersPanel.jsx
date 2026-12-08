import React, { useMemo, useState } from 'react';
import {
  Users,
  Search,
  UserPlus,
  Ban,
  CheckCircle2,
  Trash2,
  X,
} from 'lucide-react';
import { adminRequest, ApiError } from '../../lib/api.js';

const EMPTY_BUYER_FORM = {
  name: '',
  companyName: '',
  email: '',
  password: '',
  whatsapp: '',
  country: 'United States',
  vatId: '',
};

const AdminBuyersPanel = ({ buyersData, loading, onRefresh }) => {
  const buyers = buyersData?.buyers || [];
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_BUYER_FORM);
  const [creating, setCreating] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const filteredBuyers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return buyers.filter((b) => {
      const isActive = b.status === 'active' && b.isWholesaleApproved;
      if (statusFilter === 'Active' && !isActive) return false;
      if (statusFilter === 'Suspended' && isActive) return false;
      if (q) {
        const hay = `${b.name} ${b.companyName} ${b.email} ${b.country || ''} ${b.vatId || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [buyers, search, statusFilter]);

  const handleToggleAccess = async (buyer) => {
    const currentlyActive = buyer.status === 'active' && buyer.isWholesaleApproved;
    setBusyId(buyer.id);
    setFeedback(null);
    try {
      await adminRequest(`/admin/buyers/${encodeURIComponent(buyer.id)}`, {
        method: 'PATCH',
        body: JSON.stringify(
          currentlyActive
            ? { status: 'suspended', isWholesaleApproved: false }
            : { status: 'active', isWholesaleApproved: true }
        ),
      });
      setFeedback({
        type: 'success',
        text: currentlyActive
          ? `Suspended wholesale account for ${buyer.companyName}.`
          : `Approved and activated wholesale account for ${buyer.companyName}.`,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to update buyer status.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (buyer) => {
    setBusyId(buyer.id);
    setFeedback(null);
    try {
      await adminRequest(`/admin/buyers/${encodeURIComponent(buyer.id)}`, {
        method: 'DELETE',
      });
      setConfirmDeleteId(null);
      setFeedback({
        type: 'success',
        text: `Removed buyer account ${buyer.email}.`,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to delete buyer account.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateBuyer = async (e) => {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);
    try {
      await adminRequest('/admin/buyers', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setCreateOpen(false);
      setForm(EMPTY_BUYER_FORM);
      setFeedback({
        type: 'success',
        text: `Created approved wholesale buyer account for ${form.companyName}.`,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to create buyer account.',
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-[#E6E4DF] bg-white p-5">
          <p className="text-xs text-[#5C5B57]">Total Wholesale Buyers</p>
          <p className="font-mono text-2xl font-semibold text-[#111111] tabular-nums mt-1">
            {(buyersData?.totalBuyers ?? buyers.length).toLocaleString()}
          </p>
        </div>
        <div className="border border-[#E6E4DF] bg-white p-5">
          <p className="text-xs text-[#5C5B57]">Active &amp; Approved</p>
          <p className="font-mono text-2xl font-semibold text-emerald-800 tabular-nums mt-1">
            {(buyersData?.activeBuyers ?? 0).toLocaleString()}
          </p>
        </div>
        <div className="border border-[#E6E4DF] bg-white p-5">
          <p className="text-xs text-[#5C5B57]">Suspended / Pending</p>
          <p className="font-mono text-2xl font-semibold text-brand-accent tabular-nums mt-1">
            {(buyersData?.suspendedBuyers ?? 0).toLocaleString()}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`p-3.5 text-xs border ${
            feedback.type === 'success'
              ? 'bg-[#F6F1E6] border-[#B89348]/60 text-[#111111]'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="border border-[#E6E4DF] bg-white">
        <div className="p-4 border-b border-[#E6E4DF] bg-[#F7F6F3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 text-[#5C5B57] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search buyer, company, email, country..."
                className="w-full border border-[#E6E4DF] focus:border-[#111111] bg-white pl-9 pr-3 py-2 text-xs outline-none"
              />
            </div>

            <div className="flex items-center border border-[#E6E4DF] bg-white text-xs">
              {['All', 'Active', 'Suspended'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3 py-2 font-semibold transition-colors ${
                    statusFilter === tab
                      ? 'bg-[#111111] text-white'
                      : 'text-[#5C5B57] hover:text-[#111111]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setCreateOpen(true);
              setFeedback(null);
            }}
            className="bg-[#111111] hover-bg-brand-accent text-white px-4 py-2 text-xs font-semibold tracking-wide inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Buyer Account</span>
          </button>
        </div>

        {loading ? (
          <div className="p-8 space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-12 bg-[#F7F6F3] animate-pulse" />
            ))}
          </div>
        ) : filteredBuyers.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Users className="w-6 h-6 text-brand-accent mx-auto" />
            <p className="text-sm font-semibold text-[#111111]">No buyer accounts match your filter</p>
            <p className="text-xs text-[#5C5B57]">Adjust your search query or add a new wholesale buyer.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[840px]">
              <thead className="bg-white border-b border-[#E6E4DF] text-[#5C5B57]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Buyer &amp; Company</th>
                  <th className="py-3 px-3 font-semibold">Location &amp; VAT</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                  <th className="py-3 px-3 font-semibold text-right">Orders</th>
                  <th className="py-3 px-3 font-semibold text-right">Lifetime Spend</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DF]">
                {filteredBuyers.map((buyer) => {
                  const isActive = buyer.status === 'active' && buyer.isWholesaleApproved;
                  const isBusy = busyId === buyer.id;
                  return (
                    <tr key={buyer.id} className="hover:bg-[#F7F6F3]/60">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#111111]">{buyer.companyName}</p>
                        <p className="text-[11px] text-[#5C5B57] mt-0.5">
                          {buyer.name} · <span className="font-mono">{buyer.email}</span>
                        </p>
                      </td>
                      <td className="py-3.5 px-3 text-[#5C5B57]">
                        <span className="block text-[#111111] font-medium">{buyer.country || '—'}</span>
                        <span className="text-[11px] font-mono">{buyer.vatId || buyer.whatsapp || '—'}</span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`text-[11px] font-semibold ${
                            isActive ? 'text-emerald-800' : 'text-red-700'
                          }`}
                        >
                          {isActive ? 'Active Approved' : 'Suspended'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#111111]">
                        {buyer.orderCount ?? 0}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums font-semibold text-[#111111]">
                        ${Number(buyer.totalSpend || 0).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleAccess(buyer)}
                            className={`border px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors disabled:opacity-50 ${
                              isActive
                                ? 'border-[#E6E4DF] hover:border-red-600 hover:text-red-700 text-[#111111]'
                                : 'border-[#111111] bg-[#111111] hover-bg-brand-accent text-white'
                            }`}
                          >
                            {isActive ? (
                              <>
                                <Ban className="w-3 h-3" />
                                <span>Suspend</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Approve</span>
                              </>
                            )}
                          </button>

                          {confirmDeleteId === buyer.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDelete(buyer)}
                                className="bg-red-700 hover:bg-red-800 text-white px-2 py-1.5 text-[11px] font-semibold"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="border border-[#E6E4DF] p-1.5 text-[#5C5B57]"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(buyer.id)}
                              aria-label={`Delete ${buyer.email}`}
                              className="border border-[#E6E4DF] hover:border-red-600 hover:text-red-700 text-[#5C5B57] p-1.5 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-buyer-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="bg-white border border-[#E6E4DF] max-w-lg w-full p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6E4DF]">
              <h3 id="create-buyer-title" className="font-display text-2xl font-semibold text-[#111111]">
                Create Wholesale Buyer Account
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close modal"
                className="p-1.5 text-[#5C5B57] hover:text-[#111111]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBuyer} className="mt-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">Full Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">Company / Boutique *</label>
                  <input
                    required
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">Business Email *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">Initial Password (6+ chars) *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">Country</label>
                  <input
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">WhatsApp / Phone</label>
                  <input
                    value={form.whatsapp}
                    onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                    className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">VAT / EORI</label>
                  <input
                    value={form.vatId}
                    onChange={(e) => setForm({ ...form, vatId: e.target.value })}
                    className="w-full font-mono border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#E6E4DF] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="border border-[#E6E4DF] hover:border-[#111111] px-4 py-2 font-semibold text-[#111111]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="bg-[#111111] hover-bg-brand-accent text-white px-5 py-2 font-semibold transition-colors disabled:opacity-50"
                >
                  {creating ? 'Creating...' : 'Create Approved Buyer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBuyersPanel;
