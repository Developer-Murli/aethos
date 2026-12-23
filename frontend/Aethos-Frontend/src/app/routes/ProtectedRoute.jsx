import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../config/access.config';

export default function ProtectedRoute({ allowedRoles }) {
  const { isAuthenticated, authReady, isAllowed } = useAuth();
  const location = useLocation();

  if (!authReady) return <div className="screen-loader">Preparing your workspace…</div>;
  if (!isAuthenticated) return <Navigate to={ROUTES.login} replace state={{ from: location }} />;
  if (allowedRoles && !isAllowed(allowedRoles)) return <Navigate to={ROUTES.forbidden} replace />;
  return <Outlet />;
}
