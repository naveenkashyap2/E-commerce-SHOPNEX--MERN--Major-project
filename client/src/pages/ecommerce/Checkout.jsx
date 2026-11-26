import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import EmptyState from '../../components/common/EmptyState';
import Spinner from '../../components/ui/Spinner';
import Button from '../../components/ui/Button';
import { SelectField, TextField } from '../../components/forms/Fields';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { clearCart, selectCartItems, toQuoteItems } from '../../features/cart/cartSlice';
import { selectStore } from '../../features/products/settingsSlice';
import { selectUser } from '../../features/auth/authSlice';
import { authService } from '../../services/authService';
import { orderService } from '../../services/orderService';
import { getErrorMessage } from '../../services/api';
import { checkoutSchema } from '../../utils/schemas';
import { formatMoney, uuid } from '../../utils/format';
import { INDIAN_STATES, PAYMENT_LABELS } from '../../utils/constants';

function loadRazorpay() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve(window.Razorpay);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(window.Razorpay);
    s.onerror = () => reject(new Error('Could not load the payment window. Check your connection.'));
    document.body.appendChild(s);
    return undefined;
  });
}

export default function Checkout() {
  useDocumentTitle('Checkout');
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const items = useSelector(selectCartItems);
  const couponCode = useSelector((s) => s.cart.couponCode);
  const store = useSelector(selectStore);
  const user = useSelector(selectUser);
  const addresses = useAsync(() => authService.listAddresses(), []);
  const [addressId, setAddressId] = useState('');
  const [method, setMethod] = useState('');
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState('');
  const [saveAddress, setSaveAddress] = useState(true);
  const [busy, setBusy] = useState(false);
  const idemRef = useRef(uuid());

  const methods = store.onlinePaymentMethods?.length ? store.onlinePaymentMethods : ['COD'];
  const activeMethod = method || methods[0];
  const saved = addresses.data?.items || [];
  const useNew = !addressId;

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: yupResolver(checkoutSchema),
    defaultValues: { name: user?.name || '', mobile: user?.mobile || '', email: user?.email || '', line1: '', city: '', state: '', pincode: '' },
  });

  useEffect(() => {
    if (saved.length && addressId === '' && !addresses.loading) setAddressId((saved.find((a) => a.isDefault) || saved[0])._id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addresses.data]);

  const quoteKey = JSON.stringify({ items: toQuoteItems(items), couponCode });
  useEffect(() => {
    if (!items.length) return;
    let live = true;
    orderService.quote({ items: toQuoteItems(items), couponCode: couponCode || undefined })
      .then((q) => { if (live) { setQuote(q); setQuoteError(''); } })
      .catch((err) => { if (live) { setQuote(null); setQuoteError(getErrorMessage(err)); } });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteKey]);

  const t = quote?.totals;
  const canPay = useMemo(() => Boolean(quote) && !quoteError, [quote, quoteError]);

  const finish = (order, note) => {
    dispatch(clearCart());
    if (note) toast(note, { icon: 'ℹ️' });
    navigate(`/order-success/${order._id}`, { replace: true });
  };

  const place = async (shippingValues) => {
    setBusy(true);
    try {
      const body = {
        items: toQuoteItems(items),
        couponCode: couponCode || undefined,
        payment: { method: activeMethod },
        ...(addressId ? { addressId } : { shipping: { name: shippingValues.name, mobile: shippingValues.mobile, email: shippingValues.email || undefined, line1: shippingValues.line1, city: shippingValues.city, state: shippingValues.state, pincode: shippingValues.pincode } }),
      };
      const res = await orderService.place(body, idemRef.current);
      if (!addressId && saveAddress) {
        authService.createAddress({ label: 'Home', ...shippingValues }).catch(() => {});
      }
      if (res.gateway) {
        try {
          const Razorpay = await loadRazorpay();
          const rz = new Razorpay({
            key: res.gateway.keyId,
            amount: res.gateway.amount,
            currency: res.gateway.currency,
            order_id: res.gateway.orderId,
            name: store.storeName,
            description: `Order ${res.order.orderNumber}`,
            prefill: { name: user?.name, email: user?.email, contact: user?.mobile },
            handler: async (r) => {
              try {
                await orderService.verifyPayment({ razorpay_order_id: r.razorpay_order_id, razorpay_payment_id: r.razorpay_payment_id, razorpay_signature: r.razorpay_signature });
                finish(res.order);
              } catch (err) {
                toast.error(getErrorMessage(err));
                finish(res.order, 'Payment could not be verified. Your order is saved and payment is pending.');
              }
            },
            modal: { ondismiss: () => finish(res.order, 'Payment was not completed. Your order is saved and payment is pending.') },
          });
          rz.open();
        } catch (err) {
          toast.error(getErrorMessage(err));
          finish(res.order, 'Payment is pending for this order.');
        }
        return;
      }
      toast.success(res.duplicate ? 'This order was already placed' : 'Order placed');
      finish(res.order);
    } catch (err) {
      toast.error(getErrorMessage(err));
      idemRef.current = uuid(); // a failed attempt creates nothing, so a retry may use a fresh key
    } finally {
      setBusy(false);
    }
  };

  const submit = (values) => place(values);
  const submitSaved = (e) => { e.preventDefault(); place({}); };

  if (items.length === 0) return <div className="mx-auto max-w-3xl px-4 py-16"><EmptyState title="Your cart is empty" action={<Link to="/shop" className="btn btn-primary">Continue shopping</Link>} /></div>;
  if (addresses.loading && !addresses.data) return <div className="py-20"><Spinner /></div>;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-5 text-2xl font-bold text-slate-900">Checkout</h1>
      <form onSubmit={useNew ? handleSubmit(submit) : submitSaved} noValidate className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <section className="card p-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Delivery address</h2>
            {saved.length > 0 && (
              <ul className="mb-4 space-y-2">
                {saved.map((a) => (
                  <li key={a._id}>
                    <label className={`flex cursor-pointer gap-3 rounded-lg border p-3 text-sm ${addressId === a._id ? 'border-brand-600 bg-brand-50' : 'border-slate-200'}`}>
                      <input type="radio" name="address" checked={addressId === a._id} onChange={() => setAddressId(a._id)} className="mt-1" />
                      <span><strong>{a.name}</strong> {a.label && <span className="text-xs text-slate-500">({a.label})</span>}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} {a.pincode}<br />{a.mobile}</span>
                    </label>
                  </li>
                ))}
                <li>
                  <label className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm ${useNew ? 'border-brand-600 bg-brand-50' : 'border-slate-200'}`}>
                    <input type="radio" name="address" checked={useNew} onChange={() => setAddressId('')} /> Use a new address
                  </label>
                </li>
              </ul>
            )}
            {useNew && (
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Full name" required error={errors.name} {...register('name')} />
                <TextField label="Mobile number" required inputMode="numeric" error={errors.mobile} {...register('mobile')} />
                <TextField className="sm:col-span-2" label="Email (for order updates)" type="email" error={errors.email} {...register('email')} />
                <TextField className="sm:col-span-2" label="Address" required error={errors.line1} {...register('line1')} />
                <TextField label="City" required error={errors.city} {...register('city')} />
                <SelectField label="State" required error={errors.state} {...register('state')}>
                  <option value="">Select state</option>
                  {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
                </SelectField>
                <TextField label="Pincode" required inputMode="numeric" maxLength={6} error={errors.pincode} {...register('pincode')} />
                <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2"><input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} /> Save this address for next time</label>
              </div>
            )}
          </section>

          <section className="card p-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Payment method</h2>
            <div className="space-y-2">
              {methods.map((m) => (
                <label key={m} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm ${activeMethod === m ? 'border-brand-600 bg-brand-50' : 'border-slate-200'}`}>
                  <input type="radio" name="method" checked={activeMethod === m} onChange={() => setMethod(m)} />
                  <span><strong>{PAYMENT_LABELS[m] || m}</strong>{m === 'COD' && <span className="block text-xs text-slate-500">Pay in cash when your order arrives</span>}{m === 'UPI' && <span className="block text-xs text-slate-500">Pay by UPI; the store confirms receipt of payment</span>}{m === 'RAZORPAY' && <span className="block text-xs text-slate-500">Pay securely online</span>}</span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className="card h-fit space-y-3 p-5">
          <h2 className="text-sm font-semibold text-slate-900">Order summary ({items.reduce((a, l) => a + l.quantity, 0)} items)</h2>
          <ul className="max-h-56 space-y-1 overflow-y-auto text-sm text-slate-600">
            {(quote?.lines || []).map((l, i) => <li key={i} className="flex justify-between gap-2"><span className="truncate">{l.productName} x{l.quantity}</span><span>{formatMoney(l.total)}</span></li>)}
          </ul>
          {quoteError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{quoteError} <Link to="/cart" className="font-medium underline">Back to cart</Link></p>}
          <dl className="space-y-1.5 border-t border-slate-100 pt-3 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{t ? formatMoney(t.subtotal) : '-'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Discount{quote?.coupon ? ` (${quote.coupon.couponCode})` : ''}</dt><dd>{t ? `-${formatMoney(t.discount)}` : '-'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Tax</dt><dd>{t ? formatMoney(t.tax) : '-'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Delivery</dt><dd>{t ? (t.deliveryCharge ? formatMoney(t.deliveryCharge) : 'Free') : '-'}</dd></div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold"><dt>Total</dt><dd>{t ? formatMoney(t.grandTotal) : '-'}</dd></div>
          </dl>
          <Button type="submit" className="w-full" loading={busy} disabled={!canPay}>Place order{t ? ` - ${formatMoney(t.grandTotal)}` : ''}</Button>
        </aside>
      </form>
    </div>
  );
}
