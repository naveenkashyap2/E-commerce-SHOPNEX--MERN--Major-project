import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import AppRoutes from './routes/AppRoutes';
import { clearSession, loadMe } from './features/auth/authSlice';
import { loadPublicSettings } from './features/products/settingsSlice';
import useCartSync from './hooks/useCartSync';

export default function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(loadMe());
    dispatch(loadPublicSettings());
  }, [dispatch]);

  // the API answered 401 for an authenticated call: the session is gone
  useEffect(() => {
    const onExpired = () => dispatch(clearSession());
    window.addEventListener('auth:unauthorized', onExpired);
    return () => window.removeEventListener('auth:unauthorized', onExpired);
  }, [dispatch]);

  useCartSync();

  return (
    <>
      <AppRoutes />
      <Toaster position="top-right" toastOptions={{ duration: 3500, style: { fontSize: '14px' } }} />
    </>
  );
}
