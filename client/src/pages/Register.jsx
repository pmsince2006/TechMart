import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

/**
 * TechMart — Customer Registration Page
 * 
 * Demonstrates:
 * - Controlled form components (useState for name, email, password, confirmPassword)
 * - Comprehensive client-side validation
 * - useAuth context integration (calling register)
 * - Disabling submit during active requests to prevent race conditions
 * - Safe HttpOnly cookie session initialization
 */
export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, isLoading, register, error: authError, clearError } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const from = location.state?.from?.pathname || '/';

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, user, navigate, from]);

  useEffect(() => {
    clearError();
    setServerError(null);
  }, [clearError]);

  const validate = () => {
    const newErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!name.trim()) {
      newErrors.name = 'Full name is required.';
    } else if (name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters.';
    }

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

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Confirm your password.';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match.';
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
      const result = await register({
        name: name.trim(),
        email: email.trim(),
        password
      });

      if (result.success) {
        navigate(from, { replace: true });
      } else {
        setServerError(result.error || 'Registration failed.');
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
            <h1 className="auth-heading">Create Account</h1>
            <p className="auth-subheading">Join TechMart for bespoke orders and exclusive releases</p>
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

          {/* Register Form */}
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="regName">
                Full Name <span className="form-label-required">*</span>
              </label>
              <div className="input-container">
                <input
                  type="text"
                  id="regName"
                  name="name"
                  className={`form-input ${errors.name ? 'is-invalid' : ''}`}
                  placeholder="Priya Sharma"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((prev) => ({ ...prev, name: null }));
                  }}
                  disabled={isSubmitting || isLoading}
                  required
                />
              </div>
              {errors.name && <div className="form-field-error">{errors.name}</div>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="regEmail">
                Email Address <span className="form-label-required">*</span>
              </label>
              <div className="input-container">
                <input
                  type="email"
                  id="regEmail"
                  name="email"
                  className={`form-input ${errors.email ? 'is-invalid' : ''}`}
                  placeholder="priya@example.com"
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
              <label className="form-label" htmlFor="regPassword">
                Password <span className="form-label-required">*</span>
              </label>
              <div className="input-container">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="regPassword"
                  name="password"
                  className={`form-input has-trailing-icon ${errors.password ? 'is-invalid' : ''}`}
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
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

            <div className="form-group">
              <label className="form-label" htmlFor="regConfirmPassword">
                Confirm Password <span className="form-label-required">*</span>
              </label>
              <div className="input-container">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="regConfirmPassword"
                  name="confirmPassword"
                  className={`form-input ${errors.confirmPassword ? 'is-invalid' : ''}`}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: null }));
                  }}
                  disabled={isSubmitting || isLoading}
                  required
                />
              </div>
              {errors.confirmPassword && <div className="form-field-error">{errors.confirmPassword}</div>}
            </div>

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={isSubmitting || isLoading}
            >
              {isSubmitting || isLoading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          {/* Switch to Login */}
          <div className="auth-footer-text">
            Already have an account? <Link to="/login">Sign In</Link>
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
