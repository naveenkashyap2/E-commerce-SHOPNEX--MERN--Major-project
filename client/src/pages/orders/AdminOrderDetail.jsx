import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, FileText, XCircle } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import ErrorState from '../../components/common/ErrorState';
import Spinner from '../../components/ui/Spinner';
import StatusBadge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/modals/ConfirmDialog';
import InvoiceModal from '../../components/modals/InvoiceModal';
import { TextAreaField } from '../../components/forms/Fields';
import OrderTimeline from '../../components/common/OrderTimeline';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { orderService } from '../../services/orderService';
import { getErrorMessage } from '../../services/api';
import { formatDateTime, formatMoney } from '../../utils/format';
import { PAYMENT_LABELS } from '../../utils/constants';

export default function AdminOrderDetail() {
  const { id } = useParams();
  const { data, loading, error, reload } = useAsync(() => orderService.get(id), [id]);
  const [next, setNext] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [invoice, setInvoice] = useState(false);
  const order = data?.order;
  useDocumentTitle(order ? `Order ${order.orderNumber}` : 'Order');

  if (loading && !data) return <Spinner />;
  if (error && !data) return <div className="card"><ErrorState message={error} onRetry={reload} /></div>;
  if (!order) return null;

  const advance = async () => {
    setBusy(true);
    try {
      await orderService.updateStatus(order._id, next);
      toast.success(`Order marked as ${next.toLowerCase()}`);
      setNext(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    setBusy(true);
    try {
      await orderService.cancel(order._id, reason.trim() || undefined);
      toast.success('Order cancelled and stock restored');
      setCancelling(false);
      setReason('');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const addr = order.shippingAddressSnapshot;
  const pay = order.payment || {};

  return (
    <>
      <Link to="/admin/orders" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" /> All orders</Link>
      <PageHeader
        title={`Order ${order.orderNumber}`}
        subtitle={`Placed ${formatDateTime(order.createdAt)}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => setInvoice(true)}><FileText className="h-4 w-4" /> Invoice</Button>
            {order.canCancel && <Button variant="danger" onClick={() => setCancelling(true)}><XCircle className="h-4 w-4" /> Cancel order</Button>}
            {order.nextStatuses.map((s) => <Button key={s} onClick={() => setNext(s)}>Mark {s.toLowerCase()}</Button>)}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <section className="card">
            <header className="border-b border-slate-100 px-4 py-3"><h2 className="text-sm font-semibold">Items</h2></header>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                  <tr><th className="th">Product</th><th className="th text-right">Price</th><th className="th text-right">Qty</th><th className="th text-right">Discount</th><th className="th text-right">Tax</th><th className="th text-right">Total</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {order.itemsSnapshot.map((l, i) => (
                    <tr key={i}>
                      <td className="td"><p className="font-medium text-slate-900">{l.productName}</p><p className="text-xs text-slate-500">{l.itemId}{l.size ? ` - ${l.size}` : ''}{l.color ? ` - ${l.color}` : ''}</p></td>
                      <td className="td text-right">{formatMoney(l.unitPrice)}</td>
                      <td className="td text-right">{l.quantity}</td>
                      <td className="td text-right">{formatMoney(l.discount)}</td>
                      <td className="td text-right">{formatMoney(l.tax)}</td>
                      <td className="td text-right font-medium">{formatMoney(l.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="ml-auto max-w-xs space-y-1 p-4 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{formatMoney(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Discount{order.couponCode ? ` (${order.couponCode})` : ''}</dt><dd>-{formatMoney(order.discount)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Tax</dt><dd>{formatMoney(order.tax)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Delivery</dt><dd>{formatMoney(order.deliveryCharge)}</dd></div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold"><dt>Grand total</dt><dd>{formatMoney(order.grandTotal)}</dd></div>
            </dl>
          </section>

          <section className="card p-4">
            <h2 className="mb-3 text-sm font-semibold">Status history</h2>
            <OrderTimeline status={order.orderStatus} history={order.statusHistory} />
          </section>
        </div>

        <div className="space-y-5">
          <section className="card p-4 text-sm">
            <h2 className="mb-2 text-sm font-semibold">Status</h2>
            <StatusBadge status={order.orderStatus} />
            {order.nextStatuses.length === 0 && !['CANCELLED'].includes(order.orderStatus) && <p className="mt-2 text-xs text-slate-500">No further steps for this order.</p>}
          </section>
          <section className="card p-4 text-sm">
            <h2 className="mb-2 text-sm font-semibold">Customer</h2>
            <p className="font-medium">{order.customerSnapshot?.name}</p>
            <p className="text-slate-500">{order.customerSnapshot?.mobile}</p>
            <p className="text-slate-500">{order.customerSnapshot?.email}</p>
          </section>
          <section className="card p-4 text-sm">
            <h2 className="mb-2 text-sm font-semibold">Shipping address</h2>
            {addr ? (<address className="not-italic text-slate-600"><p className="font-medium text-slate-900">{addr.name}</p><p>{addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}</p><p>{addr.city}, {addr.state} {addr.pincode}</p><p>{addr.mobile}</p></address>) : '-'}
          </section>
          <section className="card p-4 text-sm">
            <h2 className="mb-2 text-sm font-semibold">Payment</h2>
            <p>{PAYMENT_LABELS[pay.method] || pay.method} <StatusBadge status={pay.status} /></p>
            <p className="mt-1 text-slate-500">Paid: {formatMoney(pay.amountPaid)}{pay.paidAt ? ` on ${formatDateTime(pay.paidAt)}` : ''}</p>
            {pay.method === 'COD' && pay.status === 'PENDING' && <p className="mt-2 text-xs text-slate-500">Cash on delivery is marked as paid automatically when the order is delivered.</p>}
            {data.refunds.length > 0 && (
              <div className="mt-3 border-t border-slate-100 pt-3">
                <p className="mb-1 text-xs font-semibold uppercase text-slate-500">Refunds</p>
                {data.refunds.map((r) => (<p key={r._id} className="flex items-center justify-between"><span className="font-mono text-xs">{r.paymentReference}</span><span>{formatMoney(r.amount)} <StatusBadge status={r.status} /></span></p>))}
              </div>
            )}
          </section>
        </div>
      </div>

      {next && <ConfirmDialog loading={busy} title={`Mark order as ${next.toLowerCase()}?`} message={next === 'DELIVERED' && pay.method === 'COD' ? 'The cash-on-delivery payment will be recorded as collected.' : 'The customer is notified of the new status.'} confirmLabel="Update status" onConfirm={advance} onCancel={() => setNext(null)} />}
      {cancelling && (
        <Modal title="Cancel this order" onClose={() => setCancelling(false)} footer={<><Button variant="secondary" onClick={() => setCancelling(false)}>Keep order</Button><Button variant="danger" onClick={cancel} loading={busy}>Cancel order</Button></>}>
          <p className="mb-3 text-sm text-slate-600">Stock is restored. If the customer already paid, a refund record is created for you to confirm.</p>
          <TextAreaField label="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
        </Modal>
      )}
      {invoice && <InvoiceModal orderId={order._id} onClose={() => setInvoice(false)} />}
    </>
  );
}
