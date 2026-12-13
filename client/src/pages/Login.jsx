import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

/**
 * TechMart — Customer & Admin Login Page
 * 
 * Demonstrates:
 * - Controlled form components (useState for email, password, errors)
 * - Client-side validation (email regex, password presence)
 * - useAuth context integration (calling login)
 * - Loading and error states
 * - Navigation after login with redirect recovery (location.state.from)
 * - Safe HttpOnly cookie authentication (Zero JWT token storage)
 */
export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, isLoading, login, error: authError, clearError } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Destination route after login (defaults to home '/')
  const from = location.state?.from?.pathname || '/';

  // Redirect if already logged in
  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, user, navigate, from]);

  // Clear context errors when mounting or switching fields
  useEffect(() => {
    clearError();
    setServerError(null);
  }, [clearError]);

  const validate = () => {
    const newErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email.trim()) {
      newErrors.email = 'Email address is required.';
    } else if (!emailRegex.test(email.trim())) {
      newErrors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      newErrors.password = 'Password is required.';
    } else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError(null);

    if (!validate()) return;
    if (isSubmitting || isLoading) return;

    setIsSubmitting(true);
    try {
      const result = await login({ email: email.trim(), password });
      if (result.success) {
        navigate(from, { replace: true });
      } else {
        setServerError(result.error || 'Authentication failed. Please check your credentials.');
      }
    } catch (err) {
      setServerError(err.message || 'An unexpected error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-viewport">
      <div className="auth-container">
        <div className="auth-card">
          {/* Brand Header */}
          <div className="auth-brand">
            <Link to="/" className="auth-logo">TECHMART</Link>
            <h1 className="auth-heading">Welcome Back</h1>
            <p className="auth-subheading">Enter your email and password to access your account</p>
          </div>

          {/* Server Error Alert */}
          {(serverError || authError) && (
            <div className="auth-alert error" role="alert">
              <span className="auth-alert-icon">⚠️</span>
              <div className="auth-alert-content">
                <p>{serverError || authError}</p>
              </div>
            </div>
          )}

          {/* Login Form */}
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="loginEmail">
                Email Address <span className="form-label-required">*</span>
              </label>
              <div className="input-container">
                <input
                  type="email"
                  id="loginEmail"
                  name="email"
                  className={`form-input ${errors.email ? 'is-invalid' : ''}`}
                  placeholder="name@example.com"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: null }));
                  }}
                  disabled={isSubmitting || isLoading}
                  required
                />
              </div>
              {errors.email && <div className="form-field-error">{errors.email}</div>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="loginPassword">
                Password <span className="form-label-required">*</span>
              </label>
              <div className="input-container">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="loginPassword"
                  name="password"
                  className={`form-input has-trailing-icon ${errors.password ? 'is-invalid' : ''}`}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: null }));
                  }}
                  disabled={isSubmitting || isLoading}
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  tabIndex="-1"
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
              {errors.password && <div className="form-field-error">{errors.password}</div>}
            </div>

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={isSubmitting || isLoading}
            >
              {isSubmitting || isLoading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          {/* Switch to Register */}
          <div className="auth-footer-text">
            Don't have an account? <Link to="/register">Create an account</Link>
          </div>
          <div style={{ marginTop: '0.85rem', textAlign: 'center' }}>
            <Link to="/" style={{ fontSize: '0.82rem', color: '#666', textDecoration: 'none' }}>
              ← Return to Store
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
