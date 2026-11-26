import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/Badge';
import ImageUpload from '../../components/forms/ImageUpload';
import { Avatar } from '../../components/common/ProductImage';
import { TextField } from '../../components/forms/Fields';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { authService } from '../../services/authService';
import { getErrorMessage, getFieldErrors } from '../../services/api';
import { changePasswordSchema, profileSchema } from '../../utils/schemas';
import { selectUser, updateUser } from '../../features/auth/authSlice';

/** Own profile for every role. layout="store" wraps it for the customer storefront. */
export default function Profile({ layout = 'dashboard' }) {
  useDocumentTitle('My profile');
  const user = useSelector(selectUser);
  const body = (
    <div className="space-y-5">
      <ProfileForm user={user} />
      <PasswordForm />
    </div>
  );
  if (layout === 'store') {
    return <div className="mx-auto max-w-2xl px-4 py-8"><h1 className="mb-5 text-2xl font-bold text-slate-900">My profile</h1>{body}</div>;
  }
  return <><PageHeader title="My profile" subtitle="Update your details and password" /><div className="max-w-2xl">{body}</div></>;
}

function ProfileForm({ user }) {
  const dispatch = useDispatch();
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState([]);
  const { register, handleSubmit, setError, formState: { errors, isDirty } } = useForm({
    resolver: yupResolver(profileSchema),
    defaultValues: { name: user.name, email: user.email, mobile: user.mobile },
  });

  const submit = async (v) => {
    setBusy(true);
    try {
      const res = await authService.updateProfile(v, files[0]);
      dispatch(updateUser(res.user));
      setFiles([]);
      toast.success('Profile updated');
    } catch (err) {
      Object.entries(getFieldErrors(err)).forEach(([f, message]) => setError(f, { message }));
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="card space-y-4 p-5">
      <div className="flex items-center gap-4">
        <Avatar name={user.name} src={user.profileImage} className="h-14 w-14" />
        <div><p className="font-semibold text-slate-900">{user.name}</p><p className="text-xs text-slate-500">@{user.username} <StatusBadge status={user.role} /></p></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Full name" required error={errors.name} {...register('name')} />
        <TextField label="Mobile number" required inputMode="numeric" error={errors.mobile} {...register('mobile')} />
        <TextField className="sm:col-span-2" label="Email" type="email" required error={errors.email} {...register('email')} />
      </div>
      <ImageUpload label="Profile photo" files={files} onFiles={setFiles} existing={[]} />
      <div className="flex justify-end"><Button type="submit" loading={busy} disabled={!isDirty && files.length === 0}>Save changes</Button></div>
    </form>
  );
}

function PasswordForm() {
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm({ resolver: yupResolver(changePasswordSchema), defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' } });
  const submit = async (v) => {
    setBusy(true);
    try {
      await authService.changePassword(v);
      toast.success('Password changed');
      reset();
    } catch (err) {
      Object.entries(getFieldErrors(err)).forEach(([f, message]) => setError(f, { message }));
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="card space-y-4 p-5">
      <h2 className="text-sm font-semibold text-slate-900">Change password</h2>
      <TextField label="Current password" type="password" autoComplete="current-password" required error={errors.currentPassword} {...register('currentPassword')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="New password" type="password" autoComplete="new-password" required hint="8+ characters, upper and lower case, a number" error={errors.newPassword} {...register('newPassword')} />
        <TextField label="Confirm new password" type="password" autoComplete="new-password" required error={errors.confirmPassword} {...register('confirmPassword')} />
      </div>
      <div className="flex justify-end"><Button type="submit" loading={busy}>Change password</Button></div>
    </form>
  );
}
