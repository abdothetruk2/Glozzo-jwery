import React, { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { apiRequest, ApiError } from '../lib/api.js';
import { useSiteSettings } from '../context/SiteSettingsContext.jsx';

const TABS = [
  { id: 'business', label: 'Wholesale Terms' },
  { id: 'shipping', label: 'Worldwide Delivery' },
  { id: 'warranty', label: '180-Day Warranty' },
  { id: 'contacts', label: 'Contact Trade Desk' },
];

const TradeInfo = () => {
  const { settings } = useSiteSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.id === rawTab) ? rawTab : 'business';

  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Wholesale Account');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const tradePages = settings.tradePages || {};
  const termsBlocks = Array.isArray(tradePages.termsBlocks) ? tradePages.termsBlocks : [];
  const warrantyParagraphs = String(tradePages.warrantyBody || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const setTab = (tab) => {
    setSearchParams({ tab });
  };

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiRequest('/inquiries', {
        method: 'POST',
        body: JSON.stringify({ name, companyName, email, topic, message }),
      });
      setFeedback({ type: 'success', text: res.message });
      setName('');
      setCompanyName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to send inquiry right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="border-b border-[#E6E4DF] pb-6">
        <p className="text-xs font-medium text-brand-accent mb-1">B2B Operations &amp; Documentation</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#111111]">
          Trade Terms, Delivery &amp; Wholesale Warranty
        </h1>
      </div>

      <div className="flex flex-wrap gap-1 p-1 bg-[#F7F6F3] border border-[#E6E4DF]">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setTab(tab.id)}
            className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === tab.id ? 'bg-white text-[#111111] shadow-xs' : 'text-[#5C5B57] hover:text-[#111111]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'business' && (
        <div className="space-y-8 text-sm text-[#5C5B57] leading-relaxed">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {termsBlocks.map((block, idx) => (
              <div key={`${block.title}-${idx}`} className="space-y-2">
                <h2 className="text-base font-semibold text-[#111111]">{block.title}</h2>
                <p>{block.body}</p>
              </div>
            ))}
          </div>

          <div className="pt-4">
            <Link
              to="/catalog?tag=Bestseller"
              className="inline-flex items-center gap-2 bg-[#111111] hover-bg-brand-accent text-white px-6 py-3.5 text-xs font-semibold tracking-wide transition-colors"
            >
              <span>Browse Proven Bestsellers</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      {activeTab === 'shipping' && (
        <div className="space-y-6">
          <p className="text-sm text-[#5C5B57] leading-relaxed max-w-2xl">{tradePages.shippingNote}</p>
          <div className="overflow-x-auto border border-[#E6E4DF]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F6F3] border-b border-[#E6E4DF] text-[#111111]">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">Shipping Method</th>
                  <th className="py-3.5 px-4 font-semibold">Transit Window</th>
                  <th className="py-3.5 px-4 font-semibold">Standard Rate</th>
                  <th className="py-3.5 px-4 font-semibold">Free Threshold</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DF] text-[#5C5B57]">
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-[#111111]">Economy Tracked Air Mail</td>
                  <td className="py-3.5 px-4">{tradePages.economyTransit || '7–14 business days'}</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-[#111111]">
                    ${Number(settings.economyShippingFee ?? 9).toFixed(2)} USD
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-emerald-800 font-semibold">
                    Free at ${Number(settings.freeEconomyThreshold ?? 300).toFixed(0)}+ USD
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-[#111111]">DHL / UPS Priority Express</td>
                  <td className="py-3.5 px-4">{tradePages.expressTransit || '3–5 business days'}</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-[#111111]">
                    ${Number(settings.expressShippingFee ?? 29).toFixed(2)} USD
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-emerald-800 font-semibold">
                    Free at ${Number(settings.freeExpressThreshold ?? 600).toFixed(0)}+ USD
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'warranty' && (
        <div className="space-y-6 text-sm text-[#5C5B57] leading-relaxed max-w-3xl">
          <h2 className="text-base font-semibold text-[#111111]">
            {tradePages.warrantyTitle || '180-Day Wholesale Quality Guarantee'}
          </h2>
          {warrantyParagraphs.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>
      )}

      {activeTab === 'contacts' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4 text-sm text-[#5C5B57]">
            <h2 className="text-base font-semibold text-[#111111]">Direct B2B Account Desk</h2>
            <p className="leading-relaxed">
              Need assortment recommendations for a new boutique launch or custom bulk replenishment quantities? Message
              our wholesale team directly.
            </p>
            <div className="space-y-2 pt-2 text-xs">
              <p>
                <strong className="text-[#111111]">WhatsApp Daily:</strong> {settings.contactWhatsapp}
              </p>
              <p>
                <strong className="text-[#111111]">Trade Email:</strong> {settings.contactEmail}
              </p>
              <p>
                <strong className="text-[#111111]">Dispatch Hub:</strong> {settings.dispatchHub}
              </p>
            </div>
          </div>

          <form onSubmit={handleInquirySubmit} className="md:col-span-7 border border-[#E6E4DF] p-6 space-y-4 text-sm">
            {feedback && (
              <div
                role="status"
                className={`p-3.5 text-xs flex items-start gap-2 border ${
                  feedback.type === 'success'
                    ? 'bg-brand-accent-soft border-brand-accent/60 text-[#111111]'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5" />}
                <span>{feedback.text}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="inq-name" className="block text-xs font-medium text-[#5C5B57] mb-1">
                  Your Name *
                </label>
                <input
                  id="inq-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none"
                />
              </div>
              <div>
                <label htmlFor="inq-company" className="block text-xs font-medium text-[#5C5B57] mb-1">
                  Store / Company
                </label>
                <input
                  id="inq-company"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="inq-email" className="block text-xs font-medium text-[#5C5B57] mb-1">
                  Business Email *
                </label>
                <input
                  id="inq-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none"
                />
              </div>
              <div>
                <label htmlFor="inq-topic" className="block text-xs font-medium text-[#5C5B57] mb-1">
                  Topic
                </label>
                <select
                  id="inq-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm bg-white outline-none"
                >
                  <option value="Wholesale Account">Wholesale Account</option>
                  <option value="Assortment Planning">Assortment Planning</option>
                  <option value="Custom Bulk Replenishment">Custom Bulk Replenishment</option>
                  <option value="Shipping & Customs">Shipping &amp; Customs</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="inq-msg" className="block text-xs font-medium text-[#5C5B57] mb-1">
                Message *
              </label>
              <textarea
                id="inq-msg"
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us about your boutique, target launch date, or SKU questions..."
                className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2.5 text-sm outline-none resize-y"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="bg-[#111111] hover-bg-brand-accent text-white px-6 py-3 text-xs font-semibold tracking-wide transition-colors disabled:opacity-50"
            >
              {submitting ? 'Sending Message...' : 'Send Wholesale Inquiry'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default TradeInfo;
