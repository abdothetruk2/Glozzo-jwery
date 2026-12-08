import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { Wrench } from 'lucide-react';
import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { SiteSettingsProvider, useSiteSettings } from './context/SiteSettingsContext.jsx';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import AuthModal from './components/AuthModal.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Home from './pages/Home.jsx';
import Catalog from './pages/Catalog.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Checkout from './pages/Checkout.jsx';
import Account from './pages/Account.jsx';
import TradeInfo from './pages/TradeInfo.jsx';
import Admin from './pages/Admin.jsx';

const ScrollToTop = () => {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, search]);
  return null;
};

const MaintenanceScreen = () => {
  const { settings } = useSiteSettings();
  return (
    <div className="min-h-screen bg-[#F7F6F3] text-[#111111] flex flex-col items-center justify-center p-6">
      <div className="max-w-lg w-full bg-white border border-[#E6E4DF] p-8 sm:p-10 space-y-6 text-center">
        <div className="flex justify-center">
          {settings.logoUrl ? (
            <img
              src={settings.logoUrl}
              alt={settings.siteName}
              referrerPolicy="no-referrer"
              className="h-9 w-auto object-contain"
            />
          ) : (
            <span className="font-display text-2xl font-semibold tracking-[0.24em] text-[#111111]">
              {settings.siteName}
            </span>
          )}
        </div>

        <div className="space-y-2.5 pt-2 border-t border-[#E6E4DF]">
          <Wrench className="w-6 h-6 text-brand-accent mx-auto" />
          <h1 className="font-display text-3xl font-semibold text-[#111111]">
            {settings.maintenanceMode?.headline || 'Scheduled Storefront Maintenance'}
          </h1>
          <p className="text-sm text-[#5C5B57] leading-relaxed">
            {settings.maintenanceMode?.message ||
              'We are updating our wholesale catalog and inventory. Please check back shortly.'}
          </p>
        </div>

        <div className="pt-4 border-t border-[#E6E4DF] text-xs text-[#5C5B57] space-y-1">
          <p>
            Trade Desk: <strong className="text-[#111111]">{settings.contactEmail}</strong> ·{' '}
            <strong className="text-[#111111]">{settings.contactWhatsapp}</strong>
          </p>
          <p className="pt-2">
            <Link to="/admin" className="text-brand-accent hover:underline underline-offset-4 font-semibold">
              Administrator Sign-In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

const StorefrontLayout = () => {
  const { settings } = useSiteSettings();

  if (settings.maintenanceMode?.enabled) {
    return <MaintenanceScreen />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111111]">
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/catalog/:category" element={<Catalog />} />
          <Route path="/product/:sku" element={<ProductDetail />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/account" element={<Account />} />
          <Route path="/info" element={<TradeInfo />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <AuthModal />
      <CartDrawer />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <SiteSettingsProvider>
          <AuthProvider>
            <CartProvider>
              <ScrollToTop />
              <Routes>
                <Route path="/admin" element={<Admin />} />
                <Route path="/*" element={<StorefrontLayout />} />
              </Routes>
            </CartProvider>
          </AuthProvider>
        </SiteSettingsProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
