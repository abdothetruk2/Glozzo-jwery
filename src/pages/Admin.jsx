import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Sliders,
  LayoutGrid,
  FileText,
  Package,
  Upload,
  DollarSign,
  ClipboardList,
  Users,
  MessageSquare,
  KeyRound,
  LogOut,
  ArrowLeft,
  Menu,
  X,
  Lock,
} from 'lucide-react';
import { adminRequest, ApiError, getAdminAuthToken, setAdminAuthToken } from '../lib/api.js';
import { useSiteSettings } from '../context/SiteSettingsContext.jsx';
import AdminBrandingPanel from '../components/admin/AdminBrandingPanel.jsx';
import AdminLayoutMenusPanel from '../components/admin/AdminLayoutMenusPanel.jsx';
import AdminPagesMaintenancePanel from '../components/admin/AdminPagesMaintenancePanel.jsx';
import AdminProductsPanel from '../components/admin/AdminProductsPanel.jsx';
import AdminBulkImportPanel from '../components/admin/AdminBulkImportPanel.jsx';
import AdminCommerceTaxonomyPanel from '../components/admin/AdminCommerceTaxonomyPanel.jsx';
import AdminOrdersPanel from '../components/admin/AdminOrdersPanel.jsx';
import AdminBuyersPanel from '../components/admin/AdminBuyersPanel.jsx';
import AdminInquiriesPanel from '../components/admin/AdminInquiriesPanel.jsx';
import AdminSecurityPanel from '../components/admin/AdminSecurityPanel.jsx';

const NAV_GROUPS = [
  {
    group: 'Storefront CMS',
    items: [
      {
        id: 'branding',
        label: 'Branding & Theme',
        icon: Sliders,
        subtitle: 'Store name, browser title, logo, media, accent color & fonts',
      },
      {
        id: 'layout',
        label: 'Layout & Menus',
        icon: LayoutGrid,
        subtitle: 'Announcement bar, homepage sections, header & footer menus',
      },
      {
        id: 'pages',
        label: 'Pages & Maintenance',
        icon: FileText,
        subtitle: 'Trade Info policy copy, delivery, warranty & maintenance mode',
      },
    ],
  },
  {
    group: 'Catalog & Rules',
    items: [
      {
        id: 'products',
        label: 'Products',
        icon: Package,
        subtitle: 'Edit SKUs, wholesale unit prices & stock inventory',
      },
      {
        id: 'import',
        label: 'Bulk Import',
        icon: Upload,
        subtitle: 'Upload Excel (.xlsx/.csv) & Word (.docx) sheets',
      },
      {
        id: 'rules',
        label: 'Wholesale Rules',
        icon: DollarSign,
        subtitle: 'Price gating, order minimum, shipping thresholds & taxonomy',
      },
    ],
  },
  {
    group: 'Operations',
    items: [
      {
        id: 'orders',
        label: 'Orders & CSV',
        icon: ClipboardList,
        subtitle: 'Fulfillment statuses, tracking numbers & admin Shopify CSV',
      },
      {
        id: 'buyers',
        label: 'Buyers',
        icon: Users,
        subtitle: 'Approve, suspend, create & manage wholesale accounts',
      },
      {
        id: 'inquiries',
        label: 'Inquiries',
        icon: MessageSquare,
        subtitle: 'Wholesale trade desk inbox & follow-up notes',
      },
      {
        id: 'security',
        label: 'Admin Security',
        icon: KeyRound,
        subtitle: 'Rotate administrator password & session security',
      },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

const Admin = () => {
  const { settings } = useSiteSettings();
  const [authMode, setAuthMode] = useState('loading');
  const [authenticated, setAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState('branding');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  const [productsData, setProductsData] = useState(null);
  const [ordersData, setOrdersData] = useState(null);
  const [buyersData, setBuyersData] = useState(null);
  const [inquiriesData, setInquiriesData] = useState(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState('');

  const loadDashboardData = useCallback(async () => {
    setDataLoading(true);
    setDataError('');
    try {
      const [prodRes, ordRes, buyRes, inqRes] = await Promise.all([
        adminRequest('/admin/products'),
        adminRequest('/admin/orders'),
        adminRequest('/admin/buyers'),
        adminRequest('/admin/inquiries'),
      ]);
      setProductsData(prodRes);
      setOrdersData(ordRes);
      setBuyersData(buyRes);
      setInquiriesData(inqRes);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAdminAuthToken(null);
        setAuthenticated(false);
      } else {
        setDataError(err instanceof Error ? err.message : 'Unable to load admin workspace data.');
      }
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function initAdminState() {
      try {
        const statusRes = await adminRequest('/admin/status');
        if (!active) return;
        setAuthMode(statusRes.mode || 'unclaimed');

        if (getAdminAuthToken()) {
          try {
            await adminRequest('/admin/me');
            if (!active) return;
            setAuthenticated(true);
          } catch {
            setAdminAuthToken(null);
            if (active) setAuthenticated(false);
          }
        }
      } catch {
        if (active) setAuthMode('claimed');
      }
    }
    initAdminState();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (authenticated) {
      loadDashboardData();
    }
  }, [authenticated, loadDashboardData]);

  const handleAdminAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');

    if (authMode === 'unclaimed') {
      if (password.length < 8) {
        setAuthError('Admin password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    setAuthSubmitting(true);
    try {
      const endpoint = authMode === 'unclaimed' ? '/admin/setup' : '/admin/login';
      const res = await adminRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify({ password }),
      });
      setAdminAuthToken(res.token);
      setAuthMode(res.mode || 'claimed');
      setAuthenticated(true);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : 'Authentication failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSignOut = () => {
    setAdminAuthToken(null);
    setAuthenticated(false);
    setProductsData(null);
    setOrdersData(null);
    setBuyersData(null);
    setInquiriesData(null);
  };

  if (authMode === 'loading') {
    return (
      <div className="min-h-screen bg-[#F7F6F3] flex items-center justify-center p-6">
        <div className="border border-[#E6E4DF] bg-white px-8 py-6 text-xs text-[#5C5B57]">
          Checking administrator session...
        </div>
      </div>
    );
  }

  if (!authenticated) {
    const isSetup = authMode === 'unclaimed';

    return (
      <div className="min-h-screen bg-[#F7F6F3] text-[#111111] flex flex-col justify-center items-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white border border-[#E6E4DF] p-7 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-4">
            <span className="font-display text-xl font-semibold tracking-[0.22em] text-[#111111]">
              {settings.siteName}
            </span>
            <Link
              to="/"
              className="text-xs text-[#5C5B57] hover:text-[#111111] inline-flex items-center gap-1 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </Link>
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-accent">
              {isSetup ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
              <span>{isSetup ? 'First-Run Administrator Setup' : 'Store Administrator Portal'}</span>
            </div>
            <h1 className="font-display text-3xl font-semibold text-[#111111]">
              {isSetup ? 'Claim Admin Access' : 'Admin Dashboard Sign-In'}
            </h1>
            <p className="text-xs text-[#5C5B57] leading-relaxed">
              {isSetup
                ? 'Set a strong administrator password to secure storefront branding, theme controls, Excel/Word bulk product imports, buyers, and order CSV exports.'
                : 'Enter your administrator password to manage site branding, theme, layout, wholesale rules, inventory, buyers, and orders.'}
            </p>
          </div>

          {authError && (
            <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs">
              {authError}
            </div>
          )}

          <form onSubmit={handleAdminAuthSubmit} className="space-y-4 text-sm">
            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-[#111111] mb-1.5">
                {isSetup ? 'Create Admin Password *' : 'Admin Password *'}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                minLength={isSetup ? 8 : 1}
                autoComplete={isSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isSetup ? 'Minimum 8 characters' : 'Enter admin password'}
                className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3.5 py-2.5 text-sm outline-none transition-colors"
              />
            </div>

            {isSetup && (
              <div>
                <label htmlFor="admin-password-confirm" className="block text-xs font-semibold text-[#111111] mb-1.5">
                  Confirm Admin Password *
                </label>
                <input
                  id="admin-password-confirm"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3.5 py-2.5 text-sm outline-none transition-colors"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full bg-[#111111] hover-bg-brand-accent text-white py-3.5 px-4 text-xs font-semibold tracking-wide transition-colors disabled:opacity-50"
            >
              {authSubmitting
                ? 'Verifying...'
                : isSetup
                  ? 'Set Password & Open Admin Dashboard'
                  : 'Sign In to Admin Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const currentNav = ALL_NAV_ITEMS.find((n) => n.id === activeTab) || ALL_NAV_ITEMS[0];
  const existingSkus = (productsData?.products || []).map((p) => p.sku);
  const openInquiries = inquiriesData?.openCount ?? 0;

  const getCountHint = (id) => {
    if (id === 'products' && productsData) return productsData.totalSkus;
    if (id === 'orders' && ordersData) return ordersData.totalOrders;
    if (id === 'buyers' && buyersData) return buyersData.totalBuyers;
    if (id === 'inquiries' && openInquiries > 0) return openInquiries;
    return null;
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-6 h-16 flex items-center justify-between border-b border-[#E6E4DF] shrink-0">
        <div className="min-w-0">
          <span className="font-display text-lg font-semibold tracking-[0.22em] text-[#111111] block leading-none truncate">
            {settings.siteName}
          </span>
          <span className="text-[11px] text-brand-accent font-medium block mt-1">Site Control Center</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 text-[#5C5B57] hover:text-[#111111]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav aria-label="Admin sections" className="flex-1 overflow-y-auto p-3 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.group} className="space-y-1">
            <p className="px-3.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5C5B57]">
              {group.group}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const countHint = getCountHint(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left text-xs font-semibold transition-colors border ${
                    active
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-transparent text-[#5C5B57] border-transparent hover:bg-[#F7F6F3] hover:text-[#111111]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#D4B36A]' : 'text-[#5C5B57]'}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {countHint !== null && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        active ? 'text-white/80' : 'text-[#5C5B57]'
                      }`}
                    >
                      {countHint}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-[#E6E4DF] space-y-1 text-xs shrink-0">
        <Link
          to="/"
          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[#5C5B57] hover:text-[#111111] hover:bg-[#F7F6F3] font-medium transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Storefront</span>
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[#5C5B57] hover:text-red-700 hover:bg-red-50/60 font-medium transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out Admin</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F6F3] text-[#111111] flex">
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-[#E6E4DF] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/45" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative z-10 w-64 bg-white border-r border-[#E6E4DF] h-full">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E6E4DF] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 -ml-2 text-[#111111] hover-text-brand-accent"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#5C5B57]">
                <span>Admin</span>
                <span>/</span>
                <span className="font-semibold text-[#111111]">{currentNav.label}</span>
              </div>
              <p className="text-[11px] text-[#5C5B57] truncate hidden sm:block">{currentNav.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs shrink-0">
            {settings.maintenanceMode?.enabled && (
              <button
                type="button"
                onClick={() => setActiveTab('pages')}
                className="text-[11px] font-semibold text-red-700 border border-red-200 bg-red-50 px-2.5 py-1 hover:bg-red-100 transition-colors"
              >
                Maintenance Mode On
              </button>
            )}
            {productsData && (
              <span className="hidden xl:inline font-mono text-[#5C5B57] tabular-nums">
                {productsData.totalSkus} SKUs · {ordersData?.totalOrders ?? 0} Orders · {buyersData?.totalBuyers ?? 0} Buyers
              </span>
            )}
            <Link
              to="/"
              className="border border-[#E6E4DF] hover:border-[#111111] px-3.5 py-1.5 text-xs font-semibold text-[#111111] transition-colors whitespace-nowrap"
            >
              View Live Store
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1360px] w-full mx-auto space-y-6">
          {dataError && (
            <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-800 text-xs">
              {dataError}
            </div>
          )}

          {activeTab === 'branding' && <AdminBrandingPanel />}
          {activeTab === 'layout' && <AdminLayoutMenusPanel />}
          {activeTab === 'pages' && <AdminPagesMaintenancePanel />}
          {activeTab === 'products' && (
            <AdminProductsPanel
              productsData={productsData}
              loading={dataLoading && !productsData}
              onRefresh={loadDashboardData}
            />
          )}
          {activeTab === 'import' && (
            <AdminBulkImportPanel existingSkus={existingSkus} onImportComplete={loadDashboardData} />
          )}
          {activeTab === 'rules' && <AdminCommerceTaxonomyPanel />}
          {activeTab === 'orders' && (
            <AdminOrdersPanel
              ordersData={ordersData}
              loading={dataLoading && !ordersData}
              onRefresh={loadDashboardData}
            />
          )}
          {activeTab === 'buyers' && (
            <AdminBuyersPanel
              buyersData={buyersData}
              loading={dataLoading && !buyersData}
              onRefresh={loadDashboardData}
            />
          )}
          {activeTab === 'inquiries' && (
            <AdminInquiriesPanel
              inquiriesData={inquiriesData}
              loading={dataLoading && !inquiriesData}
              onRefresh={loadDashboardData}
            />
          )}
          {activeTab === 'security' && <AdminSecurityPanel authMode={authMode} />}
        </main>
      </div>
    </div>
  );
};

export default Admin;
