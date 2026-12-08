import React, { useMemo, useState } from 'react';
import { MessageSquare, Save, Trash2, X, Mail } from 'lucide-react';
import { adminRequest, ApiError } from '../../lib/api.js';

const INQUIRY_STATUSES = ['New', 'In Progress', 'Replied', 'Archived'];

const AdminInquiriesPanel = ({ inquiriesData, loading, onRefresh }) => {
  const inquiries = inquiriesData?.inquiries || [];
  const [statusFilter, setStatusFilter] = useState('All');
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const filteredInquiries = useMemo(() => {
    if (statusFilter === 'All') return inquiries;
    return inquiries.filter((i) => (i.status || 'New') === statusFilter);
  }, [inquiries, statusFilter]);

  const setDraftField = (inquiry, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [inquiry.id]: {
        status: prev[inquiry.id]?.status ?? inquiry.status ?? 'New',
        adminNotes: prev[inquiry.id]?.adminNotes ?? inquiry.adminNotes ?? '',
        [field]: value,
      },
    }));
  };

  const handleSaveInquiry = async (inquiry) => {
    const draft = drafts[inquiry.id];
    if (!draft) return;
    setSavingId(inquiry.id);
    setFeedback(null);
    try {
      await adminRequest(`/admin/inquiries/${encodeURIComponent(inquiry.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: draft.status,
          adminNotes: draft.adminNotes,
        }),
      });
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[inquiry.id];
        return next;
      });
      setFeedback({ type: 'success', text: `Updated inquiry from ${inquiry.name}.` });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to update inquiry.',
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (inquiry) => {
    setSavingId(inquiry.id);
    setFeedback(null);
    try {
      await adminRequest(`/admin/inquiries/${encodeURIComponent(inquiry.id)}`, {
        method: 'DELETE',
      });
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: `Deleted inquiry from ${inquiry.name}.` });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to delete inquiry.',
      });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-[#E6E4DF] bg-white p-5">
          <p className="text-xs text-[#5C5B57]">Total Wholesale Inquiries</p>
          <p className="font-mono text-2xl font-semibold text-[#111111] tabular-nums mt-1">
            {(inquiriesData?.totalInquiries ?? inquiries.length).toLocaleString()}
          </p>
        </div>
        <div className="border border-[#E6E4DF] bg-white p-5">
          <p className="text-xs text-[#5C5B57]">Open (New / In Progress)</p>
          <p className="font-mono text-2xl font-semibold text-brand-accent tabular-nums mt-1">
            {(inquiriesData?.openCount ?? 0).toLocaleString()}
          </p>
        </div>
        <div className="border border-[#E6E4DF] bg-white p-5">
          <p className="text-xs text-[#5C5B57]">Replied / Archived</p>
          <p className="font-mono text-2xl font-semibold text-emerald-800 tabular-nums mt-1">
            {Math.max(0, (inquiriesData?.totalInquiries ?? inquiries.length) - (inquiriesData?.openCount ?? 0)).toLocaleString()}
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
        <div className="p-4 border-b border-[#E6E4DF] bg-[#F7F6F3] flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold text-[#111111]">Wholesale Trade Desk Inbox</p>
          <div className="flex flex-wrap items-center border border-[#E6E4DF] bg-white text-xs">
            {['All', ...INQUIRY_STATUSES].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 font-semibold transition-colors ${
                  statusFilter === tab ? 'bg-[#111111] text-white' : 'text-[#5C5B57] hover:text-[#111111]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="p-8 space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-24 bg-[#F7F6F3] animate-pulse" />
            ))}
          </div>
        ) : filteredInquiries.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <MessageSquare className="w-6 h-6 text-brand-accent mx-auto" />
            <p className="text-sm font-semibold text-[#111111]">No wholesale inquiries in this view</p>
            <p className="text-xs text-[#5C5B57]">
              Buyer messages submitted through the Trade Info contact form appear here automatically.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E6E4DF]">
            {filteredInquiries.map((inquiry) => {
              const draft = drafts[inquiry.id];
              const currentStatus = draft?.status ?? inquiry.status ?? 'New';
              const currentNotes = draft?.adminNotes ?? inquiry.adminNotes ?? '';
              const isDirty = Boolean(
                draft &&
                  (draft.status !== (inquiry.status || 'New') ||
                    draft.adminNotes !== (inquiry.adminNotes || ''))
              );
              const isBusy = savingId === inquiry.id;

              return (
                <div key={inquiry.id} className="p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#111111]">{inquiry.name}</span>
                        <span className="text-xs text-[#5C5B57]">·</span>
                        <a
                          href={`mailto:${inquiry.email}`}
                          className="text-xs font-mono text-brand-accent hover:underline inline-flex items-center gap-1"
                        >
                          <Mail className="w-3 h-3" />
                          <span>{inquiry.email}</span>
                        </a>
                      </div>
                      <p className="text-[11px] font-mono text-[#5C5B57]">
                        Received {new Date(inquiry.createdAt).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Status for inquiry from ${inquiry.name}`}
                        value={currentStatus}
                        onChange={(e) => setDraftField(inquiry, 'status', e.target.value)}
                        className="border border-[#E6E4DF] focus:border-[#111111] bg-white px-2.5 py-1.5 text-xs font-semibold outline-none"
                      >
                        {INQUIRY_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      {confirmDeleteId === inquiry.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(inquiry)}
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
                          onClick={() => setConfirmDeleteId(inquiry.id)}
                          aria-label={`Delete inquiry from ${inquiry.name}`}
                          className="border border-[#E6E4DF] hover:border-red-600 hover:text-red-700 text-[#5C5B57] p-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="bg-[#F7F6F3] border border-[#E6E4DF] p-4 text-xs text-[#111111] leading-relaxed whitespace-pre-line">
                    {inquiry.message}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                    <div className="flex-1">
                      <label className="block text-[11px] font-semibold text-[#5C5B57] mb-1">
                        Internal Reply / Follow-up Notes
                      </label>
                      <input
                        type="text"
                        maxLength={1000}
                        value={currentNotes}
                        onChange={(e) => setDraftField(inquiry, 'adminNotes', e.target.value)}
                        placeholder="Record quote sent, WhatsApp follow-up, or MOQ notes..."
                        className="w-full border border-[#E6E4DF] focus:border-[#111111] bg-white px-3 py-2 text-xs outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!isDirty || isBusy}
                      onClick={() => handleSaveInquiry(inquiry)}
                      className="bg-[#111111] hover-bg-brand-accent text-white px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{isBusy ? 'Saving...' : 'Save Triage'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminInquiriesPanel;
