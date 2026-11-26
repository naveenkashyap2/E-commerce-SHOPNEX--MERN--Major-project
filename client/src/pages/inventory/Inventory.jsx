import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import * as yup from 'yup';
import { Download, MinusCircle, PackagePlus } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import SearchInput, { FilterSelect } from '../../components/common/SearchInput';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import StatusBadge, { Badge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import DateRangeFilter, { defaultRange } from '../../components/common/DateRangeFilter';
import ProductImage from '../../components/common/ProductImage';
import { SelectField, TextField } from '../../components/forms/Fields';
import useAsync from '../../hooks/useAsync';
import useListQuery from '../../hooks/useListQuery';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { adminService } from '../../services/adminService';
import { productService } from '../../services/productService';
import { getErrorMessage, getFieldErrors } from '../../services/api';
import { stockSchema } from '../../utils/schemas';
import { formatDateTime, formatMoney, formatNumber } from '../../utils/format';
import { MOVEMENT_TYPES } from '../../utils/constants';
import { Boxes, IndianRupee, AlertTriangle } from 'lucide-react';

const TABS = [{ id: 'stock', label: 'Stock levels' }, { id: 'history', label: 'Stock history' }];

export default function Inventory() {
  useDocumentTitle('Inventory');
  const [tab, setTab] = useState('stock');
  const [dialog, setDialog] = useState(null); // { mode: 'in' | 'adjust', item? }
  const [exporting, setExporting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const exportCsv = async () => {
    setExporting(true);
    try {
      await adminService.exportInventory();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Inventory"
        subtitle="Every stock change is recorded in the stock history"
        actions={
          <>
            <Button variant="secondary" onClick={exportCsv} loading={exporting}><Download className="h-4 w-4" /> Export CSV</Button>
            <Button variant="secondary" onClick={() => setDialog({ mode: 'adjust' })}><MinusCircle className="h-4 w-4" /> Adjust stock</Button>
            <Button onClick={() => setDialog({ mode: 'in' })}><PackagePlus className="h-4 w-4" /> Stock in</Button>
          </>
        }
      />
      <div className="mb-4 flex gap-1 border-b border-slate-200" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} type="button" onClick={() => setTab(t.id)} className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === t.id ? 'border-brand-700 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'stock' ? <StockTab key={refreshKey} onAdjust={(item) => setDialog({ mode: 'adjust', item })} onStockIn={(item) => setDialog({ mode: 'in', item })} /> : <HistoryTab key={refreshKey} />}
      {dialog && <StockDialog mode={dialog.mode} item={dialog.item} onClose={() => setDialog(null)} onSaved={() => { setDialog(null); setRefreshKey((k) => k + 1); }} />}
    </>
  );
}

function StockTab({ onAdjust, onStockIn }) {
  const list = useListQuery(adminService.inventory);
  const cats = useAsync(() => productService.categories({ limit: 200 }), []);
  const summary = list.data?.summary;

  const columns = [
    { key: 'img', header: '', render: (p) => <ProductImage src={p.images?.[0]} alt={p.productName} className="h-10 w-10" /> },
    { key: 'productName', header: 'Product', render: (p) => (<div><p className="font-medium text-slate-900">{p.productName}</p><p className="text-xs text-slate-500">{p.itemId} / {p.sku}</p></div>) },
    { key: 'category', header: 'Category', render: (p) => p.category?.categoryName || '-' },
    { key: 'stock', header: 'In stock', align: 'right', render: (p) => <span className="font-semibold">{formatNumber(p.stock)}</span> },
    { key: 'minimumStock', header: 'Min', align: 'right' },
    { key: 'purchasePrice', header: 'Cost', align: 'right', render: (p) => formatMoney(p.purchasePrice) },
    { key: 'value', header: 'Stock value', align: 'right', render: (p) => formatMoney(p.stock * p.purchasePrice) },
    { key: 'level', header: 'Level', render: (p) => (p.stock === 0 ? <Badge tone="red">Out of stock</Badge> : p.stock <= p.minimumStock ? <Badge tone="amber">Low</Badge> : <Badge tone="green">OK</Badge>) },
    {
      key: 'actions', header: '', align: 'right',
      render: (p) => (
        <div className="flex justify-end gap-1">
          <Button variant="secondary" size="sm" onClick={() => onStockIn(p)}>Stock in</Button>
          <Button variant="ghost" size="sm" onClick={() => onAdjust(p)}>Adjust</Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <StatCard label="Units in stock" value={summary ? formatNumber(summary.totalUnits) : '-'} icon={Boxes} loading={list.loading && !list.data} />
        <StatCard label="Stock value (at cost)" value={summary ? formatMoney(summary.stockValue) : '-'} icon={IndianRupee} tone="violet" loading={list.loading && !list.data} />
        <StatCard label="Matching products" value={list.pagination ? formatNumber(list.pagination.total) : '-'} icon={AlertTriangle} tone="amber" loading={list.loading && !list.data} />
      </div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <SearchInput className="sm:w-72" value={list.q} onChange={list.search} placeholder="Search name, item ID, SKU" />
        <FilterSelect value={list.filters.category || ''} onChange={(v) => list.setFilter('category', v)} placeholder="All categories" options={(cats.data?.items || []).map((c) => ({ value: c._id, label: c.categoryName }))} />
        <FilterSelect value={list.filters.stock || ''} onChange={(v) => list.setFilter('stock', v)} placeholder="Any stock level" options={[{ value: 'low', label: 'Low stock' }, { value: 'out', label: 'Out of stock' }]} />
      </div>
      <DataTable columns={columns} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onPage={list.setPage} emptyTitle="No products found" />
    </>
  );
}

function HistoryTab() {
  const [range, setRange] = useState(defaultRange(29));
  const [type, setType] = useState('');
  const list = useListQuery(adminService.stockHistory, { limit: 15, initialFilters: { from: range.from, to: range.to } });
  const { setFilter } = list;

  useEffect(() => {
    setFilter('from', range.from);
    setFilter('to', range.to);
  }, [range.from, range.to, setFilter]);
  useEffect(() => {
    setFilter('type', type);
  }, [type, setFilter]);

  const columns = [
    { key: 'createdAt', header: 'Date', render: (h) => formatDateTime(h.createdAt) },
    { key: 'item', header: 'Product', render: (h) => (h.item ? (<div><p className="font-medium text-slate-900">{h.item.productName}</p><p className="text-xs text-slate-500">{h.item.itemId}</p></div>) : '-') },
    { key: 'movementType', header: 'Movement', render: (h) => <StatusBadge status={h.movementType} /> },
    { key: 'quantity', header: 'Qty', align: 'right', render: (h) => (h.movementType.endsWith('_OUT') ? `-${h.quantity}` : `+${h.quantity}`) },
    { key: 'previousStock', header: 'Before', align: 'right' },
    { key: 'newStock', header: 'After', align: 'right' },
    { key: 'reason', header: 'Reason', render: (h) => <span className="text-slate-600">{h.reason || h.referenceType}</span> },
    { key: 'createdBy', header: 'By', render: (h) => h.createdBy?.name || 'System' },
  ];

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <DateRangeFilter value={range} onChange={setRange} />
        <FilterSelect value={type} onChange={setType} placeholder="All movements" options={MOVEMENT_TYPES} />
      </div>
      <DataTable columns={columns} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onPage={list.setPage} emptyTitle="No stock movements in this period" />
    </>
  );
}

const adjustSchema = stockSchema.shape({
  type: yup.string().oneOf(['IN', 'OUT']).required(),
  reason: yup.string().trim().max(300).when('$adjust', { is: true, then: (s) => s.required('A reason is required for adjustments') }),
});

function StockDialog({ mode, item, onClose, onSaved }) {
  const isAdjust = mode === 'adjust';
  const [busy, setBusy] = useState(false);
  const products = useAsync(() => productService.list({ limit: 100, status: 'ACTIVE', sort: 'name' }), []);
  const schema = useMemo(() => (isAdjust ? adjustSchema : stockSchema), [isAdjust]);
  const { register, handleSubmit, watch, setError, formState: { errors } } = useForm({
    resolver: yupResolver(schema, { context: { adjust: isAdjust } }),
    defaultValues: { itemId: item?._id || '', quantity: '', reason: '', type: 'IN' },
  });
  const selected = (products.data?.items || []).find((p) => p._id === watch('itemId')) || item;

  const submit = async (v) => {
    setBusy(true);
    try {
      if (isAdjust) await adminService.adjustStock({ itemId: v.itemId, quantity: v.quantity, type: v.type, reason: v.reason });
      else await adminService.stockIn({ itemId: v.itemId, quantity: v.quantity, reason: v.reason || undefined });
      toast.success(isAdjust ? 'Stock adjusted' : 'Stock added');
      onSaved();
    } catch (err) {
      Object.entries(getFieldErrors(err)).forEach(([f, message]) => setError(f, { message }));
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={isAdjust ? 'Adjust stock' : 'Stock in (purchase)'} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="stock-form" loading={busy}>{isAdjust ? 'Apply adjustment' : 'Add stock'}</Button></>}>
      <form id="stock-form" onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        <SelectField label="Product" required error={errors.itemId} {...register('itemId')}>
          <option value="">Select a product...</option>
          {(products.data?.items || []).map((p) => <option key={p._id} value={p._id}>{p.productName} ({p.itemId}) - {p.stock} in stock</option>)}
        </SelectField>
        {selected && <p className="text-xs text-slate-500">Current stock: <strong>{selected.stock}</strong></p>}
        {isAdjust && (
          <SelectField label="Direction" error={errors.type} {...register('type')}>
            <option value="IN">Increase stock (found / correction)</option>
            <option value="OUT">Decrease stock (damaged / lost / correction)</option>
          </SelectField>
        )}
        <TextField label="Quantity" type="number" min="1" required error={errors.quantity} {...register('quantity')} />
        <TextField label={isAdjust ? 'Reason' : 'Reason / supplier note (optional)'} required={isAdjust} error={errors.reason} {...register('reason')} />
      </form>
    </Modal>
  );
}
