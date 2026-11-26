import { Link, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import ErrorState from '../../components/common/ErrorState';
import Spinner from '../../components/ui/Spinner';
import StatusBadge from '../../components/ui/Badge';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { orderService } from '../../services/orderService';
import { formatDateTime, formatMoney } from '../../utils/format';
import { PAYMENT_LABELS } from '../../utils/constants';

export default function OrderSuccess() {
  useDocumentTitle('Order placed');
  const { id } = useParams();
  const { data, loading, error, reload } = useAsync(() => orderService.get(id), [id]);
  if (loading && !data) return <div className="py-20"><Spinner /></div>;
  if (error && !data) return <div className="mx-auto max-w-xl px-4 py-16"><ErrorState message={error} onRetry={reload} /></div>;
  const o = data.order;
  const pending = o.payment?.status === 'PENDING';
  return (
    <div className="mx-auto max-w-xl px-4 py-12 text-center">
      <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" aria-hidden="true" />
      <h1 className="mt-3 text-2xl font-bold text-slate-900">Thank you, your order is placed</h1>
      <p className="mt-1 text-sm text-slate-600">Order <strong>{o.orderNumber}</strong> - {formatDateTime(o.createdAt)}</p>
      <div className="card mt-6 space-y-2 p-5 text-left text-sm">
        <div className="flex justify-between"><span className="text-slate-500">Total</span><strong>{formatMoney(o.grandTotal)}</strong></div>
        <div className="flex justify-between"><span className="text-slate-500">Payment</span><span>{PAYMENT_LABELS[o.payment?.method] || o.payment?.method} <StatusBadge status={o.payment?.status} /></span></div>
        <div className="flex justify-between"><span className="text-slate-500">Order status</span><StatusBadge status={o.orderStatus} /></div>
        {o.shippingAddressSnapshot && <div><span className="text-slate-500">Delivering to</span><p>{o.shippingAddressSnapshot.name}, {o.shippingAddressSnapshot.line1}, {o.shippingAddressSnapshot.city} {o.shippingAddressSnapshot.pincode}</p></div>}
      </div>
      {pending && o.payment?.method === 'COD' && <p className="mt-3 text-xs text-slate-500">Please keep the cash ready. Payment is recorded when your order is delivered.</p>}
      {pending && o.payment?.method !== 'COD' && <p className="mt-3 text-xs text-amber-700">Your payment is still pending confirmation.</p>}
      <div className="mt-6 flex justify-center gap-3">
        <Link to={`/account/orders/${o._id}`} className="btn btn-primary">View order</Link>
        <Link to="/shop" className="btn btn-secondary">Continue shopping</Link>
      </div>
    </div>
  );
}
