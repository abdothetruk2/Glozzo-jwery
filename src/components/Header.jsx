import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useSiteSettings } from '../context/SiteSettingsContext.jsx';

const Header = () => {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const { totalUnits, subtotal, setIsCartOpen } = useCart();
  const { settings } = useSiteSettings();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const location = useLocation();

  const navItems = Array.isArray(settings.headerNav) ? settings.headerNav.slice(0, 5) : [];
  const showAnnouncement = Boolean(settings.announcementBar?.enabled && settings.announcementBar?.text && !announcementDismissed);
  const canShowSubtotal = (isAuthenticated || !settings.requireLoginForPrices) && subtotal > 0;

  const isActive = (url) => {
    if (!url) return false;
    if (url.includes('?')) {
      return `${location.pathname}${location.search}` === url;
    }
    if (url === '/catalog') {
      return location.pathname === '/catalog' && !location.search.includes('tag=');
    }
    return decodeURIComponent(location.pathname) === decodeURIComponent(url);
  };

  return (
    <div className="sticky top-0 z-40">
      {showAnnouncement && (
        <div className="bg-[#111111] text-white h-9 px-4 flex items-center justify-center relative text-xs">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-3 pr-6 truncate">
            <span className="truncate">{settings.announcementBar.text}</span>
            {settings.announcementBar.linkLabel && settings.announcementBar.linkUrl && (
              <Link
                to={settings.announcementBar.linkUrl}
                className="font-semibold underline underline-offset-4 whitespace-nowrap shrink-0 text-brand-accent"
              >
                {settings.announcementBar.linkLabel}
              </Link>
            )}
          </div>
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="bg-white/95 backdrop-blur-sm border-b border-[#E6E4DF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-display text-2xl sm:text-[26px] font-semibold tracking-[0.24em] text-[#111111] whitespace-nowrap shrink-0"
          >
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={settings.siteName}
                referrerPolicy="no-referrer"
                className="h-8 w-auto max-w-[140px] object-contain"
              />
            ) : (
              <span>{settings.siteName}</span>
            )}
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C5B57]"
          >
            {navItems.map((item) => {
              const external = /^https?:\/\//i.test(item.url);
              const classes = `whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#111111] ${
                isActive(item.url) ? 'text-[#111111] underline underline-offset-8 decoration-[var(--color-accent)]' : ''
              }`;
              return external ? (
                <a
                  key={`${item.label}-${item.url}`}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className={classes}
                >
                  {item.label}
                </a>
              ) : (
                <Link key={`${item.label}-${item.url}`} to={item.url} className={classes}>
                  {item.label}
                </Link>
              );
            })}
            {isAuthenticated && (
              <Link
                to="/account"
                className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#111111] ${
                  isActive('/account')
                    ? 'text-[#111111] underline underline-offset-8 decoration-[var(--color-accent)]'
                    : ''
                }`}
              >
                Orders
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label={`Open wholesale bag with ${totalUnits} pieces`}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#111111] hover-text-brand-accent transition-colors whitespace-nowrap shrink-0 py-2"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
              <span className="tabular-nums">
                {totalUnits}
                {canShowSubtotal ? ` · $${subtotal.toFixed(0)}` : ''}
              </span>
            </button>

            {!isAuthenticated ? (
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="hidden sm:inline-flex items-center justify-center bg-[#111111] hover-bg-brand-accent text-white px-4 py-2 text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0"
              >
                Wholesale Access
              </button>
            ) : (
              <Link
                to="/account"
                className="hidden sm:inline-flex items-center justify-center bg-[#111111] hover-bg-brand-accent text-white px-4 py-2 text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 max-w-[180px]"
              >
                <span className="truncate">{user?.companyName}</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden p-2 text-[#111111] hover-text-brand-accent transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E6E4DF] bg-white px-4 py-4 space-y-3 text-sm">
            {navItems.map((item) => (
              <Link
                key={`mob-${item.label}-${item.url}`}
                to={item.url}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 font-medium text-[#111111]"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-[#E6E4DF]">
              {!isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal('login');
                  }}
                  className="w-full bg-[#111111] text-white py-3 text-xs font-semibold tracking-wide"
                >
                  Wholesale Access
                </button>
              ) : (
                <Link
                  to="/account"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full text-center bg-[#111111] text-white py-3 text-xs font-semibold tracking-wide"
                >
                  Account · {user?.companyName}
                </Link>
              )}
            </div>
          </div>
        )}
      </header>
    </div>
  );
};

export default Header;
