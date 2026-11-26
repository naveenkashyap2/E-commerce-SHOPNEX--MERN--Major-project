import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Minus, Plus, Search, ShoppingCart, Trash2, UserPlus, X } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import ProductImage from '../../components/common/ProductImage';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Spinner from '../../components/ui/Spinner';
import Button from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import CustomerFormModal from '../../components/modals/CustomerFormModal';
import InvoiceModal from '../../components/modals/InvoiceModal';
import useAsync from '../../hooks/useAsync';
import useDebounce from '../../hooks/useDebounce';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { productService } from '../../services/productService';
import { salesService } from '../../services/salesService';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import { discountedPrice, formatMoney, uuid } from '../../utils/format';
import { PAYMENT_LABELS } from '../../utils/constants';

export default function PosPage() {
  useDocumentTitle('Counter billing');
  const counter = useAsync(() => salesService.myCounter(), []);
  const pos = useAsync(() => salesService.posSettings(), []);

  const [search, setSearch] = useState('');
  const q = useDebounce(search, 350);
  const products = useAsync(() => productService.list({ q, limit: 12, stock: 'in', sort: 'name' }), [q]);

  const [cart, setCart] = useState([]); // [{ item, quantity }]
  const [customer, setCustomer] = useState(null);
  const [mobile, setMobile] = useState('');
  const [matches, setMatches] = useState([]);
  const [newCustomer, setNewCustomer] = useState(false);
  const [coupon, setCoupon] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [manual, setManual] = useState('');
  const [method, setMethod] = useState('');
  const [txn, setTxn] = useState('');
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState('');
  const [previewing, setPreviewing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  const settings = pos.data?.settings;
  const methods = settings?.paymentMethods || [];
  const activeMethod = method || methods[0] || '';
  const maxManual = settings?.maxSellerDiscountPercent ?? 0;

  // Server-side pricing preview. Nothing is calculated in the browser.
  const lines = useMemo(() => cart.map((c) => ({ itemId: c.item._id, quantity: c.quantity })), [cart]);
  const manualNum = manual === '' ? 0 : Number(manual);
  const previewKey = JSON.stringify({ lines, appliedCoupon, manualNum, c: customer?._id });
  const debouncedKey = useDebounce(previewKey, 300);
  useEffect(() => {
    if (!lines.length) {
      setPreview(null);
      setPreviewError('');
      return undefined;
    }
    let live = true;
    setPreviewing(true);
    salesService
      .previewPos({ customerId: customer?._id, items: lines, couponCode: appliedCoupon || undefined, manualDiscountPercent: manualNum || undefined })
      .then((r) => { if (live) { setPreview(r); setPreviewError(''); } })
      .catch((err) => { if (live) { setPreview(null); setPreviewError(getErrorMessage(err)); } })
      .finally(() => { if (live) setPreviewing(false); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedKey]);

  // One idempotency key per distinct bill: a double click or retry re-sends the same key,
  // while any change to the bill creates a new one.
  const idemRef = useRef({ sig: '', key: uuid() });
  const billSig = JSON.stringify({ lines, appliedCoupon, manualNum, c: customer?._id, activeMethod, txn });
  if (idemRef.current.sig !== billSig) idemRef.current = { sig: billSig, key: uuid() };

  const add = (item) => {
    setCart((c) => {
      const found = c.find((l) => l.item._id === item._id);
      if (found) return c.map((l) => (l.item._id === item._id ? { ...l, quantity: Math.min(item.stock, l.quantity + 1) } : l));
      return [...c, { item, quantity: 1 }];
    });
  };
  const setQty = (id, qty) => setCart((c) => c.map((l) => (l.item._id === id ? { ...l, quantity: Math.max(1, Math.min(l.item.stock, qty)) } : l)));
  const remove = (id) => setCart((c) => c.filter((l) => l.item._id !== id));

  const findCustomer = async (e) => {
    e.preventDefault();
    if (!mobile.trim()) return;
    try {
      const res = await adminService.customers({ q: mobile.trim(), limit: 5 });
      setMatches(res.items);
      if (res.items.length === 0) toast('No customer found - add a new one.', { icon: 'ℹ️' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const applyCoupon = () => {
    setAppliedCoupon(coupon.trim().toUpperCase());
    if (!coupon.trim()) setPreviewError('');
  };

  const generate = async () => {
    if (!customer) return toast.error('Select or add a customer first');
    if (!cart.length) return toast.error('Add at least one product');
    if (!activeMethod) return toast.error('Choose a payment method');
    setBusy(true);
    try {
      const res = await salesService.createPos(
        {
          customerId: customer._id,
          items: lines,
          payment: { method: activeMethod, transactionReference: txn.trim() || undefined },
          couponCode: appliedCoupon || undefined,
          manualDiscountPercent: manualNum || undefined,
        },
        idemRef.current.key
      );
      toast.success(res.duplicate ? 'This bill was already generated' : 'Bill generated');
      setDone({ saleId: res.sale._id, number: res.sale.invoiceNumber });
      setCart([]);
      setCoupon('');
      setAppliedCoupon('');
      setManual('');
      setTxn('');
      setCustomer(null);
      setMobile('');
      setMatches([]);
      products.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      products.reload();
    } finally {
      setBusy(false);
    }
  };

  if (counter.loading && !counter.data) return <Spinner />;
  if (counter.error) return <div className="card"><ErrorState message={counter.error} onRetry={counter.reload} /></div>;
  if (!counter.data?.counter) {
    return (
      <>
        <PageHeader title="Counter billing" />
        <div className="card"><EmptyState title="No counter assigned" text="Ask an admin to assign you to a counter before you can generate bills." /></div>
      </>
    );
  }
  const c = counter.data.counter;
  const totals = preview?.totals;

  return (
    <>
      <PageHeader title="Counter billing" subtitle={`${c.counterName} (${c.counterCode})${c.location ? ` - ${c.location}` : ''}`} actions={<Link to="/seller/sales" className="btn btn-secondary">My sales</Link>} />
      <div className="grid gap-5 xl:grid-cols-5">
        {/* Products */}
        <section className="xl:col-span-3">
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input className="input pl-9" placeholder="Search product name, item ID or SKU" aria-label="Search products" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {products.error && !products.data ? <div className="card"><ErrorState message={products.error} onRetry={products.reload} /></div> : products.loading && !products.data ? <Spinner /> : (
            (products.data?.items || []).length === 0 ? <div className="card"><EmptyState title="No products in stock match your search" /></div> : (
              <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {products.data.items.map((p) => {
                  const inCart = cart.find((l) => l.item._id === p._id)?.quantity || 0;
                  return (
                    <li key={p._id}>
                      <button type="button" onClick={() => add(p)} disabled={inCart >= p.stock} className="card flex h-full w-full flex-col p-3 text-left transition hover:border-brand-400 disabled:opacity-50">
                        <ProductImage src={p.images?.[0]} alt={p.productName} className="mb-2 h-24 w-full" />
                        <p className="line-clamp-2 text-sm font-medium text-slate-900">{p.productName}</p>
                        <p className="text-xs text-slate-500">{p.itemId}</p>
                        <div className="mt-auto flex items-center justify-between pt-2">
                          <span className="text-sm font-semibold">{formatMoney(discountedPrice(p))}</span>
                          <Badge tone={p.stock <= p.minimumStock ? 'amber' : 'slate'}>{p.stock} left</Badge>
                        </div>
                        {inCart > 0 && <span className="mt-1 text-xs font-medium text-brand-700">{inCart} in bill</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )
          )}
        </section>

        {/* Bill */}
        <section className="space-y-4 xl:col-span-2">
          <div className="card p-4">
            <h2 className="mb-2 text-sm font-semibold text-slate-900">Customer</h2>
            {customer ? (
              <div className="flex items-center justify-between rounded-lg bg-brand-50 px-3 py-2 text-sm">
                <div><p className="font-medium text-slate-900">{customer.name}</p><p className="text-xs text-slate-600">{customer.mobile} - {customer.customerCode}</p></div>
                <Button variant="ghost" size="sm" onClick={() => setCustomer(null)} aria-label="Change customer"><X className="h-4 w-4" /></Button>
              </div>
            ) : (
              <>
                <form onSubmit={findCustomer} className="flex gap-2">
                  <input className="input" inputMode="numeric" placeholder="Mobile number or name" aria-label="Find customer" value={mobile} onChange={(e) => setMobile(e.target.value)} />
                  <Button type="submit" variant="secondary">Find</Button>
                  <Button type="button" variant="secondary" onClick={() => setNewCustomer(true)} aria-label="Add new customer"><UserPlus className="h-4 w-4" /></Button>
                </form>
                {matches.length > 0 && (
                  <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {matches.map((m) => (
                      <li key={m._id}><button type="button" className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50" onClick={() => { setCustomer(m); setMatches([]); }}><span>{m.name}</span><span className="text-xs text-slate-500">{m.mobile}</span></button></li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>

          <div className="card">
            <h2 className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-900"><ShoppingCart className="h-4 w-4" /> Bill ({cart.reduce((a, l) => a + l.quantity, 0)} items)</h2>
            {cart.length === 0 ? <EmptyState title="Bill is empty" text="Tap a product to add it." /> : (
              <ul className="divide-y divide-slate-100">
                {cart.map((l) => {
                  const pl = preview?.lines.find((x) => x.itemId === l.item._id);
                  return (
                    <li key={l.item._id} className="flex items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">{l.item.productName}</p>
                        <p className="text-xs text-slate-500">{pl ? `${formatMoney(pl.unitPrice)} each` : formatMoney(discountedPrice(l.item))}</p>
                      </div>
                      <div className="inline-flex items-center rounded-lg border border-slate-300">
                        <button type="button" className="flex h-7 w-7 items-center justify-center hover:bg-slate-50" onClick={() => (l.quantity > 1 ? setQty(l.item._id, l.quantity - 1) : remove(l.item._id))} aria-label={`Decrease ${l.item.productName}`}><Minus className="h-3.5 w-3.5" /></button>
                        <span className="w-8 text-center text-sm" aria-label="Quantity">{l.quantity}</span>
                        <button type="button" className="flex h-7 w-7 items-center justify-center hover:bg-slate-50 disabled:opacity-40" disabled={l.quantity >= l.item.stock} onClick={() => setQty(l.item._id, l.quantity + 1)} aria-label={`Increase ${l.item.productName}`}><Plus className="h-3.5 w-3.5" /></button>
                      </div>
                      <span className="w-20 text-right text-sm font-medium">{pl ? formatMoney(pl.total) : '-'}</span>
                      <button type="button" onClick={() => remove(l.item._id)} aria-label={`Remove ${l.item.productName}`} className="text-slate-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {cart.length > 0 && (
            <div className="card space-y-4 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                {settings?.allowCouponsOnPOS && (
                  <div>
                    <label className="label" htmlFor="pos-coupon">Coupon</label>
                    <div className="flex gap-2">
                      <input id="pos-coupon" className="input uppercase" value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="SAVE10" />
                      <Button variant="secondary" onClick={applyCoupon}>Apply</Button>
                    </div>
                  </div>
                )}
                <div>
                  <label className="label" htmlFor="pos-manual">Extra discount (%)</label>
                  <input id="pos-manual" type="number" min="0" max={maxManual} step="0.5" className="input" value={manual} onChange={(e) => setManual(e.target.value)} placeholder={`Up to ${maxManual}%`} />
                </div>
              </div>

              {previewError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{previewError}</p>}

              <dl className={`space-y-1 text-sm ${previewing ? 'opacity-60' : ''}`}>
                <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{totals ? formatMoney(totals.subtotal) : '-'}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Discount{preview?.coupon ? ` (${preview.coupon.couponCode})` : ''}</dt><dd>{totals ? `-${formatMoney(totals.discount)}` : '-'}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Tax</dt><dd>{totals ? formatMoney(totals.tax) : '-'}</dd></div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-lg font-semibold"><dt>Total</dt><dd>{totals ? formatMoney(totals.grandTotal) : '-'}</dd></div>
              </dl>

              <fieldset>
                <legend className="label">Payment method</legend>
                <div className="flex flex-wrap gap-2">
                  {methods.map((m) => (
                    <label key={m} className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-medium ${activeMethod === m ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-300 text-slate-600'}`}>
                      <input type="radio" name="pos-method" className="sr-only" checked={activeMethod === m} onChange={() => setMethod(m)} />
                      {PAYMENT_LABELS[m] || m}
                    </label>
                  ))}
                </div>
              </fieldset>
              {activeMethod && activeMethod !== 'CASH' && (
                <div>
                  <label className="label" htmlFor="pos-txn">Transaction reference (optional)</label>
                  <input id="pos-txn" className="input" value={txn} onChange={(e) => setTxn(e.target.value)} />
                </div>
              )}
              <Button className="w-full" size="lg" onClick={generate} loading={busy} disabled={!customer || !totals || Boolean(previewError) || previewing}>Generate bill{totals ? ` - ${formatMoney(totals.grandTotal)}` : ''}</Button>
              {!customer && <p className="text-center text-xs text-slate-500">Select a customer to continue.</p>}
            </div>
          )}
        </section>
      </div>

      {newCustomer && <CustomerFormModal initialMobile={/^\d+$/.test(mobile) ? mobile : ''} onClose={() => setNewCustomer(false)} onSaved={(cu) => { setCustomer(cu); setNewCustomer(false); }} onExisting={(cu) => { setCustomer(cu); setNewCustomer(false); }} />}
      {done && (
        <InvoiceModal
          saleId={done.saleId}
          onClose={() => setDone(null)}
          footer={<Button onClick={() => setDone(null)}>Start new bill</Button>}
        />
      )}
    </>
  );
}
