import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Download, FileText, Plus } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import SearchInput, { FilterSelect } from '../../components/common/SearchInput';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import StatusBadge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import InvoiceModal from '../../components/modals/InvoiceModal';
import DateRangeFilter, { defaultRange } from '../../components/common/DateRangeFilter';
import useAsync from '../../hooks/useAsync';
import useListQuery from '../../hooks/useListQuery';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { salesService } from '../../services/salesService';
import { getErrorMessage } from '../../services/api';
import { formatDateTime, formatMoney, formatNumber } from '../../utils/format';
import { PAYMENT_LABELS } from '../../utils/constants';
import { IndianRupee, Receipt } from 'lucide-react';

/** Sales & invoices list. mode="admin" shows every sale; mode="seller" shows only the seller's own counter sales. */
export default function Sales({ mode = 'admin' }) {
  const isAdmin = mode === 'admin';
  useDocumentTitle(isAdmin ? 'Sales & invoices' : 'My sales');
  const list = useListQuery(salesService.list);
  const counters = useAsync(() => salesService.counters(), [], { enabled: isAdmin });
  const [invoiceFor, setInvoiceFor] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [range, setRange] = useState(null);

  const applyRange = (r) => {
    setRange(r);
    list.setFilter('from', r.from);
    list.setFilter('to', r.to);
  };
  const clearRange = () => {
    setRange(null);
    list.setFilter('from', '');
    list.setFilter('to', '');
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const { page, limit, ...filters } = list.params;
      await salesService.exportCsv(filters);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    { key: 'invoiceNumber', header: 'Invoice', render: (s) => <span className="font-mono text-xs font-semibold">{s.invoiceNumber}</span> },
    { key: 'createdAt', header: 'Date', render: (s) => formatDateTime(s.createdAt) },
    { key: 'customer', header: 'Customer', render: (s) => (<div><p className="font-medium text-slate-900">{s.customerSnapshot?.name}</p><p className="text-xs text-slate-500">{s.customerSnapshot?.mobile}</p></div>) },
    { key: 'saleType', header: 'Type', render: (s) => <StatusBadge status={s.saleType} /> },
    ...(isAdmin ? [{ key: 'counter', header: 'Counter / seller', render: (s) => (s.saleType === 'COUNTER' ? (<div><p>{s.counterSnapshot?.counterName}</p><p className="text-xs text-slate-500">{s.sellerSnapshot?.name}</p></div>) : '-') }] : []),
    { key: 'items', header: 'Items', align: 'right', render: (s) => s.itemsSnapshot.reduce((a, l) => a + l.quantity, 0) },
    { key: 'grandTotal', header: 'Total', align: 'right', render: (s) => <span className="font-semibold">{formatMoney(s.grandTotal)}</span> },
    { key: 'payment', header: 'Payment', render: (s) => (<div><p className="text-xs text-slate-500">{PAYMENT_LABELS[s.payment?.method] || s.payment?.method}</p><StatusBadge status={s.payment?.status} /></div>) },
    { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
    { key: 'actions', header: '', align: 'right', render: (s) => <Button variant="secondary" size="sm" onClick={() => setInvoiceFor(s._id)}><FileText className="h-4 w-4" /> Invoice</Button> },
  ];

  const summary = list.data?.summary;

  return (
    <>
      <PageHeader
        title={isAdmin ? 'Sales & invoices' : 'My sales'}
        subtitle={isAdmin ? 'Counter and online sales with their stored invoices' : 'Bills you generated at your counter'}
        actions={
          <>
            {isAdmin && <Button variant="secondary" onClick={exportCsv} loading={exporting}><Download className="h-4 w-4" /> Export CSV</Button>}
            {!isAdmin && <Link to="/seller/pos" className="btn btn-primary"><Plus className="h-4 w-4" /> New bill</Link>}
          </>
        }
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <StatCard label="Sales in this view" value={summary ? formatNumber(summary.count) : '-'} icon={Receipt} loading={list.loading && !list.data} />
        <StatCard label="Billed amount" value={summary ? formatMoney(summary.amount) : '-'} icon={IndianRupee} tone="violet" loading={list.loading && !list.data} />
      </div>
      <div className="mb-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <SearchInput className="sm:w-72" value={list.q} onChange={list.search} placeholder="Invoice, customer name or mobile" />
          {isAdmin && <FilterSelect value={list.filters.saleType || ''} onChange={(v) => list.setFilter('saleType', v)} placeholder="All sale types" options={[{ value: 'COUNTER', label: 'Counter' }, { value: 'ONLINE', label: 'Online' }]} />}
          {isAdmin && <FilterSelect value={list.filters.counter || ''} onChange={(v) => list.setFilter('counter', v)} placeholder="All counters" options={(counters.data?.items || []).map((c) => ({ value: c._id, label: `${c.counterName} (${c.counterCode})` }))} />}
          <FilterSelect value={list.filters.paymentMethod || ''} onChange={(v) => list.setFilter('paymentMethod', v)} placeholder="All methods" options={['CASH', 'UPI', 'CARD', 'COD', 'RAZORPAY', 'OTHER'].map((m) => ({ value: m, label: PAYMENT_LABELS[m] }))} />
          <FilterSelect value={list.filters.paymentStatus || ''} onChange={(v) => list.setFilter('paymentStatus', v)} placeholder="All payment statuses" options={['SUCCESS', 'PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED']} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {range ? (
            <>
              <DateRangeFilter value={range} onChange={applyRange} />
              <Button variant="ghost" size="sm" onClick={clearRange}>Clear dates</Button>
            </>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => applyRange(defaultRange(29))}>Filter by date</Button>
          )}
        </div>
      </div>
      <DataTable columns={columns} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onPage={list.setPage} emptyTitle="No sales found" emptyText="Sales appear here as soon as a bill is generated." />
      {invoiceFor && <InvoiceModal saleId={invoiceFor} onClose={() => setInvoiceFor(null)} />}
    </>
  );
}
