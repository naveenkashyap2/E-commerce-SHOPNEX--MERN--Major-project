import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { FullPageSpinner } from '../components/ui/Spinner';
import { selectAuthReady, selectUser } from '../features/auth/authSlice';

/** Requires a logged-in user; otherwise sends them to /login and back afterwards. */
export default function ProtectedRoute() {
  const user = useSelector(selectUser);
  const ready = useSelector(selectAuthReady);
  const location = useLocation();
  if (!ready) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}
