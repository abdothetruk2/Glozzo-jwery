import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from 'react';
import { useAuth } from './AuthContext';
import type { CartItem, Product } from '../types';

export const MIN_WHOLESALE_ORDER = 150;
export const FREE_ECONOMY_THRESHOLD = 300;
export const FREE_EXPRESS_THRESHOLD = 600;

interface CartContextValue {
  items: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  getItemQuantity: (sku: string) => number;
  updateQuantity: (product: Product | CartItem, newQty: number) => void;
  removeItem: (sku: string) => void;
  clearCart: () => void;
  totalUnits: number;
  totalSkus: number;
  subtotal: number;
  isMinOrderMet: boolean;
  amountToMinOrder: number;
  minOrderProgress: number;
  economyFee: number;
  amountToFreeEconomy: number;
  economyProgress: number;
  expressFee: number;
  amountToFreeExpress: number;
  expressProgress: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Clear wholesale bag on sign-out so gated pricing is never retained
  useEffect(() => {
    if (!isAuthenticated) {
      setItems([]);
    }
  }, [isAuthenticated]);

  const getItemQuantity = useCallback(
    (sku: string) => {
      const found = items.find((i) => i.sku === sku);
      return found ? found.quantity : 0;
    },
    [items]
  );

  const updateQuantity = useCallback((product: Product | CartItem, newQty: number) => {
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
          price: product.price!,
          stockCount: maxStock,
        };
        return updated;
      }

      const image = 'images' in product ? product.images[0] : product.image;
      return [
        ...prev,
        {
          sku: product.sku,
          title: product.title,
          price: product.price!,
          image,
          category: product.category,
          material: product.material,
          stockCount: maxStock,
          quantity: clampedQty,
        },
      ];
    });
  }, []);

  const removeItem = useCallback((sku: string) => {
    setItems((prev) => prev.filter((item) => item.sku !== sku));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const metrics = useMemo(() => {
    const totalUnits = items.reduce((acc, item) => acc + item.quantity, 0);
    const totalSkus = items.length;
    const subtotal = Number(items.reduce((acc, item) => acc + item.price * item.quantity, 0).toFixed(2));

    const isMinOrderMet = subtotal >= MIN_WHOLESALE_ORDER;
    const amountToMinOrder = Math.max(0, Number((MIN_WHOLESALE_ORDER - subtotal).toFixed(2)));
    const minOrderProgress = Math.min(100, (subtotal / MIN_WHOLESALE_ORDER) * 100);

    const economyFee = subtotal >= FREE_ECONOMY_THRESHOLD ? 0 : 9;
    const amountToFreeEconomy = Math.max(0, Number((FREE_ECONOMY_THRESHOLD - subtotal).toFixed(2)));
    const economyProgress = Math.min(100, (subtotal / FREE_ECONOMY_THRESHOLD) * 100);

    const expressFee = subtotal >= FREE_EXPRESS_THRESHOLD ? 0 : 29;
    const amountToFreeExpress = Math.max(0, Number((FREE_EXPRESS_THRESHOLD - subtotal).toFixed(2)));
    const expressProgress = Math.min(100, (subtotal / FREE_EXPRESS_THRESHOLD) * 100);

    return {
      totalUnits,
      totalSkus,
      subtotal,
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
  }, [items]);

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

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
