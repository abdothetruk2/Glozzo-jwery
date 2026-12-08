import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from 'react';
import { useAuth } from './AuthContext.jsx';
import { useSiteSettings } from './SiteSettingsContext.jsx';

export const MIN_WHOLESALE_ORDER = 150;

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const { settings } = useSiteSettings();
  const [items, setItems] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const minOrderUsd = Number(settings.minOrderUsd ?? 150);
  const economyShippingFee = Number(settings.economyShippingFee ?? 9);
  const freeEconomyThreshold = Number(settings.freeEconomyThreshold ?? 300);
  const expressShippingFee = Number(settings.expressShippingFee ?? 29);
  const freeExpressThreshold = Number(settings.freeExpressThreshold ?? 600);

  useEffect(() => {
    if (!isAuthenticated && settings.requireLoginForPrices) {
      setItems([]);
    }
  }, [isAuthenticated, settings.requireLoginForPrices]);

  const getItemQuantity = useCallback(
    (sku) => {
      const found = items.find((i) => i.sku === sku);
      return found ? found.quantity : 0;
    },
    [items]
  );

  const updateQuantity = useCallback((product, newQty) => {
    if (!product || typeof product.price !== 'number') return;
    const maxStock = product.stockCount ?? 999;
    const clampedQty = Math.min(Math.max(0, Math.floor(newQty)), maxStock);

    setItems((prev) => {
      if (clampedQty === 0) {
        return prev.filter((item) => item.sku !== product.sku);
      }
      const existingIndex = prev.findIndex((item) => item.sku === product.sku);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: clampedQty,
          price: product.price,
          stockCount: maxStock,
        };
        return updated;
      }

      const image = Array.isArray(product.images) ? product.images[0] : product.image;
      return [
        ...prev,
        {
          sku: product.sku,
          title: product.title,
          price: product.price,
          image,
          category: product.category,
          material: product.material,
          stockCount: maxStock,
          quantity: clampedQty,
        },
      ];
    });
  }, []);

  const removeItem = useCallback((sku) => {
    setItems((prev) => prev.filter((item) => item.sku !== sku));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const metrics = useMemo(() => {
    const totalUnits = items.reduce((acc, item) => acc + item.quantity, 0);
    const totalSkus = items.length;
    const subtotal = Number(items.reduce((acc, item) => acc + item.price * item.quantity, 0).toFixed(2));

    const isMinOrderMet = subtotal >= minOrderUsd;
    const amountToMinOrder = Math.max(0, Number((minOrderUsd - subtotal).toFixed(2)));
    const minOrderProgress = minOrderUsd > 0 ? Math.min(100, (subtotal / minOrderUsd) * 100) : 100;

    const economyFee = subtotal >= freeEconomyThreshold ? 0 : economyShippingFee;
    const amountToFreeEconomy = Math.max(0, Number((freeEconomyThreshold - subtotal).toFixed(2)));
    const economyProgress =
      freeEconomyThreshold > 0 ? Math.min(100, (subtotal / freeEconomyThreshold) * 100) : 100;

    const expressFee = subtotal >= freeExpressThreshold ? 0 : expressShippingFee;
    const amountToFreeExpress = Math.max(0, Number((freeExpressThreshold - subtotal).toFixed(2)));
    const expressProgress =
      freeExpressThreshold > 0 ? Math.min(100, (subtotal / freeExpressThreshold) * 100) : 100;

    return {
      totalUnits,
      totalSkus,
      subtotal,
      minOrderUsd,
      economyShippingFee,
      freeEconomyThreshold,
      expressShippingFee,
      freeExpressThreshold,
      isMinOrderMet,
      amountToMinOrder,
      minOrderProgress,
      economyFee,
      amountToFreeEconomy,
      economyProgress,
      expressFee,
      amountToFreeExpress,
      expressProgress,
    };
  }, [
    items,
    minOrderUsd,
    economyShippingFee,
    freeEconomyThreshold,
    expressShippingFee,
    freeExpressThreshold,
  ]);

  return (
    <CartContext.Provider
      value={{
        items,
        isCartOpen,
        setIsCartOpen,
        getItemQuantity,
        updateQuantity,
        removeItem,
        clearCart,
        ...metrics,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
