import React, { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { apiRequest, ApiError } from '../lib/api';

type InfoTab = 'business' | 'shipping' | 'warranty' | 'shopify' | 'contacts';

const TABS: Array<{ id: InfoTab; label: string }> = [
  { id: 'business', label: 'Wholesale Terms' },
  { id: 'shipping', label: 'Worldwide Delivery' },
  { id: 'warranty', label: '180-Day Warranty' },
  { id: 'shopify', label: 'Shopify CSV Import' },
  { id: 'contacts', label: 'Contact Trade Desk' },
];

const TradeInfo: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') as InfoTab | null;
  const activeTab: InfoTab = TABS.some((t) => t.id === rawTab) ? (rawTab as InfoTab) : 'business';

  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Wholesale Account');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const setTab = (tab: InfoTab) => {
    setSearchParams({ tab });
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>('/inquiries', {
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
        <p className="text-xs font-medium text-[#B89348] mb-1">B2B Operations &amp; Documentation</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#111111]">
          Trade Terms, Delivery &amp; Shopify Integration
        </h1>
      </div>

      {/* Interactive segmented tab controls */}
      <div className="flex flex-wrap gap-1 p-1 bg-[#F7F6F3] border border-[#E6E4DF]">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setTab(tab.id)}
            className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-white text-[#111111] shadow-xs'
                : 'text-[#5C5B57] hover:text-[#111111]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'business' && (
        <div className="space-y-8 text-sm text-[#5C5B57] leading-relaxed">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <h2 className="text-base font-semibold text-[#111111]">01. Minimum Order &amp; Zero SKU MOQ</h2>
              <p>
                Our minimum wholesale purchase order is <strong className="text-[#111111]">$150 USD</strong> across
                the entire catalog, with <strong className="text-[#111111]">zero minimum quantity per SKU</strong>.
                Order 1 piece of 30 styles or 30 pieces of 1 hero bestseller.
              </p>
            </div>
            <div className="space-y-2">
              <h2 className="text-base font-semibold text-[#111111]">02. 18K PVD Waterproof Engineering</h2>
              <p>
                Every gold-toned model uses Physical Vapor Deposition (PVD) of real 18K gold molecularly bonded onto
                316L surgical stainless steel—waterproof, sweat-proof, hypoallergenic, and nickel-free.
              </p>
            </div>
            <div className="space-y-2">
              <h2 className="text-base font-semibold text-[#111111]">03. Boutique Margin Structure</h2>
              <p>
                Standard wholesale prices range from $2.90 to $9.80 USD. Retail partners typically achieve 3.5x–4.5x
                keystone margins ($18–$44 retail price points) with near-zero tarnish returns.
              </p>
            </div>
            <div className="space-y-2">
              <h2 className="text-base font-semibold text-[#111111]">04. Commercial Invoices &amp; VAT Support</h2>
              <p>
                All shipments include harmonized HS code documentation (7117.19) and optional VAT/EORI registration
                numbers for smooth European, UK, US, and GCC customs clearance.
              </p>
            </div>
          </div>

          <div className="pt-4">
            <Link
              to="/catalog?tag=Bestseller"
              className="inline-flex items-center gap-2 bg-[#111111] hover:bg-[#B89348] text-white px-6 py-3.5 text-xs font-semibold tracking-wide transition-colors"
            >
              <span>Browse Proven Bestsellers</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      {activeTab === 'shipping' && (
        <div className="space-y-6">
          <p className="text-sm text-[#5C5B57] leading-relaxed max-w-2xl">
            All stocked SKUs are inspected, individually pouched with SKU barcode labels, and dispatched within 24–48
            business hours.
          </p>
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
                  <td className="py-3.5 px-4">7–14 business days</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-[#111111]">$9.00 USD</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-emerald-800 font-semibold">
                    Free at $300+ USD
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-[#111111]">DHL / UPS Priority Express</td>
                  <td className="py-3.5 px-4">3–5 business days</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-[#111111]">$29.00 USD</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-emerald-800 font-semibold">
                    Free at $600+ USD
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'warranty' && (
        <div className="space-y-6 text-sm text-[#5C5B57] leading-relaxed max-w-3xl">
          <h2 className="text-base font-semibold text-[#111111]">180-Day Wholesale Quality Guarantee</h2>
          <p>
            Every wholesale shipment passes a 3-stage quality assurance check prior to dispatch: ultrasonic cleaning,
            clasp/hinge mechanical tension testing, and visual surface verification under studio lighting.
          </p>
          <p>
            In the rare event that any unit arrives with a transit defect, missing stone, or mechanical clasp issue
            within 180 days of delivery, share the SKU and a photo with your B2B account manager for an immediate credit
            note or free replacement on your next dispatch.
          </p>
        </div>
      )}

      {activeTab === 'shopify' && (
        <div className="space-y-6 text-sm text-[#5C5B57] leading-relaxed max-w-3xl">
          <h2 className="text-base font-semibold text-[#111111]">1-Click Shopify Product CSV Automation</h2>
          <p>
            Every confirmed order in your{' '}
            <Link to="/account" className="text-[#111111] font-semibold underline underline-offset-4">
              Account Dashboard
            </Link>{' '}
            includes a <strong>Download Shopify CSV</strong> button. The generated file matches Shopify’s official
            Product CSV schema out of the box:
          </p>
          <ol className="list-decimal pl-5 space-y-2">
            <li>Open your Shopify Admin and navigate to Products → Import.</li>
            <li>Upload the downloaded <code className="font-mono text-xs text-[#111111]">shopify-import-GLZ-XXXX.csv</code> file.</li>
            <li>
              Each SKU automatically populates its URL handle, HTML specifications list, exact unit weight in grams,
              purchased inventory quantity, wholesale cost per item, and a suggested 3.5x retail price.
            </li>
          </ol>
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
                <strong className="text-[#111111]">WhatsApp Daily:</strong> +66 95 428 9100
              </p>
              <p>
                <strong className="text-[#111111]">Trade Email:</strong> b2b@glozzo.store
              </p>
              <p>
                <strong className="text-[#111111]">Dispatch Hub:</strong> Bangkok International Free Trade Zone
              </p>
            </div>
          </div>

          <form onSubmit={handleInquirySubmit} className="md:col-span-7 border border-[#E6E4DF] p-6 space-y-4 text-sm">
            {feedback && (
              <div
                role="status"
                className={`p-3.5 text-xs flex items-start gap-2 border ${
                  feedback.type === 'success'
                    ? 'bg-[#F6F1E6] border-[#B89348]/60 text-[#111111]'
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
                  <option value="Shopify CSV Integration">Shopify CSV Integration</option>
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
              className="bg-[#111111] hover:bg-[#B89348] text-white px-6 py-3 text-xs font-semibold tracking-wide transition-colors disabled:opacity-50"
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
