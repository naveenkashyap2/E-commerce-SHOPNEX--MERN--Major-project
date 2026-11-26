import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import { Pencil, Plus, Power } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import SearchInput, { FilterSelect } from '../../components/common/SearchInput';
import DataTable from '../../components/tables/DataTable';
import StatusBadge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { SelectField, TextAreaField, TextField } from '../../components/forms/Fields';
import useAsync from '../../hooks/useAsync';
import useListQuery from '../../hooks/useListQuery';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { adminService } from '../../services/adminService';
import { getErrorMessage, getFieldErrors } from '../../services/api';
import { counterSchema } from '../../utils/schemas';
import { formatDate, formatMoney } from '../../utils/format';

export default function Counters() {
  useDocumentTitle('Counters');
  const list = useListQuery(adminService.counters);
  const sellers = useAsync(() => adminService.users({ role: 'SELLER', limit: 100 }), []);
  const [editing, setEditing] = useState(null);

  const toggle = async (c) => {
    try {
      await adminService.setCounterStatus(c._id, c.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
      toast.success(`Counter ${c.status === 'ACTIVE' ? 'deactivated' : 'activated'}`);
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const columns = [
    { key: 'counterCode', header: 'Counter ID', render: (c) => <span className="font-mono text-xs font-semibold">{c.counterCode}</span> },
    { key: 'counterName', header: 'Name', render: (c) => <span className="font-medium text-slate-900">{c.counterName}</span> },
    { key: 'location', header: 'Location', render: (c) => c.location || '-' },
    { key: 'assignedSeller', header: 'Seller', render: (c) => (c.assignedSeller ? c.assignedSeller.name : <span className="text-amber-600">Unassigned</span>) },
    { key: 'salesCount', header: 'Sales', align: 'right' },
    { key: 'revenue', header: 'Billed', align: 'right', render: (c) => formatMoney(c.revenue) },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    { key: 'createdAt', header: 'Created', render: (c) => formatDate(c.createdAt) },
    {
      key: 'actions', header: '', align: 'right',
      render: (c) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" onClick={() => setEditing(c)} aria-label={`Edit ${c.counterName}`}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => toggle(c)} aria-label={c.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}><Power className="h-4 w-4" /></Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Counters" subtitle="Billing counters and seller assignment" actions={<Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add counter</Button>} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <SearchInput className="sm:w-72" value={list.q} onChange={list.search} placeholder="Search name, code, location" />
        <FilterSelect value={list.filters.status || ''} onChange={(v) => list.setFilter('status', v)} placeholder="All statuses" options={['ACTIVE', 'INACTIVE']} />
      </div>
      <DataTable columns={columns} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onPage={list.setPage} emptyTitle="No counters yet" emptyText="Create a counter and assign a seller to start billing." />
      {editing && <CounterForm counter={editing === 'new' ? null : editing} sellers={(sellers.data?.items || []).filter((s) => s.status === 'ACTIVE')} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); list.reload(); sellers.reload(); }} />}
    </>
  );
}

function CounterForm({ counter, sellers, onClose, onSaved }) {
  const isEdit = Boolean(counter);
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit, setError, formState: { errors } } = useForm({
    resolver: yupResolver(counterSchema),
    defaultValues: {
      counterName: counter?.counterName || '', counterCode: counter?.counterCode || '', location: counter?.location || '',
      description: counter?.description || '', assignedSeller: counter?.assignedSeller?._id || '',
    },
  });

  const submit = async (values) => {
    setBusy(true);
    try {
      if (isEdit) await adminService.updateCounter(counter._id, values);
      else await adminService.createCounter(values);
      toast.success(isEdit ? 'Counter updated' : 'Counter created');
      onSaved();
    } catch (err) {
      Object.entries(getFieldErrors(err)).forEach(([f, message]) => setError(f, { message }));
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={isEdit ? 'Edit counter' : 'New counter'} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="counter-form" loading={busy}>{isEdit ? 'Save changes' : 'Create counter'}</Button></>}>
      <form id="counter-form" onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <TextField label="Counter name" required error={errors.counterName} {...register('counterName')} />
        <TextField label="Counter ID" required hint="Unique, e.g. C01" error={errors.counterCode} {...register('counterCode')} />
        <TextField label="Location" error={errors.location} {...register('location')} />
        <SelectField label="Assigned seller" hint="A seller can work at one counter only" error={errors.assignedSeller} {...register('assignedSeller')}>
          <option value="">Unassigned</option>
          {sellers.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.username}){s.assignedCounter && s.assignedCounter._id !== counter?._id ? ` - at ${s.assignedCounter.counterCode}` : ''}</option>)}
        </SelectField>
        <TextAreaField className="sm:col-span-2" label="Description" error={errors.description} {...register('description')} />
      </form>
    </Modal>
  );
}
