import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './useAuth';

export function RequireEditor() {
  const { identity } = useAuth();
  return identity?.role === 'editor' ? <Outlet /> : <Navigate to="/forbidden" replace />;
}
