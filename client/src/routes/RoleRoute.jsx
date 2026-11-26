import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectUser } from '../features/auth/authSlice';
import { homeForRole } from '../utils/constants';

/** Renders children only for the allowed roles; everyone else goes to their own home. */
export default function RoleRoute({ roles }) {
  const user = useSelector(selectUser);
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to={homeForRole(user.role)} replace />;
  return <Outlet />;
}
