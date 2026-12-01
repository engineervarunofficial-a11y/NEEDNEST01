import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LoadingState } from './UIState';

export default function ProtectedRoute({ children, roles = null }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16">
        <LoadingState label="Verifying your session..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="card-surface p-8">
          <ShieldAlert className="mx-auto h-10 w-10 text-orange" />
          <h1 className="mt-4 text-2xl font-medium text-darkgreen">Access Restricted</h1>
          <p className="mt-2 text-sm text-ink/70">
            Your account role ({user.role}) does not have permission to view this page.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/dashboard" className="btn-primary">
              Go to Dashboard
            </Link>
            <Link to="/" className="btn-secondary">
              Back Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
