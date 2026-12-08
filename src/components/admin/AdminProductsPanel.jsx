import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Check, X, Package } from 'lucide-react';
import { adminRequest, ApiError } from '../../lib/api.js';
import JewelryImage from '../JewelryImage.jsx';
import { useSiteSettings } from '../../context/SiteSettingsContext.jsx';

const MATERIALS = ['18K Gold-Plated Steel', 'Uncoated Steel'];
const INSERTS = ['None', 'Cubic Zirconia', 'Natural Pearl', 'Enamel', 'Crystal Glass'];

const EMPTY_PRODUCT = {
  sku: '',
  title: '',
  category: 'Necklaces',
  brand: 'Intensity',
  material: '18K Gold-Plated Steel',
  price: '5.50',
  originalPrice: '',
  stockCount: '50',
  description: '',
  lengthCm: '42.0',
  widthCm: '0.6',
  inserts: 'None',
  massGrams: '11.0',
  badges: ['New'],
  image: '',
};

const AdminProductsPanel = ({ productsData, loading, onRefresh }) => {
  const { settings } = useSiteSettings();
  const categories = settings.categories?.length ? settings.categories : ['Necklaces', 'Bracelets', 'Earrings', 'Rings'];
  const brands = settings.collections?.length ? settings.collections : ['Intensity'];
  const badgeOptions = settings.badges?.length ? settings.badges : ['Bestseller', 'New', 'Sale'];
  const products = productsData?.products || [];
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [inlineDrafts, setInlineDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [modalProduct, setModalProduct] = useState(null);
  const [modalSaving, setModalSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (q) {
        const hay = `${p.sku} ${p.title} ${p.brand} ${p.category} ${p.material}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, search, categoryFilter]);

  const setDraftField = (productId, product, field, value) => {
    setInlineDrafts((prev) => ({
      ...prev,
      [productId]: {
        price: prev[productId]?.price ?? String(product.price),
        stockCount: prev[productId]?.stockCount ?? String(product.stockCount),
        [field]: value,
      },
    }));
  };

  const handleQuickSave = async (product) => {
    const draft = inlineDrafts[product.id];
    if (!draft) return;
    setSavingId(product.id);
    setFeedback(null);

    try {
      await adminRequest(`/admin/products/${encodeURIComponent(product.id)}`, {
        method: 'PUT',
        body: JSON.stringify({
          price: Number(draft.price),
          stockCount: Math.max(0, Number.parseInt(draft.stockCount, 10) || 0),
        }),
      });
      setInlineDrafts((prev) => {
        const next = { ...prev };
        delete next[product.id];
        return next;
      });
      setFeedback({ type: 'success', text: `Updated SKU ${product.sku} inventory and price.` });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to save product changes.',
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (product) => {
    setDeletingId(product.id);
    setFeedback(null);
    try {
      await adminRequest(`/admin/products/${encodeURIComponent(product.id)}`, {
        method: 'DELETE',
      });
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: `Deleted SKU ${product.sku} from catalog.` });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to delete product.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const openCreateModal = () => {
    setModalProduct({
      mode: 'create',
      form: {
        ...EMPTY_PRODUCT,
        category: categories[0] || 'Necklaces',
        brand: brands[0] || 'Intensity',
        badges: badgeOptions.includes('New') ? ['New'] : [],
      },
    });
    setFeedback(null);
  };

  const openEditModal = (product) => {
    setModalProduct({
      mode: 'edit',
      id: product.id,
      form: {
        sku: product.sku,
        title: product.title,
        category: product.category,
        brand: product.brand,
        material: product.material,
        price: String(product.price),
        originalPrice: product.originalPrice ? String(product.originalPrice) : '',
        stockCount: String(product.stockCount),
        description: product.description || '',
        lengthCm: product.specs?.lengthCm || '40.0',
        widthCm: product.specs?.widthCm || '0.6',
        inserts: product.specs?.inserts || 'None',
        massGrams: String(product.specs?.massGrams ?? 10),
        badges: product.badges || [],
        image: product.images?.[0] || '',
      },
    });
    setFeedback(null);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (!modalProduct) return;
    setModalSaving(true);
    setFeedback(null);

    const { form, mode, id } = modalProduct;
    const payload = {
      sku: form.sku.trim(),
      title: form.title.trim(),
      category: form.category,
      brand: form.brand,
      material: form.material,
      price: Number(form.price),
      originalPrice: form.originalPrice ? Number(form.originalPrice) : null,
      stockCount: Math.max(0, Number.parseInt(form.stockCount, 10) || 0),
      description: form.description.trim(),
      badges: form.badges,
      image: form.image.trim() || undefined,
      images: form.image.trim() ? [form.image.trim()] : undefined,
      specs: {
        lengthCm: form.lengthCm.trim(),
        widthCm: form.widthCm.trim(),
        inserts: form.inserts,
        massGrams: Number(form.massGrams) || 10,
      },
    };

    try {
      if (mode === 'create') {
        await adminRequest('/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setFeedback({ type: 'success', text: `Added new product SKU ${payload.sku}.` });
      } else {
        await adminRequest(`/admin/products/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setFeedback({ type: 'success', text: `Saved changes to SKU ${payload.sku}.` });
      }
      setModalProduct(null);
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to save product.',
      });
    } finally {
      setModalSaving(false);
    }
  };

  const toggleBadge = (badge) => {
    setModalProduct((prev) => {
      if (!prev) return prev;
      const exists = prev.form.badges.includes(badge);
      return {
        ...prev,
        form: {
          ...prev.form,
          badges: exists ? prev.form.badges.filter((b) => b !== badge) : [...prev.form.badges, badge],
        },
      };
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-[#E6E4DF] bg-white p-5">
          <p className="text-xs text-[#5C5B57]">Total Active SKUs</p>
          <p className="font-mono text-2xl font-semibold text-[#111111] tabular-nums mt-1">
            {(productsData?.totalSkus ?? products.length).toLocaleString()}
          </p>
        </div>
        <div className="border border-[#E6E4DF] bg-white p-5">
          <p className="text-xs text-[#5C5B57]">Total Units in Stock</p>
          <p className="font-mono text-2xl font-semibold text-[#111111] tabular-nums mt-1">
            {(productsData?.totalUnits ?? 0).toLocaleString()}
          </p>
        </div>
        <div className="border border-[#E6E4DF] bg-white p-5">
          <p className="text-xs text-[#5C5B57]">Low Stock SKUs (≤ 25 units)</p>
          <p className="font-mono text-2xl font-semibold text-[#B89348] tabular-nums mt-1">
            {(productsData?.lowStockCount ?? 0).toLocaleString()}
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
        <div className="p-4 border-b border-[#E6E4DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F7F6F3]">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 text-[#5C5B57] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SKU, title, collection..."
                className="w-full border border-[#E6E4DF] focus:border-[#111111] bg-white pl-9 pr-3 py-2 text-xs outline-none"
              />
            </div>

            <select
              aria-label="Filter products by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="border border-[#E6E4DF] focus:border-[#111111] bg-white px-3 py-2 text-xs outline-none"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="bg-[#111111] hover:bg-[#B89348] text-white px-4 py-2 text-xs font-semibold tracking-wide inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Product</span>
          </button>
        </div>

        {loading ? (
          <div className="p-8 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-12 bg-[#F7F6F3] animate-pulse" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Package className="w-6 h-6 text-[#B89348] mx-auto" />
            <p className="text-sm font-semibold text-[#111111]">No matching products found</p>
            <p className="text-xs text-[#5C5B57]">Adjust your search filter or add a new SKU to the catalog.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[880px]">
              <thead className="bg-white border-b border-[#E6E4DF] text-[#5C5B57]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Product</th>
                  <th className="py-3 px-3 font-semibold w-28">SKU</th>
                  <th className="py-3 px-3 font-semibold w-36">Category / Line</th>
                  <th className="py-3 px-3 font-semibold w-28">Wholesale ($)</th>
                  <th className="py-3 px-3 font-semibold w-24">Stock</th>
                  <th className="py-3 px-4 font-semibold text-right w-44">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DF]">
                {filteredProducts.map((product) => {
                  const draft = inlineDrafts[product.id];
                  const priceVal = draft ? draft.price : String(product.price);
                  const stockVal = draft ? draft.stockCount : String(product.stockCount);
                  const isDirty = Boolean(
                    draft &&
                      (Number(draft.price) !== product.price ||
                        Number.parseInt(draft.stockCount, 10) !== product.stockCount)
                  );

                  return (
                    <tr key={product.id} className="hover:bg-[#F7F6F3]/60">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 shrink-0 bg-[#F7F6F3] border border-[#E6E4DF] overflow-hidden">
                            <JewelryImage src={product.images?.[0]} alt={product.title} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#111111] line-clamp-1">{product.title}</p>
                            <p className="text-[11px] text-[#5C5B57] mt-0.5">{product.material}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 font-mono font-medium text-[#111111]">{product.sku}</td>

                      <td className="py-3 px-3">
                        <span className="block font-medium text-[#111111]">{product.category}</span>
                        <span className="text-[11px] text-[#5C5B57]">{product.brand}</span>
                      </td>

                      <td className="py-3 px-3">
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          aria-label={`Wholesale price for ${product.sku}`}
                          value={priceVal}
                          onChange={(e) => setDraftField(product.id, product, 'price', e.target.value)}
                          className="w-24 font-mono tabular-nums border border-[#E6E4DF] focus:border-[#111111] bg-white px-2 py-1.5 text-xs outline-none"
                        />
                      </td>

                      <td className="py-3 px-3">
                        <input
                          type="number"
                          min="0"
                          aria-label={`Stock count for ${product.sku}`}
                          value={stockVal}
                          onChange={(e) => setDraftField(product.id, product, 'stockCount', e.target.value)}
                          className={`w-20 font-mono tabular-nums border focus:border-[#111111] bg-white px-2 py-1.5 text-xs outline-none ${
                            Number(stockVal) <= 25 ? 'border-[#B89348] text-[#8A6B29] font-semibold' : 'border-[#E6E4DF]'
                          }`}
                        />
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {isDirty && (
                            <button
                              type="button"
                              disabled={savingId === product.id}
                              onClick={() => handleQuickSave(product)}
                              className="bg-[#111111] hover:bg-[#B89348] text-white px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors disabled:opacity-50"
                            >
                              <Check className="w-3 h-3" />
                              <span>{savingId === product.id ? '...' : 'Save'}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            aria-label={`Edit ${product.sku}`}
                            className="border border-[#E6E4DF] hover:border-[#111111] text-[#111111] p-1.5 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          {confirmDeleteId === product.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={deletingId === product.id}
                                onClick={() => handleDelete(product)}
                                className="bg-red-700 hover:bg-red-800 text-white px-2 py-1.5 text-[11px] font-semibold"
                              >
                                {deletingId === product.id ? '...' : 'Confirm'}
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
                              onClick={() => setConfirmDeleteId(product.id)}
                              aria-label={`Delete ${product.sku}`}
                              className="border border-[#E6E4DF] hover:border-red-600 hover:text-red-700 text-[#5C5B57] p-1.5 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="bg-white border border-[#E6E4DF] max-w-2xl w-full p-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6E4DF]">
              <h3 id="product-modal-title" className="font-display text-2xl font-semibold text-[#111111]">
                {modalProduct.mode === 'create' ? 'Add New Wholesale SKU' : `Edit SKU ${modalProduct.form.sku}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalProduct(null)}
                aria-label="Close product modal"
                className="p-1.5 text-[#5C5B57] hover:text-[#111111]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="mt-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">SKU *</label>
                  <input
                    required
                    value={modalProduct.form.sku}
                    onChange={(e) =>
                      setModalProduct({ ...modalProduct, form: { ...modalProduct.form, sku: e.target.value } })
                    }
                    className="w-full font-mono border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#111111] mb-1">Product Title *</label>
                  <input
                    required
                    value={modalProduct.form.title}
                    onChange={(e) =>
                      setModalProduct({ ...modalProduct, form: { ...modalProduct.form, title: e.target.value } })
                    }
                    className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">Category</label>
                  <select
                    value={modalProduct.form.category}
                    onChange={(e) =>
                      setModalProduct({ ...modalProduct, form: { ...modalProduct.form, category: e.target.value } })
                    }
                    className="w-full border border-[#E6E4DF] focus:border-[#111111] bg-white px-3 py-2 outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">Collection</label>
                  <select
                    value={modalProduct.form.brand}
                    onChange={(e) =>
                      setModalProduct({ ...modalProduct, form: { ...modalProduct.form, brand: e.target.value } })
                    }
                    className="w-full border border-[#E6E4DF] focus:border-[#111111] bg-white px-3 py-2 outline-none"
                  >
                    {brands.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">Material</label>
                  <select
                    value={modalProduct.form.material}
                    onChange={(e) =>
                      setModalProduct({ ...modalProduct, form: { ...modalProduct.form, material: e.target.value } })
                    }
                    className="w-full border border-[#E6E4DF] focus:border-[#111111] bg-white px-3 py-2 outline-none"
                  >
                    {MATERIALS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">Wholesale Price (USD) *</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={modalProduct.form.price}
                    onChange={(e) =>
                      setModalProduct({ ...modalProduct, form: { ...modalProduct.form, price: e.target.value } })
                    }
                    className="w-full font-mono tabular-nums border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">Compare-At Price (Optional)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={modalProduct.form.originalPrice}
                    onChange={(e) =>
                      setModalProduct({
                        ...modalProduct,
                        form: { ...modalProduct.form, originalPrice: e.target.value },
                      })
                    }
                    className="w-full font-mono tabular-nums border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">Stock Count *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={modalProduct.form.stockCount}
                    onChange={(e) =>
                      setModalProduct({ ...modalProduct, form: { ...modalProduct.form, stockCount: e.target.value } })
                    }
                    className="w-full font-mono tabular-nums border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">Length (cm)</label>
                  <input
                    value={modalProduct.form.lengthCm}
                    onChange={(e) =>
                      setModalProduct({ ...modalProduct, form: { ...modalProduct.form, lengthCm: e.target.value } })
                    }
                    className="w-full font-mono border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">Width (cm)</label>
                  <input
                    value={modalProduct.form.widthCm}
                    onChange={(e) =>
                      setModalProduct({ ...modalProduct, form: { ...modalProduct.form, widthCm: e.target.value } })
                    }
                    className="w-full font-mono border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">Mass (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={modalProduct.form.massGrams}
                    onChange={(e) =>
                      setModalProduct({ ...modalProduct, form: { ...modalProduct.form, massGrams: e.target.value } })
                    }
                    className="w-full font-mono border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">Inserts</label>
                  <select
                    value={modalProduct.form.inserts}
                    onChange={(e) =>
                      setModalProduct({ ...modalProduct, form: { ...modalProduct.form, inserts: e.target.value } })
                    }
                    className="w-full border border-[#E6E4DF] focus:border-[#111111] bg-white px-3 py-2 outline-none"
                  >
                    {INSERTS.map((ins) => (
                      <option key={ins} value={ins}>
                        {ins}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#111111] mb-1">Description</label>
                <textarea
                  rows={3}
                  value={modalProduct.form.description}
                  onChange={(e) =>
                    setModalProduct({ ...modalProduct, form: { ...modalProduct.form, description: e.target.value } })
                  }
                  className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 outline-none resize-y"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block font-semibold text-[#111111] mb-1">Image URL (Optional)</label>
                  <input
                    value={modalProduct.form.image}
                    onChange={(e) =>
                      setModalProduct({ ...modalProduct, form: { ...modalProduct.form, image: e.target.value } })
                    }
                    placeholder="Leave blank to use category studio photo"
                    className="w-full border border-[#E6E4DF] focus:border-[#111111] px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <span className="block font-semibold text-[#111111] mb-1.5">Merchandising Tags</span>
                  <div className="flex flex-wrap gap-3">
                    {badgeOptions.map((badge) => (
                      <label key={badge} className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={modalProduct.form.badges.includes(badge)}
                          onChange={() => toggleBadge(badge)}
                          className="accent-[#111111]"
                        />
                        <span>{badge}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E6E4DF] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalProduct(null)}
                  className="border border-[#E6E4DF] hover:border-[#111111] px-4 py-2.5 font-semibold text-[#111111]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalSaving}
                  className="bg-[#111111] hover:bg-[#B89348] text-white px-6 py-2.5 font-semibold tracking-wide transition-colors disabled:opacity-50"
                >
                  {modalSaving ? 'Saving...' : modalProduct.mode === 'create' ? 'Create Product' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProductsPanel;
