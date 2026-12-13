import { useContext } from 'react';
import { WishlistContext } from '../context/WishlistContext.jsx';

/**
 * Custom hook to consume the WishlistContext
 * @returns {object} Wishlist context values and operations
 */
export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a <WishlistProvider>');
  }
  return context;
}

export default useWishlist;
