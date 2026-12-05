import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const Header: React.FC = () => {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const { totalUnits, subtotal, setIsCartOpen } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const isActive = (path: string) =>
    path === '/catalog'
      ? location.pathname.startsWith('/catalog') && !location.search.includes('tag=Bestseller')
      : location.pathname === path || `${location.pathname}${location.search}` === path;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E6E4DF]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          to="/"
          className="font-display text-2xl sm:text-[26px] font-semibold tracking-[0.24em] text-[#111111] whitespace-nowrap shrink-0"
        >
          GLOZZO
        </Link>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C5B57]"
        >
          <Link
            to="/catalog"
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#111111] ${
              isActive('/catalog') ? 'text-[#111111] underline underline-offset-8 decoration-[#B89348]' : ''
            }`}
          >
            Catalog
          </Link>
          <Link
            to="/catalog?tag=Bestseller"
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#111111] ${
              location.search.includes('tag=Bestseller')
                ? 'text-[#111111] underline underline-offset-8 decoration-[#B89348]'
                : ''
            }`}
          >
            Bestsellers
          </Link>
          <Link
            to="/catalog/Men's%20Jewelry"
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#111111] ${
              decodeURIComponent(location.pathname).includes("Men's Jewelry")
                ? 'text-[#111111] underline underline-offset-8 decoration-[#B89348]'
                : ''
            }`}
          >
            Men&apos;s Steel
          </Link>
          <Link
            to="/info"
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#111111] ${
              isActive('/info') ? 'text-[#111111] underline underline-offset-8 decoration-[#B89348]' : ''
            }`}
          >
            Trade Info
          </Link>
          {isAuthenticated && (
            <Link
              to="/account"
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#111111] ${
                isActive('/account') ? 'text-[#111111] underline underline-offset-8 decoration-[#B89348]' : ''
              }`}
            >
              Orders
            </Link>
          )}
        </nav>

        {/* Zone 3: Single primary trade action + compact bag trigger */}
        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label={`Open wholesale bag with ${totalUnits} pieces`}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#111111] hover:text-[#B89348] transition-colors whitespace-nowrap shrink-0 py-2"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
            <span className="tabular-nums">
              {totalUnits}
              {isAuthenticated && subtotal > 0 ? ` · $${subtotal.toFixed(0)}` : ''}
            </span>
          </button>

          {!isAuthenticated ? (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="hidden sm:inline-flex items-center justify-center bg-[#111111] hover:bg-[#B89348] text-white px-4 py-2 text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0"
            >
              Wholesale Access
            </button>
          ) : (
            <Link
              to="/account"
              className="hidden sm:inline-flex items-center justify-center bg-[#111111] hover:bg-[#B89348] text-white px-4 py-2 text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 max-w-[180px]"
            >
              <span className="truncate">{user?.companyName}</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 text-[#111111] hover:text-[#B89348] transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E6E4DF] bg-white px-4 py-4 space-y-3 text-sm">
          <Link
            to="/catalog"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 font-medium text-[#111111]"
          >
            Catalog
          </Link>
          <Link
            to="/catalog?tag=Bestseller"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 font-medium text-[#111111]"
          >
            Bestsellers
          </Link>
          <Link
            to="/catalog/Men's%20Jewelry"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 font-medium text-[#111111]"
          >
            Men&apos;s Steel
          </Link>
          <Link
            to="/info"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 font-medium text-[#111111]"
          >
            Trade Info &amp; Shopify CSV
          </Link>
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
  );
};

export default Header;
