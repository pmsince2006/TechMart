import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { ApiError } from '../services/api.js';

/**
 * TechMart — Authentication Context
 * 
 * Demonstrates:
 * - React Context API for global authentication state management
 * - useState and useEffect hooks for lifecycle and async state tracking
 * - HttpOnly cookie-based session persistence (Zero localStorage JWT storage)
 * - Error and loading state lifecycle
 * - Safe unmount handling for React 18 StrictMode
 */

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  /**
   * Verify existing session with Express backend via GET /api/auth/me
   * Relies entirely on HttpOnly cookie passed by api.js
   */
  const checkAuth = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await api.get('/api/auth/me');
      if (data && data.user) {
        setUser(data.user);
        setError(null);
        return { success: true, user: data.user };
      }
      setUser(null);
      return { success: false, user: null };
    } catch (err) {
      // 401 is normal for anonymous visitors; not an unhandled application error
      setUser(null);
      if (err.status !== 401) {
        // Only set error for unexpected transport/server issues
        setError(err.message || 'Session verification failed');
      }
      return { success: false, error: err.message };
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Check auth status on initial mount
  useEffect(() => {
    let isMounted = true;

    async function verifyInitialAuth() {
      try {
        const data = await api.get('/api/auth/me');
        if (isMounted) {
          if (data && data.user) {
            setUser(data.user);
          } else {
            setUser(null);
          }
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          setUser(null);
          if (err.status !== 401) {
            setError(err.message || 'Initial session check failed');
          }
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    verifyInitialAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  /**
   * Authenticate user with credentials
   * Calls POST /api/auth/login
   * @param {{ email: string, password: string }} credentials
   */
  const login = useCallback(async ({ email, password }) => {
    setIsLoading(true);
    setError(null);

    try {
      if (!email || !password) {
        throw new ApiError('Email and password are required.', 400);
      }

      const data = await api.post('/api/auth/login', { email, password });
      if (data && data.user) {
        setUser(data.user);
        setError(null);
        return { success: true, user: data.user, message: data.message };
      }

      throw new ApiError('Unexpected response from login service', 500);
    } catch (err) {
      const errorMsg = err.message || 'Login failed. Please check your credentials.';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Register new customer account
   * Calls POST /api/auth/register
   * @param {{ name: string, email: string, password: string }} userData
   */
  const register = useCallback(async (userData) => {
    setIsLoading(true);
    setError(null);

    try {
      const { name, email, password } = userData || {};
      if (!name || !email || !password) {
        throw new ApiError('Name, email, and password are required.', 400);
      }

      const data = await api.post('/api/auth/register', { name, email, password });
      if (data && data.user) {
        setUser(data.user);
        setError(null);
        return { success: true, user: data.user, message: data.message };
      }

      throw new ApiError('Unexpected response from registration service', 500);
    } catch (err) {
      const errorMsg = err.message || 'Registration failed.';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Sign out user and revoke session cookies
   * Calls POST /api/auth/logout
   */
  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await api.post('/api/auth/logout');
    } catch (err) {
      // Even if network fails, always clear local user state for privacy
      console.warn('Logout endpoint warning:', err.message);
    } finally {
      setUser(null);
      setError(null);
      setIsLoading(false);
    }
    return { success: true };
  }, []);

  /**
   * Clear active error message
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Context value exposed to consumers
  const value = {
    user,
    isAuthenticated: Boolean(user),
    isLoading,
    error,
    checkAuth,
    login,
    register,
    logout,
    clearError
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * useAuth hook (also exported from client/src/hooks/useAuth.js)
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an <AuthProvider>');
  }
  return context;
}

export default AuthContext;
