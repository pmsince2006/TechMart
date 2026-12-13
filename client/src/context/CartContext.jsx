import React, { createContext, useContext, useReducer, useState, useEffect, useMemo, useCallback } from 'react';

/**
 * TechMart — Shopping Cart State Management
 * 
 * Demonstrates:
 * - useReducer for complex, multi-action state transitions
 * - React Context API for cross-component state distribution
 * - Pure reducer architecture with strict immutability
 * - Derived values (totalItems, totalPrice) without duplicate state
 * - Robust input validation (prevents out-of-stock items, zero/negative quantities)
 * - Safe localStorage persistence with error handling and schema validation
 */

export const CART_STORAGE_KEY = 'techmart_cart_react';

// Action Type Constants
export const CART_ACTIONS = {
  ADD_TO_CART: 'ADD_TO_CART',
  REMOVE_FROM_CART: 'REMOVE_FROM_CART',
  UPDATE_QUANTITY: 'UPDATE_QUANTITY',
  CLEAR_CART: 'CLEAR_CART',
  INITIALIZE_CART: 'INITIALIZE_CART'
};

/**
 * Cart Reducer Function
 * Pure function: (state, action) => newState
 * 
 * State shape: { items: Array<CartItem> }
 * 
 * CartItem shape:
 * {
 *   id: string,          // Unique product ID (e.g., 'prod_elec_001')
 *   name: string,        // Product name
 *   price: number,       // Unit price (INR)
 *   image: string,       // Image URL
 *   category: string,    // Category
 *   inStock: boolean,    // Inventory status
 *   size: string|null,   // Optional variant size (for apparel)
 *   quantity: number     // Strictly positive integer
 * }
 */
export function cartReducer(state, action) {
  switch (action.type) {
    case CART_ACTIONS.ADD_TO_CART: {
      const payload = action.payload;
      if (!payload) return state;

      const product = payload.product || payload;
      if (!product || !product.id) {
        console.warn('CartContext: Rejected ADD_TO_CART because product ID is missing.');
        return state;
      }

      // Business Rule: Prevent adding out-of-stock products
      if (product.inStock === false) {
        console.warn(`CartContext: Cannot add out-of-stock product "${product.name || product.id}".`);
        return state;
      }

      // Quantity validation: must be a positive integer (default 1)
      const rawQty = payload.quantity !== undefined ? payload.quantity : 1;
      const parsedQty = parseInt(rawQty, 10);
      const qty = !isNaN(parsedQty) && parsedQty > 0 ? parsedQty : 1;

      const size = payload.size || product.selectedSize || product.size || null;

      // Check if product with identical size variant is already in cart
      const existingIndex = state.items.findIndex(
        (item) => item.id === product.id && (item.size || null) === (size || null)
      );

      if (existingIndex > -1) {
        const updatedItems = state.items.map((item, index) => {
          if (index === existingIndex) {
            return {
              ...item,
              quantity: item.quantity + qty
            };
          }
          return item;
        });
        return { ...state, items: updatedItems };
      }

      // Brand new cart item
      const newItem = {
        id: product.id,
        name: product.name || 'TechMart Product',
        price: typeof product.price === 'number' ? product.price : (Number(product.price) || 0),
        image: product.image || '',
        category: product.category || 'General',
        inStock: product.inStock !== false,
        size: size,
        quantity: qty
      };

      return {
        ...state,
        items: [...state.items, newItem]
      };
    }

    case CART_ACTIONS.REMOVE_FROM_CART: {
      const payload = action.payload;
      if (!payload) return state;

      const targetId = typeof payload === 'object' ? payload.id : payload;
      const targetSize = typeof payload === 'object' ? (payload.size || null) : null;

      if (!targetId) return state;

      const filteredItems = state.items.filter((item) => {
        if (item.id !== targetId) return true;
        // If size is specified, only remove that specific size variant
        if (targetSize !== null && (item.size || null) !== targetSize) return true;
        return false;
      });

      return {
        ...state,
        items: filteredItems
      };
    }

    case CART_ACTIONS.UPDATE_QUANTITY: {
      const payload = action.payload;
      if (!payload || !payload.id) return state;

      const rawQty = parseInt(payload.quantity, 10);
      if (isNaN(rawQty)) {
        console.warn('CartContext: Rejected UPDATE_QUANTITY with non-numeric value.');
        return state;
      }

      const targetId = payload.id;
      const targetSize = payload.size || null;

      // Business Rule: Quantities <= 0 trigger removal
      if (rawQty <= 0) {
        const filteredItems = state.items.filter((item) => {
          if (item.id !== targetId) return true;
          if (targetSize !== null && (item.size || null) !== targetSize) return true;
          return false;
        });
        return { ...state, items: filteredItems };
      }

      // Update quantity
      const updatedItems = state.items.map((item) => {
        const isMatch = item.id === targetId && (targetSize === null || (item.size || null) === targetSize);
        if (isMatch) {
          return {
            ...item,
            quantity: rawQty
          };
        }
        return item;
      });

      return {
        ...state,
        items: updatedItems
      };
    }

    case CART_ACTIONS.CLEAR_CART: {
      return {
        ...state,
        items: []
      };
    }

    case CART_ACTIONS.INITIALIZE_CART: {
      if (action.payload && Array.isArray(action.payload.items)) {
        return { items: action.payload.items };
      }
      return state;
    }

    default:
      return state;
  }
}

/**
 * Safely load initial cart state from localStorage
 */
function loadInitialCart() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { items: [] };
  }
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return { items: [] };

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { items: [] };

    // Validate and sanitize each item to prevent corrupted state
    const validItems = parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.price === 'number' &&
        !isNaN(item.price) &&
        item.price >= 0 &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0
    );

    return { items: validItems };
  } catch (err) {
    console.warn('CartContext: Could not load persisted cart from localStorage:', err.message);
    return { items: [] };
  }
}

export const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, null, loadInitialCart);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);
  const toggleCart = useCallback(() => setIsCartOpen((prev) => !prev), []);

  // Sync cart changes to localStorage safely
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.items));
    } catch (err) {
      console.warn('CartContext: Could not save cart to localStorage:', err.message);
    }
  }, [state.items]);

  // Derived Values (avoid duplicated state in reducer)
  const totalItems = useMemo(() => {
    return state.items.reduce((acc, item) => acc + item.quantity, 0);
  }, [state.items]);

  const totalPrice = useMemo(() => {
    return state.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  }, [state.items]);

  // Action Dispatcher Helpers
  const addToCart = useCallback((product, quantity = 1, size = null) => {
    dispatch({
      type: CART_ACTIONS.ADD_TO_CART,
      payload: { product, quantity, size }
    });
  }, []);

  const removeFromCart = useCallback((id, size = null) => {
    dispatch({
      type: CART_ACTIONS.REMOVE_FROM_CART,
      payload: { id, size }
    });
  }, []);

  const updateQuantity = useCallback((id, quantity, size = null) => {
    dispatch({
      type: CART_ACTIONS.UPDATE_QUANTITY,
      payload: { id, quantity, size }
    });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: CART_ACTIONS.CLEAR_CART });
  }, []);

  // Context value exposed to consumers
  const value = useMemo(() => ({
    items: state.items,
    totalItems,
    totalPrice,
    isEmpty: state.items.length === 0,
    isCartOpen,
    openCart,
    closeCart,
    toggleCart,
    dispatch,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart
  }), [
    state.items,
    totalItems,
    totalPrice,
    isCartOpen,
    openCart,
    closeCart,
    toggleCart,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart
  ]);

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

/**
 * useCart hook (also exported from client/src/hooks/useCart.js)
 */
export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a <CartProvider>');
  }
  return context;
}

export default CartContext;
