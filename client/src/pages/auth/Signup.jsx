import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import { ShoppingBag } from 'lucide-react';
import { setSession } from '../../features/auth/authSlice';
import { signupSchema } from '../../utils/schemas';
import { authService } from '../../services/authService';
import { getErrorMessage, getFieldErrors } from '../../services/api';
import { TextField } from '../../components/forms/Fields';
import ImageUpload from '../../components/forms/ImageUpload';
import Button from '../../components/ui/Button';
import useDocumentTitle from '../../hooks/useDocumentTitle';

export default function Signup() {
  useDocumentTitle('Create account');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [image, setImage] = useState([]);
  const { register, handleSubmit, setError, formState: { errors } } = useForm({
    resolver: yupResolver(signupSchema),
    defaultValues: { name: '', username: '', email: '', mobile: '', password: '', confirmPassword: '' },
  });

  const submit = async (values) => {
    setBusy(true);
    try {
      const data = await authService.register(values, image[0]);
      dispatch(setSession(data));
      toast.success('Account created. Welcome!');
      navigate('/', { replace: true });
    } catch (err) {
      Object.entries(getFieldErrors(err)).forEach(([field, message]) => setError(field, { message }));
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-amber-50 px-4 py-10">
      <div className="w-full max-w-xl">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2" aria-label="Back to store">
          <span className="rounded-xl bg-brand-700 p-2 text-white"><ShoppingBag className="h-6 w-6" /></span>
          <span className="font-display text-2xl text-slate-900">Retail ERP</span>
        </Link>
        <div className="card p-6 sm:p-8">
          <h1 className="text-xl font-semibold text-slate-900">Create your account</h1>
          <p className="mt-1 text-sm text-slate-500">Shop online, track orders and manage your addresses.</p>
          <form onSubmit={handleSubmit(submit)} className="mt-6 grid gap-4 sm:grid-cols-2" noValidate>
            <TextField className="sm:col-span-2" label="Full name" required autoComplete="name" error={errors.name} {...register('name')} />
            <TextField label="Username" required autoComplete="username" error={errors.username} {...register('username')} />
            <TextField label="Mobile number" required inputMode="numeric" autoComplete="tel" error={errors.mobile} {...register('mobile')} />
            <TextField className="sm:col-span-2" label="Email" type="email" required autoComplete="email" error={errors.email} {...register('email')} />
            <TextField label="Password" type="password" required autoComplete="new-password" hint="8+ characters with upper, lower case and a number" error={errors.password} {...register('password')} />
            <TextField label="Confirm password" type="password" required autoComplete="new-password" error={errors.confirmPassword} {...register('confirmPassword')} />
            <div className="sm:col-span-2">
              <ImageUpload label="Profile image (optional)" files={image} onFiles={setImage} />
            </div>
            <Button type="submit" className="sm:col-span-2" loading={busy}>Create account</Button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-500">
            Already registered?{' '}
            <Link to="/login" className="font-medium text-brand-700 hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
