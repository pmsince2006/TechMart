import { useContext } from 'react';
import { CartContext } from '../context/CartContext.jsx';

/**
 * Custom hook to access TechMart Shopping Cart Context
 * 
 * Demonstrates:
 * - useContext consumer abstraction
 * - Fail-fast boundary assertion (clear error if used outside CartProvider)
 * 
 * @returns {{
 *   items: Array<object>,
 *   totalItems: number,
 *   totalPrice: number,
 *   isEmpty: boolean,
 *   dispatch: React.Dispatch<object>,
 *   addToCart: (product: object, quantity?: number, size?: string|null) => void,
 *   removeFromCart: (id: string, size?: string|null) => void,
 *   updateQuantity: (id: string, quantity: number, size?: string|null) => void,
 *   clearCart: () => void
 * }}
 */
export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a <CartProvider>');
  }
  return context;
}

export default useCart;
