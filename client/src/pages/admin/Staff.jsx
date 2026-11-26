import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import { Pencil, Plus, Power } from 'lucide-react';
import { useSelector } from 'react-redux';
import PageHeader from '../../components/common/PageHeader';
import SearchInput, { FilterSelect } from '../../components/common/SearchInput';
import DataTable from '../../components/tables/DataTable';
import StatusBadge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { Avatar } from '../../components/common/ProductImage';
import { SelectField, TextField } from '../../components/forms/Fields';
import useAsync from '../../hooks/useAsync';
import useListQuery from '../../hooks/useListQuery';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { adminService } from '../../services/adminService';
import { getErrorMessage, getFieldErrors } from '../../services/api';
import { staffSchema } from '../../utils/schemas';
import { formatDate } from '../../utils/format';
import { selectUser } from '../../features/auth/authSlice';

export default function Staff() {
  useDocumentTitle('Staff');
  const me = useSelector(selectUser);
  const list = useListQuery(adminService.users);
  const counters = useAsync(() => adminService.counters({ limit: 100 }), []);
  const [editing, setEditing] = useState(null);

  const toggle = async (u) => {
    try {
      await adminService.setUserStatus(u._id, u.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
      toast.success(`Account ${u.status === 'ACTIVE' ? 'deactivated' : 'activated'}`);
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const columns = [
    { key: 'name', header: 'Name', render: (u) => (<div className="flex items-center gap-3"><Avatar name={u.name} src={u.profileImage} /><div><p className="font-medium text-slate-900">{u.name}</p><p className="text-xs text-slate-500">@{u.username}</p></div></div>) },
    { key: 'role', header: 'Role', render: (u) => <StatusBadge status={u.role} /> },
    { key: 'email', header: 'Contact', render: (u) => (<div><p>{u.email}</p><p className="text-xs text-slate-500">{u.mobile}</p></div>) },
    { key: 'assignedCounter', header: 'Counter', render: (u) => (u.role === 'SELLER' ? u.assignedCounter?.counterName || <span className="text-amber-600">None</span> : '-') },
    { key: 'status', header: 'Status', render: (u) => <StatusBadge status={u.status} /> },
    { key: 'createdAt', header: 'Created', render: (u) => formatDate(u.createdAt) },
    {
      key: 'actions', header: '', align: 'right',
      render: (u) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" onClick={() => setEditing(u)} aria-label={`Edit ${u.name}`}><Pencil className="h-4 w-4" /></Button>
          {u._id !== me._id && <Button variant="ghost" size="sm" onClick={() => toggle(u)} aria-label={u.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}><Power className="h-4 w-4" /></Button>}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Staff" subtitle="Sellers and administrators. Only an admin can create these accounts." actions={<Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add staff</Button>} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <SearchInput className="sm:w-72" value={list.q} onChange={list.search} placeholder="Search name, username, email" />
        <FilterSelect value={list.filters.role || ''} onChange={(v) => list.setFilter('role', v)} placeholder="Sellers & admins" options={[{ value: 'SELLER', label: 'Sellers' }, { value: 'ADMIN', label: 'Admins' }]} />
        <FilterSelect value={list.filters.status || ''} onChange={(v) => list.setFilter('status', v)} placeholder="All statuses" options={['ACTIVE', 'INACTIVE']} />
      </div>
      <DataTable columns={columns} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onPage={list.setPage} emptyTitle="No staff found" />
      {editing && <StaffForm user={editing === 'new' ? null : editing} counters={counters.data?.items || []} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); list.reload(); counters.reload(); }} />}
    </>
  );
}

function StaffForm({ user, counters, onClose, onSaved }) {
  const isEdit = Boolean(user);
  const [busy, setBusy] = useState(false);
  const schema = useMemo(() => staffSchema(isEdit), [isEdit]);
  const { register, handleSubmit, watch, setError, formState: { errors } } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { name: user?.name || '', username: user?.username || '', email: user?.email || '', mobile: user?.mobile || '', password: '', role: user?.role || 'SELLER', assignedCounter: user?.assignedCounter?._id || '' },
  });
  const role = watch('role');

  const submit = async (v) => {
    setBusy(true);
    try {
      if (isEdit) {
        const payload = { name: v.name, email: v.email, mobile: v.mobile, assignedCounter: user.role === 'SELLER' ? v.assignedCounter : undefined };
        if (v.password) payload.newPassword = v.password;
        await adminService.updateUser(user._id, payload);
      } else {
        await adminService.createUser({ name: v.name, username: v.username, email: v.email, mobile: v.mobile, password: v.password, role: v.role, assignedCounter: v.role === 'SELLER' && v.assignedCounter ? v.assignedCounter : undefined });
      }
      toast.success(isEdit ? 'Account updated' : 'Account created');
      onSaved();
    } catch (err) {
      Object.entries(getFieldErrors(err)).forEach(([f, message]) => setError(f, { message }));
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={isEdit ? `Edit ${user.role === 'ADMIN' ? 'admin' : 'seller'}` : 'New staff account'} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="staff-form" loading={busy}>{isEdit ? 'Save changes' : 'Create account'}</Button></>}>
      <form id="staff-form" onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <TextField label="Full name" required error={errors.name} {...register('name')} />
        <TextField label="Username" required disabled={isEdit} error={errors.username} {...register('username')} />
        <TextField label="Email" type="email" required error={errors.email} {...register('email')} />
        <TextField label="Mobile number" required inputMode="numeric" error={errors.mobile} {...register('mobile')} />
        <TextField label={isEdit ? 'New password (optional)' : 'Password'} type="password" required={!isEdit} autoComplete="new-password" hint="8+ characters with upper, lower case and a number" error={errors.password} {...register('password')} />
        {!isEdit && (
          <SelectField label="Role" error={errors.role} {...register('role')}>
            <option value="SELLER">Seller</option>
            <option value="ADMIN">Admin</option>
          </SelectField>
        )}
        {(isEdit ? user.role === 'SELLER' : role === 'SELLER') && (
          <SelectField label="Assigned counter" className="sm:col-span-2" error={errors.assignedCounter} {...register('assignedCounter')}>
            <option value="">No counter</option>
            {counters.map((c) => <option key={c._id} value={c._id}>{c.counterName} ({c.counterCode}){c.assignedSeller && c.assignedSeller._id !== user?._id ? ` - currently ${c.assignedSeller.name}` : ''}</option>)}
          </SelectField>
        )}
      </form>
    </Modal>
  );
}
