import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getHomePath } from '../../config/access.config';

export default function GuestRoute() {
  const { isAuthenticated, role } = useAuth();
  return isAuthenticated ? <Navigate to={getHomePath(role)} replace /> : <Outlet />;
}
