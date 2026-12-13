import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext.jsx';

/**
 * Custom hook to access TechMart Authentication Context
 * 
 * Demonstrates:
 * - useContext wrapper pattern
 * - Fail-fast boundary assertion (clear error if used outside AuthProvider)
 * 
 * @returns {{
 *   user: object|null,
 *   isAuthenticated: boolean,
 *   isLoading: boolean,
 *   error: string|null,
 *   checkAuth: () => Promise<object>,
 *   login: (credentials: { email: string, password: string }) => Promise<object>,
 *   register: (userData: { name: string, email: string, password: string }) => Promise<object>,
 *   logout: () => Promise<object>,
 *   clearError: () => void
 * }}
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an <AuthProvider>');
  }
  return context;
}

export default useAuth;
