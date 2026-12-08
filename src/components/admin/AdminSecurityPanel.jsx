import React, { useState } from 'react';
import { ShieldCheck, KeyRound, CheckCircle2, Info } from 'lucide-react';
import { adminRequest, ApiError, setAdminAuthToken } from '../../lib/api.js';

const AdminSecurityPanel = ({ authMode }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const isEnvManaged = authMode === 'env';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage(null);

    if (newPassword.length < 8) {
      setStatusMessage({ type: 'error', text: 'New password must be at least 8 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatusMessage({ type: 'error', text: 'New password confirmation does not match.' });
      return;
    }

    setSaving(true);
    try {
      const res = await adminRequest('/admin/security/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (res.token) {
        setAdminAuthToken(res.token);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setStatusMessage({
        type: 'success',
        text: res.message || 'Administrator password updated and active session refreshed.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to update administrator password.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="border border-[#E6E4DF] bg-white p-6 space-y-5">
        <div className="flex items-center gap-2.5 pb-4 border-b border-[#E6E4DF]">
          <ShieldCheck className="w-4 h-4 text-brand-accent" />
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#111111]">Administrator Security</h2>
            <p className="text-xs text-[#5C5B57] mt-0.5">
              Rotate your dashboard administrator password and review how admin credentials are stored.
            </p>
          </div>
        </div>

        <div className="bg-[#F7F6F3] border border-[#E6E4DF] p-4 text-xs flex items-start gap-3">
          <Info className="w-4 h-4 text-brand-accent shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#111111]">
              Credential Mode:{' '}
              <span className="font-mono">
                {isEnvManaged ? 'Server Environment Secret (ADMIN_PASSWORD)' : 'Self-Hosted Storefront Password'}
              </span>
            </p>
            <p className="text-[#5C5B57] leading-relaxed">
              {isEnvManaged
                ? 'This deployment currently enforces the ADMIN_PASSWORD server environment variable. To rotate your admin password here, update the ADMIN_PASSWORD secret in your hosting environment and restart the server.'
                : 'Your administrator password is stored as a salted cryptographic hash in your local data store and can be rotated directly below.'}
            </p>
          </div>
        </div>

        {statusMessage && (
          <div
            role="status"
            className={`p-3.5 text-xs flex items-center gap-2 border ${
              statusMessage.type === 'success'
                ? 'bg-[#F6F1E6] border-[#B89348]/60 text-[#111111]'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {statusMessage.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />}
            <span>{statusMessage.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="sec-current-pw" className="block text-xs font-semibold text-[#111111] mb-1.5">
              Current Admin Password *
            </label>
            <input
              id="sec-current-pw"
              type="password"
              required
              disabled={isEnvManaged || saving}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3.5 py-2.5 text-sm outline-none disabled:bg-[#F7F6F3] disabled:text-[#5C5B57]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sec-new-pw" className="block text-xs font-semibold text-[#111111] mb-1.5">
                New Admin Password (8+ chars) *
              </label>
              <input
                id="sec-new-pw"
                type="password"
                required
                minLength={8}
                disabled={isEnvManaged || saving}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3.5 py-2.5 text-sm outline-none disabled:bg-[#F7F6F3] disabled:text-[#5C5B57]"
              />
            </div>

            <div>
              <label htmlFor="sec-confirm-pw" className="block text-xs font-semibold text-[#111111] mb-1.5">
                Confirm New Password *
              </label>
              <input
                id="sec-confirm-pw"
                type="password"
                required
                minLength={8}
                disabled={isEnvManaged || saving}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3.5 py-2.5 text-sm outline-none disabled:bg-[#F7F6F3] disabled:text-[#5C5B57]"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isEnvManaged || saving}
              className="bg-[#111111] hover-bg-brand-accent text-white px-6 py-2.5 text-xs font-semibold tracking-wide inline-flex items-center gap-2 transition-colors disabled:opacity-40"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{saving ? 'Updating Password...' : 'Update Administrator Password'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminSecurityPanel;
