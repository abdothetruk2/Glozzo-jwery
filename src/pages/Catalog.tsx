import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { RotateCcw, Lock, Search, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import type { CatalogFacets, CatalogResponse, Product } from '../types';

const EMPTY_FACETS: CatalogFacets = {
  categories: [],
  brands: [],
  materials: [],
  inserts: [],
  badges: [],
};

const Catalog: React.FC = () => {
  const { category: routeCategory } = useParams<{ category?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated, openAuthModal } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [facets, setFacets] = useState<CatalogFacets>(EMPTY_FACETS);
  const [totalMatching, setTotalMatching] = useState(0);
  const [totalCatalogUnitsInStock, setTotalCatalogUnitsInStock] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');

  const decodedCategory = routeCategory ? decodeURIComponent(routeCategory) : '';
  const selectedBrands = searchParams.get('brand')?.split(',').filter(Boolean) || [];
  const selectedMaterials = searchParams.get('material')?.split(',').filter(Boolean) || [];
  const selectedInserts = searchParams.get('inserts')?.split(',').filter(Boolean) || [];
  const selectedTags = searchParams.get('tag')?.split(',').filter(Boolean) || [];
  const inStockOnly = searchParams.get('inStockOnly') === 'true';
  const sortOrder = searchParams.get('sort') || 'bestsellers';
  const searchQuery = searchParams.get('search') || '';

  useEffect(() => {
    setSearchInput(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = new URLSearchParams(searchParams);
    if (decodedCategory) params.set('category', decodedCategory);

    apiRequest<CatalogResponse>(`/products?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        setProducts(data.products || []);
        setTotalMatching(data.totalMatching || 0);
        setTotalCatalogUnitsInStock(data.totalCatalogUnitsInStock || 0);
        if (data.facets) setFacets(data.facets);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load wholesale catalog.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [decodedCategory, searchParams, isAuthenticated]);

  const toggleMultiParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    const current = next.get(key)?.split(',').filter(Boolean) || [];
    const updated = current.includes(value) ? current.filter((i) => i !== value) : [...current, value];
    if (updated.length > 0) next.set(key, updated.join(','));
    else next.delete(key);
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (searchInput.trim()) next.set('search', searchInput.trim());
    else next.delete('search');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const hasActiveFilters =
    selectedBrands.length > 0 ||
    selectedMaterials.length > 0 ||
    selectedInserts.length > 0 ||
    selectedTags.length > 0 ||
    inStockOnly ||
    Boolean(searchQuery);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      {/* Header & Workspace Toolbar */}
      <div className="border-b border-[#E6E4DF] pb-6 mb-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs text-[#5C5B57] mb-1">
              <Link to="/" className="hover:text-[#111111]">
                Home
              </Link>
              <span className="mx-1.5">/</span>
              <span>{decodedCategory || 'Wholesale Catalog'}</span>
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#111111]">
              {decodedCategory || 'All Wholesale Jewelry'}
            </h1>
            <p className="text-xs text-[#5C5B57] mt-1.5 tabular-nums">
              {totalMatching} matching SKUs · {totalCatalogUnitsInStock.toLocaleString()} total pieces ready to dispatch
            </p>
          </div>

          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="bg-[#F6F1E6] hover:bg-[#B89348] hover:text-white text-[#111111] border border-[#B89348]/60 px-4 py-2.5 text-xs font-semibold tracking-wide transition-colors inline-flex items-center gap-2 self-start md:self-auto whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Sign in to unlock wholesale prices</span>
            </button>
          )}
        </div>

        {/* Search & Sort Workspace Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by SKU (e.g. 91545-0), collection, or keyword..."
              aria-label="Search wholesale catalog by SKU or keyword"
              className="w-full bg-[#F7F6F3] border border-[#E6E4DF] focus:border-[#111111] focus:bg-white pl-4 pr-16 py-2.5 text-xs outline-none transition-colors"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchInput('');
                  const next = new URLSearchParams(searchParams);
                  next.delete('search');
                  setSearchParams(next);
                }}
                className="absolute right-9 top-1/2 -translate-y-1/2 p-1 text-[#5C5B57] hover:text-[#111111]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="submit"
              aria-label="Submit catalog search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5C5B57] hover:text-[#111111]"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          <div className="flex items-center gap-3">
            <label htmlFor="catalog-sort" className="text-xs text-[#5C5B57] whitespace-nowrap">
              Sort by
            </label>
            <select
              id="catalog-sort"
              value={sortOrder}
              onChange={(e) => {
                const next = new URLSearchParams(searchParams);
                next.set('sort', e.target.value);
                setSearchParams(next);
              }}
              className="border border-[#E6E4DF] focus:border-[#111111] bg-white px-3 py-2 text-xs outline-none"
            >
              <option value="bestsellers">Bestsellers</option>
              <option value="newest">Newest Arrivals</option>
              {isAuthenticated && <option value="price_asc">Wholesale Price: Low to High</option>}
              {isAuthenticated && <option value="price_desc">Wholesale Price: High to Low</option>}
            </select>
          </div>
        </div>
      </div>

      {/* Main Split: Faceted Filter Sidebar + Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-3 space-y-6 text-xs">
          <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-3">
            <span className="font-semibold text-[#111111]">Refine Catalog</span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-[#5C5B57] hover:text-[#111111] inline-flex items-center gap-1 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {/* Categories */}
          <div>
            <h2 className="font-semibold text-[#111111] mb-2.5">Categories</h2>
            <ul className="space-y-1.5">
              <li>
                <Link
                  to="/catalog"
                  className={`flex justify-between py-1 transition-colors ${
                    !decodedCategory ? 'font-semibold text-[#111111]' : 'text-[#5C5B57] hover:text-[#111111]'
                  }`}
                >
                  <span>All Categories</span>
                </Link>
              </li>
              {facets.categories.map((cat) => (
                <li key={cat._id}>
                  <Link
                    to={`/catalog/${encodeURIComponent(cat._id)}`}
                    className={`flex justify-between py-1 transition-colors ${
                      decodedCategory === cat._id
                        ? 'font-semibold text-[#111111]'
                        : 'text-[#5C5B57] hover:text-[#111111]'
                    }`}
                  >
                    <span>{cat._id}</span>
                    <span className="font-mono text-[#5C5B57] tabular-nums">{cat.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Highlights / Tags */}
          <div className="border-t border-[#E6E4DF] pt-5">
            <h2 className="font-semibold text-[#111111] mb-2.5">Highlights</h2>
            <div className="space-y-2">
              {['Bestseller', 'New', 'Sale'].map((tag) => (
                <label key={tag} className="flex items-center justify-between cursor-pointer text-[#5C5B57] hover:text-[#111111]">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedTags.includes(tag)}
                      onChange={() => toggleMultiParam('tag', tag)}
                      className="accent-[#111111]"
                    />
                    <span>{tag}</span>
                  </span>
                </label>
              ))}
              <label className="flex items-center gap-2 cursor-pointer text-[#5C5B57] hover:text-[#111111] pt-1">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={() => {
                    const next = new URLSearchParams(searchParams);
                    if (inStockOnly) next.delete('inStockOnly');
                    else next.set('inStockOnly', 'true');
                    setSearchParams(next);
                  }}
                  className="accent-[#111111]"
                />
                <span>In stock only</span>
              </label>
            </div>
          </div>

          {/* Collections */}
          <div className="border-t border-[#E6E4DF] pt-5">
            <h2 className="font-semibold text-[#111111] mb-2.5">Collections</h2>
            <div className="space-y-2">
              {facets.brands.map((brand) => (
                <label
                  key={brand._id}
                  className="flex items-center justify-between cursor-pointer text-[#5C5B57] hover:text-[#111111]"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedBrands.includes(brand._id)}
                      onChange={() => toggleMultiParam('brand', brand._id)}
                      className="accent-[#111111]"
                    />
                    <span>{brand._id}</span>
                  </span>
                  <span className="font-mono tabular-nums">{brand.count}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Materials */}
          <div className="border-t border-[#E6E4DF] pt-5">
            <h2 className="font-semibold text-[#111111] mb-2.5">Material &amp; Finish</h2>
            <div className="space-y-2">
              {facets.materials.map((mat) => (
                <label
                  key={mat._id}
                  className="flex items-center justify-between cursor-pointer text-[#5C5B57] hover:text-[#111111]"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedMaterials.includes(mat._id)}
                      onChange={() => toggleMultiParam('material', mat._id)}
                      className="accent-[#111111]"
                    />
                    <span>{mat._id}</span>
                  </span>
                  <span className="font-mono tabular-nums">{mat.count}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Inserts */}
          {facets.inserts.length > 0 && (
            <div className="border-t border-[#E6E4DF] pt-5">
              <h2 className="font-semibold text-[#111111] mb-2.5">Stone &amp; Inserts</h2>
              <div className="space-y-2">
                {facets.inserts.map((ins) => (
                  <label
                    key={ins._id}
                    className="flex items-center justify-between cursor-pointer text-[#5C5B57] hover:text-[#111111]"
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedInserts.includes(ins._id)}
                        onChange={() => toggleMultiParam('inserts', ins._id)}
                        className="accent-[#111111]"
                      />
                      <span>{ins._id}</span>
                    </span>
                    <span className="font-mono tabular-nums">{ins.count}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {error && (
            <div role="alert" className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 text-xs">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="aspect-[3/4] bg-[#F7F6F3] border border-[#E6E4DF] animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="border border-[#E6E4DF] bg-[#F7F6F3] p-12 text-center space-y-4">
              <p className="text-sm font-semibold text-[#111111]">No matching wholesale SKUs found.</p>
              <p className="text-xs text-[#5C5B57]">
                Try removing one of your active filters or searching a different SKU number.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="bg-[#111111] hover:bg-[#B89348] text-white px-5 py-2.5 text-xs font-semibold tracking-wide transition-colors"
              >
                Reset all filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <ProductCard key={product.sku} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Catalog;
