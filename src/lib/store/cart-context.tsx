
'use client';

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { CartItem, Product } from '../types';

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, quantity: number, options?: Partial<CartItem>) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  subtotal: number;
  gstTotal: number;
  total: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  openCart: () => void;
  closeCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const buildCartItemKey = (item: {
  id: string;
  variantId?: string;
  selectedDesign?: string;
  selectedColor?: string;
  selectedCapacity?: string;
  selectedSize?: string;
  personalizationOption?: string;
  personalizationName?: string;
}) =>
  [
    item.id,
    item.variantId || item.selectedDesign || '',
    item.selectedColor || '',
    item.selectedCapacity || item.selectedSize || '',
    item.personalizationOption || '',
    item.personalizationName || ''
  ].join('-');

const normalizeCartItems = (items: any[]): CartItem[] => {
  const seenKeys = new Set<string>();
  return (Array.isArray(items) ? items : []).map((raw, idx) => {
    const baseKey = raw?.cartItemId || buildCartItemKey(raw || { id: `item-${idx}` }) || `${raw?.id || 'item'}-${idx}`;
    let uniqueKey = baseKey;
    let suffix = 1;
    while (seenKeys.has(uniqueKey)) {
      uniqueKey = `${baseKey}__${suffix++}`;
    }
    seenKeys.add(uniqueKey);
    return {
      ...raw,
      cartItemId: uniqueKey,
      quantity: Math.max(1, Number(raw?.quantity) || 1),
      price: Number(raw?.price) || 0,
    };
  });
};

const isExactItemMatch = (item: CartItem, idx: number, identifier: string) => {
  if (!identifier) return false;
  if (item.cartItemId && item.cartItemId === identifier) return true;
  if (buildCartItemKey(item) === identifier) return true;
  if (`${item.id}-${idx}` === identifier) return true;
  return false;
};

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const hasLoadedRef = useRef(false);

  const openCart = () => setIsCartOpen(true);
  const closeCart = () => setIsCartOpen(false);

  // Load & normalize cart from localStorage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem('giftart_cart');
    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart);
        setCart(normalizeCartItems(parsed));
      } catch (e) {
        console.error('Failed to parse cart', e);
      }
    }
    hasLoadedRef.current = true;
  }, []);

  // Save cart to localStorage on change (after initial hydration)
  useEffect(() => {
    if (!hasLoadedRef.current) return;
    localStorage.setItem('giftart_cart', JSON.stringify(cart));
  }, [cart]);

  const addToCart = (product: Product, quantity: number, options?: Partial<CartItem>) => {
    const qtyToAdd = Math.max(1, Number(quantity) || 1);
    setCart(prev => {
      const itemKey = options?.cartItemId || buildCartItemKey({
        id: product.id,
        variantId: options?.variantId,
        selectedDesign: options?.selectedDesign,
        selectedColor: options?.selectedColor,
        selectedCapacity: options?.selectedCapacity,
        selectedSize: options?.selectedSize,
        personalizationOption: options?.personalizationOption,
        personalizationName: options?.personalizationName
      });
      const existingItemIndex = prev.findIndex(item =>
        (item.cartItemId || buildCartItemKey(item)) === itemKey
      );

      if (existingItemIndex > -1) {
        const newCart = [...prev];
        newCart[existingItemIndex] = {
          ...newCart[existingItemIndex],
          cartItemId: newCart[existingItemIndex].cartItemId || itemKey,
          quantity: (Number(newCart[existingItemIndex].quantity) || 1) + qtyToAdd
        };
        return newCart;
      }

      const effectivePrice = Number(options?.variantPrice ?? product.price) || 0;
      const effectiveImage = options?.variantImage || product.image;
      const effectiveGstType = options?.gstType || product.gstType || 'percentage';
      const effectiveGstRate = options?.gstRate !== undefined ? Number(options.gstRate) : (product.gstRate !== undefined ? Number(product.gstRate) : 0);

      return [...prev, {
        ...product,
        ...options,
        price: effectivePrice,
        image: effectiveImage,
        cartItemId: itemKey,
        quantity: qtyToAdd,
        gstType: effectiveGstType,
        gstRate: effectiveGstRate
      }];
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (identifier: string) => {
    setCart(prev => {
      const hasExact = prev.some((item, idx) => isExactItemMatch(item, idx, identifier));
      return prev.filter((item, idx) =>
        hasExact ? !isExactItemMatch(item, idx, identifier) : item.id !== identifier
      );
    });
  };

  const updateQuantity = (identifier: string, quantity: number) => {
    const nextQty = Math.floor(Number(quantity));
    if (!Number.isFinite(nextQty) || nextQty < 1) {
      removeFromCart(identifier);
      return;
    }
    setCart(prev => {
      const hasExact = prev.some((item, idx) => isExactItemMatch(item, idx, identifier));
      return prev.map((item, idx) => {
        const matches = hasExact ? isExactItemMatch(item, idx, identifier) : item.id === identifier;
        return matches ? { ...item, quantity: nextQty } : item;
      });
    });
  };

  const clearCart = () => setCart([]);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  const calculateItemGst = (item: CartItem) => {
    const rate = Number(item.gstRate) || 0;
    if (rate <= 0) return 0;
    if (item.gstType === 'flat') {
      return Math.round(rate * item.quantity);
    }
    return Math.round(((item.price * item.quantity) * rate) / 100);
  };

  const gstTotal = cart.reduce((acc, item) => acc + calculateItemGst(item), 0);
  const total = subtotal + gstTotal;

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, cartCount, subtotal, gstTotal, total, isCartOpen, setIsCartOpen, openCart, closeCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
