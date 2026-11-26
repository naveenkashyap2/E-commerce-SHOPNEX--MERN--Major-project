import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, FileText } from 'lucide-react';
import ErrorState from '../../components/common/ErrorState';
import Spinner from '../../components/ui/Spinner';
import StatusBadge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import InvoiceModal from '../../components/modals/InvoiceModal';
import OrderTimeline from '../../components/common/OrderTimeline';
import QuantityStepper from '../../components/common/QuantityStepper';
import { SelectField, TextAreaField } from '../../components/forms/Fields';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { orderService } from '../../services/orderService';
import { getErrorMessage } from '../../services/api';
import { formatDateTime, formatMoney, uuid } from '../../utils/format';
import { PAYMENT_LABELS, RETURN_REASONS } from '../../utils/constants';

export default function OrderDetails() {
  const { id } = useParams();
  const { data, loading, error, reload } = useAsync(() => orderService.get(id), [id]);
  const [invoice, setInvoice] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [returning, setReturning] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const order = data?.order;
  useDocumentTitle(order ? `Order ${order.orderNumber}` : 'Order');

  if (loading && !data) return <div className="py-20"><Spinner /></div>;
  if (error && !data) return <div className="mx-auto max-w-xl px-4 py-16"><ErrorState message={error} onRetry={reload} /></div>;
  if (!order) return null;

  const cancel = async () => {
    setBusy(true);
    try {
      await orderService.cancel(order._id, reason.trim() || undefined);
      toast.success('Your order was cancelled');
      setCancelling(false);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const addr = order.shippingAddressSnapshot;
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link to="/account/orders" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" /> My orders</Link>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-2xl font-bold text-slate-900">Order {order.orderNumber}</h1><p className="text-sm text-slate-500">Placed {formatDateTime(order.createdAt)}</p></div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setInvoice(true)}><FileText className="h-4 w-4" /> Invoice</Button>
          {order.orderStatus === 'DELIVERED' && <Button variant="secondary" onClick={() => setReturning(true)}>Return items</Button>}
          {order.canCancel && <Button variant="danger" onClick={() => setCancelling(true)}>Cancel order</Button>}
        </div>
      </div>

      <section className="card mb-5 p-5"><OrderTimeline status={order.orderStatus} history={order.statusHistory} /></section>

      <div className="grid gap-5 md:grid-cols-3">
        <section className="card md:col-span-2">
          <ul className="divide-y divide-slate-100">
            {order.itemsSnapshot.map((l, i) => (
              <li key={i} className="flex justify-between gap-3 p-4 text-sm">
                <div><p className="font-medium text-slate-900">{l.productName}</p><p className="text-xs text-slate-500">{[l.size, l.color].filter(Boolean).join(' - ')} Qty {l.quantity} x {formatMoney(l.unitPrice)}{l.returnedQuantity ? ` (${l.returnedQuantity} returned)` : ''}</p></div>
                <span className="font-medium">{formatMoney(l.total)}</span>
              </li>
            ))}
          </ul>
          <dl className="ml-auto max-w-xs space-y-1 border-t border-slate-100 p-4 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{formatMoney(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Discount</dt><dd>-{formatMoney(order.discount)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Tax</dt><dd>{formatMoney(order.tax)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Delivery</dt><dd>{formatMoney(order.deliveryCharge)}</dd></div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold"><dt>Total</dt><dd>{formatMoney(order.grandTotal)}</dd></div>
          </dl>
        </section>
        <div className="space-y-5 text-sm">
          <section className="card p-4"><h2 className="mb-1 font-semibold">Payment</h2><p>{PAYMENT_LABELS[order.payment?.method]} <StatusBadge status={order.payment?.status} /></p>
            {data.refunds.map((r) => <p key={r._id} className="mt-1 text-xs text-slate-500">Refund {formatMoney(r.amount)} <StatusBadge status={r.status} /></p>)}</section>
          {addr && <section className="card p-4"><h2 className="mb-1 font-semibold">Delivery address</h2><address className="not-italic text-slate-600">{addr.name}<br />{addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}<br />{addr.city}, {addr.state} {addr.pincode}<br />{addr.mobile}</address></section>}
        </div>
      </div>

      {invoice && <InvoiceModal orderId={order._id} onClose={() => setInvoice(false)} />}
      {cancelling && (
        <Modal title="Cancel this order?" onClose={() => setCancelling(false)} footer={<><Button variant="secondary" onClick={() => setCancelling(false)}>Keep order</Button><Button variant="danger" onClick={cancel} loading={busy}>Cancel order</Button></>}>
          <p className="mb-3 text-sm text-slate-600">You can cancel until the order starts processing. Any payment you made is refunded.</p>
          <TextAreaField label="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
        </Modal>
      )}
      {returning && <ReturnDialog order={order} onClose={() => setReturning(false)} onDone={() => { setReturning(false); reload(); }} />}
    </div>
  );
}

function ReturnDialog({ order, onClose, onDone }) {
  const [qty, setQty] = useState({});
  const [reason, setReason] = useState(RETURN_REASONS[0]);
  const [busy, setBusy] = useState(false);
  const key = useRef(uuid());
  const lines = order.itemsSnapshot.map((l, i) => ({ ...l, lineIndex: i, left: l.quantity - (l.returnedQuantity || 0) }));
  const chosen = lines.filter((l) => qty[l.lineIndex] > 0);

  const submit = async () => {
    if (!order.sale) return toast.error('This order has no invoice to return against');
    setBusy(true);
    try {
      await orderService.createReturn({ saleId: order.sale, items: chosen.map((l) => ({ lineIndex: l.lineIndex, quantity: qty[l.lineIndex] })), reason, restock: true }, key.current);
      toast.success('Return requested. The store will review it.');
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err));
      key.current = uuid();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Return items" onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit} loading={busy} disabled={!chosen.length}>Request return</Button></>}>
      <ul className="mb-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
        {lines.map((l) => (
          <li key={l.lineIndex} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <div className="min-w-0"><p className="truncate font-medium">{l.productName}</p><p className="text-xs text-slate-500">Bought {l.quantity}{l.returnedQuantity ? `, returned ${l.returnedQuantity}` : ''}</p></div>
            {l.left > 0 ? <QuantityStepper size="sm" min={0} max={l.left} value={qty[l.lineIndex] || 0} onChange={(n) => setQty((q) => ({ ...q, [l.lineIndex]: n }))} /> : <span className="text-xs text-slate-400">Returned</span>}
          </li>
        ))}
      </ul>
      <SelectField label="Reason" value={reason} onChange={(e) => setReason(e.target.value)}>{RETURN_REASONS.map((r) => <option key={r}>{r}</option>)}</SelectField>
      <p className="mt-3 text-xs text-slate-500">The refund is calculated from your invoice once the store approves the return.</p>
    </Modal>
  );
}
