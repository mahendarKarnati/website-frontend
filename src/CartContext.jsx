import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);

function readCart(storageKey) {
  const savedCart = window.localStorage.getItem(storageKey);
  if (!savedCart) return [];

  try {
    const parsedCart = JSON.parse(savedCart);
    return Array.isArray(parsedCart) ? parsedCart : [];
  } catch (error) {
    console.error('Unable to read the saved cart.', error);
    return [];
  }
}

export function CartProvider({ userId, children }) {
  const storageKey = `sneha-handlooms-cart:${userId || 'guest'}`;
  const [items, setItems] = useState(() => readCart(storageKey));

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(items));
  }, [items, storageKey]);

  const addItem = (item, quantity) => {
    const currentItem = items.find((cartItem) => (
      String(cartItem.productVariantId) === String(item.productVariantId)
    ));
    const requestedQuantity = Number(quantity);
    const nextQuantity = Number(currentItem?.quantity || 0) + requestedQuantity;
    const availableStock = Number(item.stock || 0);

    if (availableStock < 1) {
      return { success: false, message: 'This variant is out of stock.' };
    }
    if (!Number.isInteger(requestedQuantity) || requestedQuantity < 1 || nextQuantity > 99) {
      return { success: false, message: 'Choose a quantity between 1 and 99.' };
    }
    if (nextQuantity > availableStock) {
      return { success: false, message: `Only ${availableStock} item(s) are available.` };
    }

    setItems((currentItems) => {
      const currentIndex = currentItems.findIndex((cartItem) => (
        String(cartItem.productVariantId) === String(item.productVariantId)
      ));
      if (currentIndex < 0) {
        return [...currentItems, { ...item, quantity: Number(quantity) }];
      }

      return currentItems.map((cartItem, index) => (
        index === currentIndex
          ? { ...cartItem, ...item, quantity: nextQuantity }
          : cartItem
      ));
    });
    return { success: true };
  };

  const updateQuantity = (productVariantId, quantity) => {
    const cartItem = items.find((item) => (
      String(item.productVariantId) === String(productVariantId)
    ));
    const nextQuantity = Number(quantity);
    if (!cartItem || !Number.isInteger(nextQuantity) || nextQuantity < 1
      || nextQuantity > 99 || nextQuantity > Number(cartItem.stock || 0)) {
      return false;
    }

    setItems((currentItems) => currentItems.map((item) => (
      String(item.productVariantId) === String(productVariantId)
        ? { ...item, quantity: nextQuantity }
        : item
    )));
    return true;
  };

  const removeItem = (productVariantId) => {
    setItems((currentItems) => currentItems.filter((item) => (
      String(item.productVariantId) !== String(productVariantId)
    )));
  };

  const clearCart = () => setItems([]);
  const itemCount = useMemo(
    () => items.reduce((total, item) => total + Number(item.quantity || 0), 0),
    [items]
  );
  const value = useMemo(() => ({
    items,
    itemCount,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  }), [items, itemCount]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) {
    throw new Error('useCart must be used within a CartProvider.');
  }
  return cart;
}
