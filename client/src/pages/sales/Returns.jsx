import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Search } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import SearchInput, { FilterSelect } from '../../components/common/SearchInput';
import DataTable from '../../components/tables/DataTable';
import StatusBadge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/modals/ConfirmDialog';
import QuantityStepper from '../../components/common/QuantityStepper';
import { SelectField, TextField } from '../../components/forms/Fields';
import useListQuery from '../../hooks/useListQuery';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { orderService } from '../../services/orderService';
import { getErrorMessage } from '../../services/api';
import { formatDateTime, formatMoney, uuid } from '../../utils/format';
import { RETURN_REASONS, RETURN_STATUSES } from '../../utils/constants';

export default function Returns() {
  useDocumentTitle('Returns & refunds');
  const list = useListQuery(orderService.returns);
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [step, setStep] = useState(null); // { ret, status }
  const [busy, setBusy] = useState(false);
  const [restock, setRestock] = useState(true);

  const runStep = async () => {
    setBusy(true);
    try {
      await orderService.updateReturnStatus(step.ret._id, step.status, step.status === 'COMPLETED' ? restock : undefined);
      toast.success(`Return ${step.status.toLowerCase()}`);
      setStep(null);
      setViewing(null);
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    { key: 'returnNumber', header: 'Return', render: (r) => <span className="font-mono text-xs font-semibold">{r.returnNumber}</span> },
    { key: 'createdAt', header: 'Requested', render: (r) => formatDateTime(r.createdAt) },
    { key: 'invoiceNumber', header: 'Invoice' },
    { key: 'customerName', header: 'Customer' },
    { key: 'items', header: 'Items', align: 'right', render: (r) => r.returnedItems.reduce((a, i) => a + i.quantity, 0) },
    { key: 'refundAmount', header: 'Refund', align: 'right', render: (r) => <span className="font-semibold">{formatMoney(r.refundAmount)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'actions', header: '', align: 'right', render: (r) => <Button variant="secondary" size="sm" onClick={() => setViewing(r)}>Open</Button> },
  ];

  return (
    <>
      <PageHeader title="Returns & refunds" subtitle="Refund amounts come from the original invoice, never from today's prices" actions={<Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> New return</Button>} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <SearchInput className="sm:w-72" value={list.q} onChange={list.search} placeholder="Return no., invoice or customer" />
        <FilterSelect value={list.filters.status || ''} onChange={(v) => list.setFilter('status', v)} placeholder="All statuses" options={RETURN_STATUSES} />
      </div>
      <DataTable columns={columns} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onPage={list.setPage} emptyTitle="No returns yet" />

      {creating && <NewReturn onClose={() => setCreating(false)} onSaved={() => { setCreating(false); list.reload(); }} />}

      {viewing && (
        <Modal title={`Return ${viewing.returnNumber}`} size="lg" onClose={() => setViewing(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setViewing(null)}>Close</Button>
              {viewing.status === 'REQUESTED' && (
                <>
                  <Button variant="danger" onClick={() => setStep({ ret: viewing, status: 'REJECTED' })}>Reject</Button>
                  <Button onClick={() => setStep({ ret: viewing, status: 'APPROVED' })}>Approve</Button>
                </>
              )}
              {viewing.status === 'APPROVED' && <Button onClick={() => { setRestock(viewing.restock); setStep({ ret: viewing, status: 'COMPLETED' }); }}>Complete return</Button>}
            </>
          }>
          <dl className="mb-4 grid gap-2 text-sm sm:grid-cols-2">
            <div><dt className="inline text-slate-500">Invoice: </dt><dd className="inline font-medium">{viewing.invoiceNumber}</dd></div>
            <div><dt className="inline text-slate-500">Customer: </dt><dd className="inline">{viewing.customerName}</dd></div>
            <div><dt className="inline text-slate-500">Status: </dt><dd className="inline"><StatusBadge status={viewing.status} /></dd></div>
            <div><dt className="inline text-slate-500">Restock: </dt><dd className="inline">{viewing.restock ? 'Yes - items go back to stock on completion' : 'No'}</dd></div>
            <div className="sm:col-span-2"><dt className="inline text-slate-500">Reason: </dt><dd className="inline">{viewing.reason}</dd></div>
            {viewing.refundPayment && <div className="sm:col-span-2"><dt className="inline text-slate-500">Refund record: </dt><dd className="inline">{viewing.refundPayment.paymentReference} <StatusBadge status={viewing.refundPayment.status} /> (confirm it on the Payments page)</dd></div>}
          </dl>
          <table className="min-w-full text-sm">
            <thead><tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500"><th className="py-2">Product</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Refund</th></tr></thead>
            <tbody>
              {viewing.returnedItems.map((i) => (
                <tr key={i.lineIndex} className="border-b border-slate-100"><td className="py-2">{i.productName} <span className="text-xs text-slate-400">{i.itemId}</span></td><td className="py-2 text-right">{i.quantity} / {i.soldQuantity}</td><td className="py-2 text-right">{formatMoney(i.refundAmount)}</td></tr>
              ))}
              <tr><td className="py-2 font-semibold" colSpan={2}>Total refund</td><td className="py-2 text-right font-semibold">{formatMoney(viewing.refundAmount)}</td></tr>
            </tbody>
          </table>
        </Modal>
      )}

      {step && (
        <ConfirmDialog
          danger={step.status === 'REJECTED'} loading={busy} confirmLabel={step.status === 'APPROVED' ? 'Approve' : step.status === 'REJECTED' ? 'Reject' : 'Complete'}
          title={`${step.status === 'APPROVED' ? 'Approve' : step.status === 'REJECTED' ? 'Reject' : 'Complete'} return ${step.ret.returnNumber}`}
          message={
            step.status === 'COMPLETED' ? (
              <span>
                This creates a refund of {formatMoney(step.ret.refundAmount)} (pending until you confirm the payout).
                <label className="mt-3 flex items-center gap-2 text-slate-700"><input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} /> Put returned items back into stock</label>
              </span>
            ) : step.status === 'REJECTED' ? 'The reserved quantities are released and no refund is created.' : 'Approve this return request?'
          }
          onConfirm={runStep} onCancel={() => setStep(null)}
        />
      )}
    </>
  );
}

function NewReturn({ onClose, onSaved }) {
  const [invoice, setInvoice] = useState('');
  const [looking, setLooking] = useState(false);
  const [found, setFound] = useState(null);
  const [qty, setQty] = useState({});
  const [reason, setReason] = useState(RETURN_REASONS[0]);
  const [restock, setRestock] = useState(true);
  const [busy, setBusy] = useState(false);
  const keyRef = useRef(uuid()); // one idempotency key per submission attempt

  const lookup = async (e) => {
    e.preventDefault();
    if (!invoice.trim()) return toast.error('Enter an invoice number');
    setLooking(true);
    try {
      const data = await orderService.lookupReturnSale(invoice.trim());
      setFound(data);
      setQty({});
    } catch (err) {
      setFound(null);
      toast.error(getErrorMessage(err));
    } finally {
      setLooking(false);
    }
  };

  const selected = found ? found.lines.filter((l) => qty[l.lineIndex] > 0) : [];
  const estimate = selected.reduce((a, l) => a + Math.round((l.lineTotal * qty[l.lineIndex]) / l.soldQuantity), 0);

  const submit = async () => {
    if (!selected.length) return toast.error('Choose at least one item to return');
    setBusy(true);
    try {
      await orderService.createReturn(
        { saleId: found.sale._id, items: selected.map((l) => ({ lineIndex: l.lineIndex, quantity: qty[l.lineIndex] })), reason, restock },
        keyRef.current
      );
      toast.success('Return recorded');
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
      keyRef.current = uuid();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="New return" size="lg" onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit} loading={busy} disabled={!found || !selected.length}>Record return</Button></>}>
      <form onSubmit={lookup} className="flex items-end gap-2">
        <TextField className="flex-1" label="Invoice number" placeholder="e.g. INV-000001" value={invoice} onChange={(e) => setInvoice(e.target.value)} />
        <Button type="submit" variant="secondary" loading={looking}><Search className="h-4 w-4" /> Find</Button>
      </form>
      {found && (
        <div className="mt-5">
          <p className="mb-2 text-sm text-slate-600">{found.sale.invoiceNumber} - {found.sale.customerSnapshot?.name} - {formatDateTime(found.sale.createdAt)} - {formatMoney(found.sale.grandTotal)}</p>
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {found.lines.map((l) => (
              <li key={l.lineIndex} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{l.productName}</p>
                  <p className="text-xs text-slate-500">Sold {l.soldQuantity} - already returned {l.returnedQuantity} - paid {formatMoney(l.lineTotal)}</p>
                </div>
                {l.returnableQuantity > 0 ? (
                  <QuantityStepper size="sm" min={0} max={l.returnableQuantity} value={qty[l.lineIndex] || 0} onChange={(n) => setQty((q) => ({ ...q, [l.lineIndex]: n }))} />
                ) : <span className="text-xs text-slate-400">Fully returned</span>}
              </li>
            ))}
          </ul>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <SelectField label="Reason" value={reason} onChange={(e) => setReason(e.target.value)}>
              {RETURN_REASONS.map((r) => <option key={r}>{r}</option>)}
            </SelectField>
            <label className="mt-7 flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} /> Restock returned items</label>
          </div>
          <p className="mt-3 text-sm text-slate-600">Estimated refund: <strong>{formatMoney(estimate)}</strong> <span className="text-xs text-slate-400">(final amount is calculated by the server from the invoice)</span></p>
        </div>
      )}
    </Modal>
  );
}
