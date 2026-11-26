import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Spinner from '../../components/ui/Spinner';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import ConfirmDialog from '../../components/modals/ConfirmDialog';
import { SelectField, TextField } from '../../components/forms/Fields';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { authService } from '../../services/authService';
import { getErrorMessage, getFieldErrors } from '../../services/api';
import { addressSchema } from '../../utils/schemas';
import { INDIAN_STATES } from '../../utils/constants';

export default function MyAddresses() {
  useDocumentTitle('My addresses');
  const { data, loading, error, reload } = useAsync(() => authService.listAddresses(), []);
  const [editing, setEditing] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      await authService.deleteAddress(del._id);
      toast.success('Address removed');
      setDel(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const items = data?.items || [];
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">My addresses</h1>
        <Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add address</Button>
      </div>
      {loading && !data ? <Spinner /> : error && !data ? <div className="card"><ErrorState message={error} onRetry={reload} /></div> : items.length === 0 ? (
        <div className="card"><EmptyState icon={MapPin} title="No saved addresses" text="Save an address to check out faster." /></div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {items.map((a) => (
            <li key={a._id} className="card p-4 text-sm">
              <div className="mb-1 flex items-center gap-2"><strong>{a.name}</strong>{a.label && <Badge>{a.label}</Badge>}{a.isDefault && <Badge tone="green">Default</Badge>}</div>
              <address className="not-italic text-slate-600">{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} {a.pincode}<br />{a.mobile}</address>
              <div className="mt-3 flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => setEditing(a)}><Pencil className="h-4 w-4" /> Edit</Button>
                <Button variant="ghost" size="sm" onClick={() => setDel(a)}><Trash2 className="h-4 w-4 text-red-500" /> Delete</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && <AddressForm address={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      {del && <ConfirmDialog danger loading={busy} title="Delete address" message="Remove this saved address? Past orders are not affected." confirmLabel="Delete" onConfirm={remove} onCancel={() => setDel(null)} />}
    </div>
  );
}

function AddressForm({ address, onClose, onSaved }) {
  const isEdit = Boolean(address);
  const [busy, setBusy] = useState(false);
  const [isDefault, setIsDefault] = useState(Boolean(address?.isDefault));
  const { register, handleSubmit, setError, formState: { errors } } = useForm({
    resolver: yupResolver(addressSchema),
    defaultValues: { label: address?.label || '', name: address?.name || '', mobile: address?.mobile || '', line1: address?.line1 || '', line2: address?.line2 || '', city: address?.city || '', state: address?.state || '', pincode: address?.pincode || '' },
  });
  const submit = async (v) => {
    setBusy(true);
    try {
      const body = { ...v, isDefault };
      if (isEdit) await authService.updateAddress(address._id, body);
      else await authService.createAddress(body);
      toast.success(isEdit ? 'Address updated' : 'Address saved');
      onSaved();
    } catch (err) {
      Object.entries(getFieldErrors(err)).forEach(([f, message]) => setError(f, { message }));
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title={isEdit ? 'Edit address' : 'New address'} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="address-form" loading={busy}>Save address</Button></>}>
      <form id="address-form" onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <TextField label="Label" hint="Home, Office..." error={errors.label} {...register('label')} />
        <TextField label="Full name" required error={errors.name} {...register('name')} />
        <TextField label="Mobile number" required inputMode="numeric" error={errors.mobile} {...register('mobile')} />
        <TextField label="Address line 1" required error={errors.line1} {...register('line1')} />
        <TextField label="Address line 2" error={errors.line2} {...register('line2')} />
        <TextField label="City" required error={errors.city} {...register('city')} />
        <SelectField label="State" required error={errors.state} {...register('state')}><option value="">Select state</option>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</SelectField>
        <TextField label="Pincode" required inputMode="numeric" maxLength={6} error={errors.pincode} {...register('pincode')} />
        <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2"><input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} /> Make this my default address</label>
      </form>
    </Modal>
  );
}
