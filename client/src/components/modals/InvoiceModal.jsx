import { useState } from 'react';
import toast from 'react-hot-toast';
import { Download, Printer } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Spinner from '../ui/Spinner';
import ErrorState from '../common/ErrorState';
import StatusBadge from '../ui/Badge';
import useAsync from '../../hooks/useAsync';
import { salesService } from '../../services/salesService';
import { orderService } from '../../services/orderService';
import { getErrorMessage } from '../../services/api';
import { formatDateTime, formatMoney } from '../../utils/format';
import { PAYMENT_LABELS } from '../../utils/constants';

/** Shows the stored (immutable) invoice. Pass saleId for counter/online sales, or orderId for an online order. */
export default function InvoiceModal({ saleId, orderId, onClose, footer }) {
  const [downloading, setDownloading] = useState(false);
  const { data, loading, error, reload } = useAsync(
    () => (orderId ? orderService.invoice(orderId) : salesService.invoice(saleId)),
    [saleId, orderId]
  );
  const inv = data?.invoice;

  const download = async () => {
    setDownloading(true);
    try {
      if (orderId) await salesService.orderInvoicePdf(orderId, inv?.invoiceNumber);
      else await salesService.invoicePdf(saleId, inv?.invoiceNumber);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not download the invoice'));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      title={inv ? `Invoice ${inv.invoiceNumber}` : 'Invoice'}
      size="lg"
      onClose={onClose}
      footer={
        <>
          {footer}
          <Button variant="secondary" onClick={() => window.print()} disabled={!inv}>
            <Printer className="h-4 w-4" /> Print
          </Button>
          <Button onClick={download} loading={downloading} disabled={!inv}>
            <Download className="h-4 w-4" /> Download PDF
          </Button>
        </>
      }
    >
      {loading && <Spinner label="Loading invoice..." />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {inv && <InvoiceView inv={inv} />}
    </Modal>
  );
}

export function InvoiceView({ inv }) {
  const store = inv.storeSnapshot || {};
  const cust = inv.customerSnapshot || {};
  const t = inv.totalsSnapshot;
  const ship = inv.shippingAddressSnapshot;
  const custAddress = [cust.address, cust.city, cust.state, cust.pincode].filter(Boolean).join(', ');

  return (
    <article className="text-sm text-slate-700">
      <header className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row">
        <div className="flex gap-3">
          {store.storeLogo && <img src={store.storeLogo} alt="" className="h-12 w-12 rounded object-contain" />}
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{store.storeName}</h3>
            {store.address && <p className="max-w-xs text-xs text-slate-500">{store.address}</p>}
            <p className="text-xs text-slate-500">{[store.phone, store.email].filter(Boolean).join('  |  ')}</p>
            {store.gstin && <p className="text-xs text-slate-500">GSTIN: {store.gstin}</p>}
          </div>
        </div>
        <dl className="space-y-0.5 text-xs sm:text-right">
          <div><dt className="inline text-slate-500">Invoice No: </dt><dd className="inline font-semibold text-slate-900">{inv.invoiceNumber}</dd></div>
          <div><dt className="inline text-slate-500">Date: </dt><dd className="inline">{formatDateTime(inv.issuedAt)}</dd></div>
          <div><dt className="inline text-slate-500">Type: </dt><dd className="inline">{inv.saleType === 'ONLINE' ? 'Online order' : 'Counter sale'}</dd></div>
          {inv.orderNumber && <div><dt className="inline text-slate-500">Order No: </dt><dd className="inline">{inv.orderNumber}</dd></div>}
          <div>
            <dt className="inline text-slate-500">Payment: </dt>
            <dd className="inline">{PAYMENT_LABELS[inv.paymentMethod] || inv.paymentMethod}</dd>{' '}
            <StatusBadge status={inv.paymentStatus} />
          </div>
          {inv.saleStatus && inv.saleStatus !== 'COMPLETED' && <div><StatusBadge status={inv.saleStatus} /></div>}
        </dl>
      </header>

      <section className="grid gap-4 py-4 sm:grid-cols-3">
        <div>
          <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Bill to</h4>
          <p className="font-medium text-slate-900">{cust.name}</p>
          <p className="text-xs">{cust.mobile}</p>
          {cust.email && <p className="text-xs">{cust.email}</p>}
          {custAddress && <p className="text-xs text-slate-500">{custAddress}</p>}
        </div>
        {ship && ship.line1 && (
          <div>
            <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Deliver to</h4>
            <p className="font-medium text-slate-900">{ship.name}</p>
            <p className="text-xs">{ship.mobile}</p>
            <p className="text-xs text-slate-500">{[ship.line1, ship.line2, ship.city, ship.state, ship.pincode].filter(Boolean).join(', ')}</p>
          </div>
        )}
        {inv.sellerSnapshot?.name && (
          <div>
            <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Served by</h4>
            <p className="font-medium text-slate-900">{inv.sellerSnapshot.name}</p>
            {inv.counterSnapshot?.counterName && (
              <p className="text-xs">{inv.counterSnapshot.counterName} ({inv.counterSnapshot.counterCode})</p>
            )}
          </div>
        )}
      </section>

      <div className="overflow-x-auto">
        <table className="min-w-full text-xs">
          <thead>
            <tr className="border-y border-slate-200 bg-slate-50 text-left text-slate-500">
              <th className="px-2 py-2 font-semibold">#</th>
              <th className="px-2 py-2 font-semibold">Product</th>
              <th className="px-2 py-2 font-semibold">Item ID</th>
              <th className="px-2 py-2 font-semibold">SKU</th>
              <th className="px-2 py-2 text-right font-semibold">Qty</th>
              <th className="px-2 py-2 text-right font-semibold">Unit price</th>
              <th className="px-2 py-2 text-right font-semibold">Discount</th>
              <th className="px-2 py-2 text-right font-semibold">Tax</th>
              <th className="px-2 py-2 text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {inv.itemsSnapshot.map((l, i) => (
              <tr key={`${l.item}-${i}`}>
                <td className="px-2 py-2">{i + 1}</td>
                <td className="px-2 py-2 font-medium text-slate-900">
                  {l.productName}
                  {(l.size || l.color) && <span className="block font-normal text-slate-500">{[l.size && `Size ${l.size}`, l.color].filter(Boolean).join(', ')}</span>}
                </td>
                <td className="px-2 py-2">{l.itemId}</td>
                <td className="px-2 py-2">{l.sku}</td>
                <td className="px-2 py-2 text-right">{l.quantity}</td>
                <td className="px-2 py-2 text-right">{formatMoney(l.unitPrice)}</td>
                <td className="px-2 py-2 text-right">{formatMoney(l.discount)}</td>
                <td className="px-2 py-2 text-right">{formatMoney(l.tax)}</td>
                <td className="px-2 py-2 text-right font-medium text-slate-900">{formatMoney(l.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <dl className="ml-auto mt-4 w-full max-w-xs space-y-1 text-sm">
        <Row label="Subtotal" value={formatMoney(t.subtotal)} />
        <Row label="Total discount" value={`- ${formatMoney(t.discount)}`} />
        <Row label="Tax" value={formatMoney(t.tax)} />
        <Row label="Delivery charges" value={formatMoney(t.deliveryCharge)} />
        <div className="flex justify-between border-t border-slate-300 pt-2 text-base font-semibold text-slate-900">
          <dt>Grand total</dt>
          <dd>{formatMoney(t.grandTotal)}</dd>
        </div>
        <Row label="Amount paid" value={formatMoney(inv.amountPaid)} />
        <Row label="Amount due" value={formatMoney(inv.amountDue)} strong />
      </dl>

      {store.returnPolicy && <p className="mt-6 text-xs text-slate-500">Return policy: {store.returnPolicy}</p>}
    </article>
  );
}

function Row({ label, value, strong }) {
  return (
    <div className={`flex justify-between ${strong ? 'font-semibold text-slate-900' : ''}`}>
      <dt className="text-slate-500">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
