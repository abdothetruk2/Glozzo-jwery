import React, { useState } from 'react';
import { X, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    closeAuthModal,
    authModalTab,
    setAuthModalTab,
    login,
    register,
    demoWholesaleLogin,
    loading,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [country, setCountry] = useState('United States');
  const [vatId, setVatId] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!agreedToTerms) {
      setErrorMsg('Please accept the Wholesale Terms & Privacy Policy to continue.');
      return;
    }
    if (authModalTab === 'login') {
      const res = await login(email, password);
      if (!res.success) setErrorMsg(res.message || 'Sign in failed.');
    } else {
      const res = await register({
        name,
        companyName,
        email,
        password,
        whatsapp,
        country,
        vatId,
      });
      if (!res.success) setErrorMsg(res.message || 'Registration failed.');
    }
  };

  const handleDemoLogin = async () => {
    setErrorMsg('');
    const res = await demoWholesaleLogin();
    if (!res.success) setErrorMsg(res.message || 'Unable to sign in with demo account.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
    >
      <div className="bg-white border border-[#E6E4DF] max-w-md w-full p-6 sm:p-8 relative shadow-2xl max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close wholesale sign in modal"
          className="absolute right-4 top-4 text-[#5C5B57] hover:text-[#111111] p-2 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6">
          <p className="text-xs text-[#B89348] font-medium mb-1">B2B Trade Portal</p>
          <h2 id="auth-modal-title" className="font-display text-3xl font-semibold text-[#111111]">
            Unlock Wholesale Pricing
          </h2>
          <p className="text-sm text-[#5C5B57] mt-1.5 leading-relaxed">
            Sign in with an approved trade account to view wholesale unit prices and place orders from $150 USD.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDemoLogin}
          disabled={loading}
          className="w-full mb-6 bg-[#F6F1E6] hover:bg-[#B89348] hover:text-white text-[#111111] border border-[#B89348]/60 py-3 px-4 text-xs font-semibold tracking-wide transition-colors flex items-center justify-center gap-2"
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Sign in as Demo Buyer (Maison Lumière)</span>
        </button>

        <div className="grid grid-cols-2 border-b border-[#E6E4DF] mb-5 text-sm font-medium">
          <button
            type="button"
            onClick={() => {
              setAuthModalTab('login');
              setErrorMsg('');
            }}
            className={`py-2.5 border-b-2 transition-colors ${
              authModalTab === 'login'
                ? 'border-[#111111] text-[#111111]'
                : 'border-transparent text-[#5C5B57] hover:text-[#111111]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthModalTab('register');
              setErrorMsg('');
            }}
            className={`py-2.5 border-b-2 transition-colors ${
              authModalTab === 'register'
                ? 'border-[#111111] text-[#111111]'
                : 'border-transparent text-[#5C5B57] hover:text-[#111111]'
            }`}
          >
            Register Trade Account
          </button>
        </div>

        {errorMsg && (
          <div role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 text-red-800 text-xs">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          {authModalTab === 'register' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-[#5C5B57] mb-1">
                    Full Name *
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Elena Rostova"
                    className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none transition-colors"
                  />
                </div>
                <div>
                  <label htmlFor="auth-company" className="block text-xs font-medium text-[#5C5B57] mb-1">
                    Store / Company *
                  </label>
                  <input
                    id="auth-company"
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Maison Lumière LLC"
                    className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="auth-country" className="block text-xs font-medium text-[#5C5B57] mb-1">
                    Country
                  </label>
                  <input
                    id="auth-country"
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none transition-colors"
                  />
                </div>
                <div>
                  <label htmlFor="auth-whatsapp" className="block text-xs font-medium text-[#5C5B57] mb-1">
                    WhatsApp / Phone
                  </label>
                  <input
                    id="auth-whatsapp"
                    type="text"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+44 7700 900077"
                    className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-vat" className="block text-xs font-medium text-[#5C5B57] mb-1">
                  VAT / Tax ID (Optional)
                </label>
                <input
                  id="auth-vat"
                  type="text"
                  value={vatId}
                  onChange={(e) => setVatId(e.target.value)}
                  placeholder="GB99482104"
                  className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none transition-colors"
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#5C5B57] mb-1">
              Business Email *
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="buyer@glozzo.store"
              className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none transition-colors"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-[#5C5B57] mb-1">
              Password *
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none transition-colors"
            />
          </div>

          <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={agreedToTerms}
              onChange={(e) => setAgreedToTerms(e.target.checked)}
              className="mt-0.5 accent-[#111111]"
            />
            <span className="text-xs text-[#5C5B57] leading-relaxed">
              I agree to the Privacy Policy and Wholesale Terms ($150 USD minimum order, zero SKU MOQ).
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#111111] hover:bg-[#B89348] text-white py-3.5 px-4 text-xs font-semibold tracking-wide transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <span>
              {loading
                ? 'Authenticating...'
                : authModalTab === 'login'
                  ? 'Sign In & Unlock Prices'
                  : 'Create Wholesale Account'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default AuthModal;
