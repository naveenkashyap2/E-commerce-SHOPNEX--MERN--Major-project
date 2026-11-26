import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import { Pencil, Plus, Power } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import SearchInput, { FilterSelect } from '../../components/common/SearchInput';
import DataTable from '../../components/tables/DataTable';
import StatusBadge, { Badge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { SelectField, TextAreaField, TextField } from '../../components/forms/Fields';
import useAsync from '../../hooks/useAsync';
import useListQuery from '../../hooks/useListQuery';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { adminService } from '../../services/adminService';
import { productService } from '../../services/productService';
import { getErrorMessage, getFieldErrors } from '../../services/api';
import { offerSchema } from '../../utils/schemas';
import { formatDate, formatMoney, fromPaise, toDateInput, toPaise } from '../../utils/format';

const describe = (o) => (o.discountType === 'PERCENTAGE' ? `${o.discountValue}% off` : `${formatMoney(o.discountValue)} off`);

export default function Offers() {
  useDocumentTitle('Offers');
  const list = useListQuery(adminService.offers);
  const cats = useAsync(() => productService.categories({ limit: 200 }), []);
  const [editing, setEditing] = useState(null);

  const toggle = async (o) => {
    try {
      await adminService.setOfferStatus(o._id, o.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
      toast.success(`Offer ${o.status === 'ACTIVE' ? 'deactivated' : 'activated'}`);
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const columns = [
    { key: 'couponCode', header: 'Coupon', render: (o) => <span className="rounded bg-brand-50 px-2 py-0.5 font-mono text-xs font-semibold text-brand-800">{o.couponCode}</span> },
    { key: 'name', header: 'Offer', render: (o) => (<div><p className="font-medium text-slate-900">{o.name}</p><p className="text-xs text-slate-500">{describe(o)}{o.maximumDiscount > 0 ? `, max ${formatMoney(o.maximumDiscount)}` : ''}</p></div>) },
    { key: 'minimumOrderAmount', header: 'Min order', align: 'right', render: (o) => (o.minimumOrderAmount ? formatMoney(o.minimumOrderAmount) : '-') },
    { key: 'validity', header: 'Valid', render: (o) => `${formatDate(o.startDate)} - ${formatDate(o.endDate)}` },
    { key: 'usage', header: 'Used', render: (o) => `${o.usedCount}${o.usageLimit ? ` / ${o.usageLimit}` : ''}` },
    { key: 'scope', header: 'Applies to', render: (o) => (o.applicableCategories.length + o.applicableItems.length === 0 ? <Badge>Everything</Badge> : <Badge tone="blue">{o.applicableCategories.length} cat, {o.applicableItems.length} items</Badge>) },
    { key: 'status', header: 'Status', render: (o) => (new Date(o.endDate) < new Date() ? <Badge tone="red">Expired</Badge> : <StatusBadge status={o.status} />) },
    {
      key: 'actions', header: '', align: 'right',
      render: (o) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" onClick={() => setEditing(o)} aria-label={`Edit ${o.name}`}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => toggle(o)} aria-label={o.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}><Power className="h-4 w-4" /></Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Offers & coupons" subtitle="Validated on the server for both POS and online orders" actions={<Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add offer</Button>} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <SearchInput className="sm:w-72" value={list.q} onChange={list.search} placeholder="Search name or coupon code" />
        <FilterSelect value={list.filters.status || ''} onChange={(v) => list.setFilter('status', v)} placeholder="All statuses" options={['ACTIVE', 'INACTIVE']} />
      </div>
      <DataTable columns={columns} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onPage={list.setPage} emptyTitle="No offers yet" emptyText="Create a coupon such as SAVE10." />
      {editing && <OfferForm offer={editing === 'new' ? null : editing} categories={cats.data?.items || []} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); list.reload(); }} />}
    </>
  );
}

function OfferForm({ offer, categories, onClose, onSaved }) {
  const isEdit = Boolean(offer);
  const [busy, setBusy] = useState(false);
  const [selectedCats, setSelectedCats] = useState((offer?.applicableCategories || []).map(String));
  const { register, handleSubmit, watch, setError, formState: { errors } } = useForm({
    resolver: yupResolver(offerSchema),
    defaultValues: {
      name: offer?.name || '', couponCode: offer?.couponCode || '', discountType: offer?.discountType || 'PERCENTAGE',
      discountValue: offer ? (offer.discountType === 'FIXED' ? fromPaise(offer.discountValue) : offer.discountValue) : '',
      minimumOrderAmount: offer ? fromPaise(offer.minimumOrderAmount) : 0, maximumDiscount: offer ? fromPaise(offer.maximumDiscount) : 0,
      startDate: offer ? toDateInput(offer.startDate) : toDateInput(), endDate: offer ? toDateInput(offer.endDate) : toDateInput(Date.now() + 30 * 86400000),
      usageLimit: offer?.usageLimit || 0, perCustomerLimit: offer?.perCustomerLimit || 0, description: offer?.description || '',
    },
  });
  const type = watch('discountType');

  const submit = async (v) => {
    setBusy(true);
    const payload = {
      name: v.name, couponCode: v.couponCode, description: v.description || '', discountType: v.discountType,
      discountValue: v.discountType === 'FIXED' ? toPaise(v.discountValue) : v.discountValue,
      minimumOrderAmount: toPaise(v.minimumOrderAmount || 0), maximumDiscount: toPaise(v.maximumDiscount || 0),
      startDate: new Date(`${v.startDate}T00:00:00+05:30`).toISOString(), endDate: new Date(`${v.endDate}T23:59:59+05:30`).toISOString(),
      usageLimit: v.usageLimit || 0, perCustomerLimit: v.perCustomerLimit || 0,
      applicableCategories: selectedCats, applicableItems: (offer?.applicableItems || []).map(String),
    };
    try {
      if (isEdit) await adminService.updateOffer(offer._id, payload);
      else await adminService.createOffer(payload);
      toast.success(isEdit ? 'Offer updated' : 'Offer created');
      onSaved();
    } catch (err) {
      Object.entries(getFieldErrors(err)).forEach(([f, message]) => setError(f, { message }));
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const toggleCat = (id) => setSelectedCats((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <Modal size="lg" title={isEdit ? 'Edit offer' : 'New offer'} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="offer-form" loading={busy}>{isEdit ? 'Save changes' : 'Create offer'}</Button></>}>
      <form id="offer-form" onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-3" noValidate>
        <TextField className="sm:col-span-2" label="Offer name" required error={errors.name} {...register('name')} />
        <TextField label="Coupon code" required hint="e.g. SAVE10" error={errors.couponCode} {...register('couponCode')} />
        <SelectField label="Discount type" error={errors.discountType} {...register('discountType')}>
          <option value="PERCENTAGE">Percentage (%)</option>
          <option value="FIXED">Fixed amount (Rs)</option>
        </SelectField>
        <TextField label={type === 'PERCENTAGE' ? 'Discount (%)' : 'Discount (Rs)'} type="number" step="0.01" min="0" required error={errors.discountValue} {...register('discountValue')} />
        <TextField label="Minimum order (Rs)" type="number" step="0.01" min="0" error={errors.minimumOrderAmount} {...register('minimumOrderAmount')} />
        <TextField label="Maximum discount (Rs)" hint="0 = no cap" type="number" step="0.01" min="0" error={errors.maximumDiscount} {...register('maximumDiscount')} />
        <TextField label="Start date" type="date" required error={errors.startDate} {...register('startDate')} />
        <TextField label="End date" type="date" required error={errors.endDate} {...register('endDate')} />
        <TextField label="Total usage limit" hint="0 = unlimited" type="number" min="0" error={errors.usageLimit} {...register('usageLimit')} />
        <TextField label="Per-customer limit" hint="0 = unlimited" type="number" min="0" error={errors.perCustomerLimit} {...register('perCustomerLimit')} />
        <TextAreaField className="sm:col-span-3" label="Description" rows={2} error={errors.description} {...register('description')} />
        <fieldset className="sm:col-span-3">
          <legend className="label">Applicable categories <span className="font-normal text-slate-500">(none selected = all products)</span></legend>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <label key={c._id} className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium ${selectedCats.includes(c._id) ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-300 text-slate-600'}`}>
                <input type="checkbox" className="sr-only" checked={selectedCats.includes(c._id)} onChange={() => toggleCat(c._id)} />
                {c.categoryName}
              </label>
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}
