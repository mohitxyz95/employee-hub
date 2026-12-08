import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { RoleName } from '../types';

export default function RoleRoute({ allowedRoles }: { allowedRoles: RoleName[] }) {
  const { hasRole } = useAuth();

  if (!hasRole(...allowedRoles)) return <Navigate to="/unauthorized" replace />;
  return <Outlet />;
}