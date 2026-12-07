import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthLoader from '../components/common/AuthLoader';

/**
 * ProtectedRoute: Guards authenticated application views.
 * Preserves attempted route location for seamless post-login redirect.
 */
export default function ProtectedRoute() {
  const { isAuthenticated, loading, sessionError, retryAuth, logout } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AuthLoader />;
  }

  if (!isAuthenticated && sessionError) {
    return (
      <div className="min-h-screen bg-bg text-text flex items-center justify-center p-4">
        <div className="max-w-sm w-full rounded-2xl border border-line bg-surface p-6 text-center space-y-4 shadow-elevated">
          <h2 className="text-base font-bold text-text">Reconnecting to Server</h2>
          <p className="text-xs text-text-secondary leading-relaxed">{sessionError}</p>
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={retryAuth}
              className="h-9 px-4 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Retry Connection
            </button>
            <button
              type="button"
              onClick={logout}
              className="h-9 px-3.5 rounded-xl bg-surface-2 hover:bg-surface-hover border border-line text-xs font-medium text-text-secondary transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
