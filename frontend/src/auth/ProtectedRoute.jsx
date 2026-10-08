import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';
import { hasAnyRole, getHomeRoute, estAutorise } from './roles';

export function ProtectedRoute({ roles = [], rolesExclus = [] }) {
  const { user, token, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div>Chargement…</div>;
  if (!token || !user) return <Navigate to="/login" state={{ from: location }} replace />;

  if (roles.length > 0 && !estAutorise(user.roles, roles, rolesExclus)) {
    return <Navigate to={getHomeRoute(user.roles)} replace />;
  }

  return <Outlet />;
}