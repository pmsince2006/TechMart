import React from 'react';
import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

/**
 * TechMart — Protected Route Boundary Component
 * 
 * Demonstrates:
 * - Declarative route protection via React Router v6
 * - Graceful loading state handling (prevents premature redirect during /api/auth/me check)
 * - Role-Based Access Control (RBAC) verification for 'admin' routes
 * - Redirection state preservation (passes { from: location } to Login)
 */
export default function ProtectedRoute({ requiredRole, children }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  // 1. Wait for initial authentication check to complete before making routing decisions
  if (isLoading) {
    return (
      <div style={{
        minHeight: '60vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '1rem'
      }}>
        <div style={{
          width: '36px',
          height: '36px',
          border: '3px solid #E8E8E6',
          borderTopColor: '#0F0F0F',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite'
        }} />
        <p style={{ color: '#6E6E6E', fontSize: '0.9rem' }}>Verifying session security...</p>
      </div>
    );
  }

  // 2. Unauthenticated: Redirect to login with intended destination saved
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 3. Role check: Verify required role (e.g., 'admin')
  if (requiredRole && user.role !== requiredRole) {
    return (
      <div className="container" style={{ padding: '4rem 2rem', textAlign: 'center' }}>
        <div style={{
          maxWidth: '500px',
          margin: '0 auto',
          padding: '2.5rem',
          border: '1px solid #E8E8E6',
          borderRadius: '6px',
          backgroundColor: '#FFFFFF',
          boxShadow: '0 4px 16px rgba(0,0,0,0.04)'
        }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>⛔</div>
          <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.6rem', marginBottom: '0.5rem' }}>
            Access Restricted
          </h2>
          <p style={{ color: '#6E6E6E', fontSize: '0.9rem', lineHeight: 1.5, marginBottom: '1.5rem' }}>
            You are signed in as <strong>{user.name}</strong> (role: <code>{user.role}</code>).
            This view is strictly reserved for users with the <code>{requiredRole}</code> role.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <Navigate to="/" replace />
          </div>
        </div>
      </div>
    );
  }

  // 4. Authenticated & Authorized
  return children ? children : <Outlet />;
}
