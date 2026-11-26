import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import { ShoppingBag } from 'lucide-react';
import { login } from '../../features/auth/authSlice';
import { loginSchema } from '../../utils/schemas';
import { TextField } from '../../components/forms/Fields';
import Button from '../../components/ui/Button';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { homeForRole } from '../../utils/constants';

export default function Login() {
  useDocumentTitle('Login');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: yupResolver(loginSchema), defaultValues: { identifier: '', password: '' } });

  const submit = async (values) => {
    setBusy(true);
    setServerError('');
    const res = await dispatch(login(values));
    setBusy(false);
    if (login.rejected.match(res)) {
      setServerError(res.payload || 'Login failed');
      return;
    }
    const role = res.payload.user.role;
    toast.success(`Welcome back, ${res.payload.user.name.split(' ')[0]}!`);
    const from = location.state?.from;
    // staff always land on their own dashboard; customers return to where they were
    navigate(role === 'CUSTOMER' && from ? from : homeForRole(role), { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-amber-50 px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2" aria-label="Back to store">
          <span className="rounded-xl bg-brand-700 p-2 text-white"><ShoppingBag className="h-6 w-6" /></span>
          <span className="font-display text-2xl text-slate-900">Retail ERP</span>
        </Link>
        <div className="card p-6 sm:p-8">
          <h1 className="text-xl font-semibold text-slate-900">Sign in</h1>
          <p className="mt-1 text-sm text-slate-500">Use your email or username to continue.</p>
          <form onSubmit={handleSubmit(submit)} className="mt-6 space-y-4" noValidate>
            {serverError && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div>}
            <TextField label="Email or username" autoComplete="username" autoFocus error={errors.identifier} {...register('identifier')} />
            <TextField label="Password" type="password" autoComplete="current-password" error={errors.password} {...register('password')} />
            <Button type="submit" className="w-full" loading={busy}>Sign in</Button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-500">
            New customer?{' '}
            <Link to="/signup" className="font-medium text-brand-700 hover:underline">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
