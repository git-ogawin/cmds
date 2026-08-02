import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';
import { hasAnyRole, getHomeRoute } from './roles';

export function ProtectedRoute({ roles = [] }) {
  const { user, token, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div>Chargement…</div>;
  }

  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles.length > 0 && !hasAnyRole(user.roles, roles)) {
    return <Navigate to={getHomeRoute(user.roles)} replace />;
  }

  return <Outlet />;
}
