import { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { CheckCircle2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import SearchInput, { FilterSelect } from '../../components/common/SearchInput';
import DataTable from '../../components/tables/DataTable';
import StatusBadge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { TextField } from '../../components/forms/Fields';
import useListQuery from '../../hooks/useListQuery';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { orderService } from '../../services/orderService';
import { getErrorMessage } from '../../services/api';
import { formatDateTime, formatMoney } from '../../utils/format';
import { PAYMENT_LABELS } from '../../utils/constants';

export default function Payments() {
  useDocumentTitle('Payments');
  const list = useListQuery(orderService.payments);
  const [action, setAction] = useState(null); // { payment, type: 'collect' | 'refund' }

  const columns = [
    { key: 'paymentReference', header: 'Reference', render: (p) => <span className="font-mono text-xs font-semibold">{p.paymentReference}</span> },
    { key: 'createdAt', header: 'Date', render: (p) => formatDateTime(p.createdAt) },
    { key: 'kind', header: 'Kind', render: (p) => <StatusBadge status={p.kind === 'REFUND' ? 'REFUNDED' : 'SUCCESS'} label={p.kind === 'REFUND' ? 'Refund' : 'Payment'} /> },
    { key: 'for', header: 'For', render: (p) => (p.sale ? p.sale.invoiceNumber : p.order ? p.order.orderNumber : '-') },
    { key: 'customer', header: 'Customer', render: (p) => p.customer?.name || '-' },
    { key: 'method', header: 'Method', render: (p) => PAYMENT_LABELS[p.method] || p.method },
    { key: 'amount', header: 'Amount', align: 'right', render: (p) => <span className={`font-semibold ${p.kind === 'REFUND' ? 'text-red-600' : ''}`}>{p.kind === 'REFUND' ? '-' : ''}{formatMoney(p.amount)}</span> },
    { key: 'status', header: 'Status', render: (p) => <StatusBadge status={p.status} /> },
    { key: 'transactionId', header: 'Txn ID', render: (p) => p.transactionId || '-' },
    {
      key: 'actions', header: '', align: 'right',
      render: (p) => {
        if (p.status !== 'PENDING') return null;
        if (p.kind === 'REFUND') return <Button size="sm" variant="secondary" onClick={() => setAction({ payment: p, type: 'refund' })}><CheckCircle2 className="h-4 w-4" /> Confirm refund</Button>;
        if (p.method === 'RAZORPAY') return <span className="text-xs text-slate-400">Awaiting gateway</span>;
        return <Button size="sm" variant="secondary" onClick={() => setAction({ payment: p, type: 'collect' })}><CheckCircle2 className="h-4 w-4" /> Mark collected</Button>;
      },
    },
  ];

  return (
    <>
      <PageHeader title="Payments & refunds" subtitle="Refunds are recorded separately and stay pending until you confirm they were paid out" />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <SearchInput className="sm:w-72" value={list.q} onChange={list.search} placeholder="Reference or transaction ID" />
        <FilterSelect value={list.filters.kind || ''} onChange={(v) => list.setFilter('kind', v)} placeholder="Payments & refunds" options={[{ value: 'PAYMENT', label: 'Payments' }, { value: 'REFUND', label: 'Refunds' }]} />
        <FilterSelect value={list.filters.status || ''} onChange={(v) => list.setFilter('status', v)} placeholder="All statuses" options={['PENDING', 'SUCCESS', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED']} />
        <FilterSelect value={list.filters.method || ''} onChange={(v) => list.setFilter('method', v)} placeholder="All methods" options={Object.entries(PAYMENT_LABELS).map(([value, label]) => ({ value, label }))} />
      </div>
      <DataTable columns={columns} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onPage={list.setPage} emptyTitle="No payments found" />
      {action && <TxnDialog action={action} onClose={() => setAction(null)} onDone={() => { setAction(null); list.reload(); }} />}
    </>
  );
}

function TxnDialog({ action, onClose, onDone }) {
  const { payment, type } = action;
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit } = useForm({ defaultValues: { transactionId: '' } });

  const submit = async ({ transactionId }) => {
    setBusy(true);
    try {
      const res = type === 'refund'
        ? await orderService.confirmRefund(payment._id, transactionId.trim() || undefined)
        : await orderService.collectPayment(payment._id, transactionId.trim() || undefined);
      toast.success(res.duplicate ? 'Already recorded' : type === 'refund' ? 'Refund confirmed' : 'Payment recorded');
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={type === 'refund' ? 'Confirm refund paid out' : 'Mark payment as collected'} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="txn-form" loading={busy}>{type === 'refund' ? 'Confirm refund' : 'Mark collected'}</Button></>}>
      <form id="txn-form" onSubmit={handleSubmit(submit)} className="space-y-4">
        <p className="text-sm text-slate-600">
          {type === 'refund' ? 'Confirm only after the money has actually been returned to the customer.' : 'Confirm only after the money has actually been received.'}
        </p>
        <dl className="rounded-lg bg-slate-50 p-3 text-sm">
          <div className="flex justify-between"><dt className="text-slate-500">Reference</dt><dd className="font-mono">{payment.paymentReference}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Amount</dt><dd className="font-semibold">{formatMoney(payment.amount)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Method</dt><dd>{PAYMENT_LABELS[payment.method] || payment.method}</dd></div>
        </dl>
        <TextField label="Transaction reference (optional)" {...register('transactionId')} />
      </form>
    </Modal>
  );
}
