import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Trash2, Tag, X } from 'lucide-react';
import ProductImage from '../../components/common/ProductImage';
import QuantityStepper from '../../components/common/QuantityStepper';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/ui/Button';
import useDebounce from '../../hooks/useDebounce';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { clearCart, lineKey, removeItem, selectCartItems, setCoupon, setQuantity, toQuoteItems } from '../../features/cart/cartSlice';
import { selectUser } from '../../features/auth/authSlice';
import { orderService } from '../../services/orderService';
import { getErrorMessage } from '../../services/api';
import { discountedPrice, formatMoney } from '../../utils/format';

export default function Cart() {
  useDocumentTitle('Your cart');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const items = useSelector(selectCartItems);
  const couponCode = useSelector((s) => s.cart.couponCode);
  const user = useSelector(selectUser);
  const [code, setCode] = useState(couponCode);
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const payload = useMemo(() => JSON.stringify({ items: toQuoteItems(items), couponCode }), [items, couponCode]);
  const key = useDebounce(payload, 350);

  useEffect(() => {
    const body = JSON.parse(key);
    if (!body.items.length) {
      setQuote(null);
      setError('');
      return undefined;
    }
    let live = true;
    setLoading(true);
    orderService
      .quote({ items: body.items, couponCode: body.couponCode || undefined })
      .then((q) => { if (live) { setQuote(q); setError(''); } })
      .catch((err) => { if (live) { setQuote(null); setError(getErrorMessage(err)); } })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [key]);

  const applyCoupon = (e) => {
    e.preventDefault();
    dispatch(setCoupon(code.trim().toUpperCase()));
  };
  const removeCoupon = () => {
    setCode('');
    dispatch(setCoupon(''));
  };

  const checkout = () => {
    if (!user) navigate('/login', { state: { from: '/checkout' } });
    else if (user.role !== 'CUSTOMER') setError('Please sign in with a customer account to place an order.');
    else navigate('/checkout');
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState title="Your cart is empty" text="Browse the shop and add something you like." action={<Link to="/shop" className="btn btn-primary">Start shopping</Link>} />
      </div>
    );
  }

  const t = quote?.totals;
  const lineFor = (l) => quote?.lines.find((x) => x.itemId === l.itemId && (x.size || '') === (l.size || '') && (x.color || '') === (l.color || ''));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Your cart</h1>
        <Button variant="ghost" size="sm" onClick={() => dispatch(clearCart())}>Clear cart</Button>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <ul className="card divide-y divide-slate-100 lg:col-span-2">
          {items.map((l) => {
            const k = lineKey(l);
            const ql = lineFor(l);
            return (
              <li key={k} className="flex gap-4 p-4">
                <Link to={`/product/${l.itemId}`}><ProductImage src={l.product.image} alt={l.product.productName} className="h-20 w-20" /></Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/product/${l.itemId}`} className="line-clamp-2 text-sm font-medium text-slate-900 hover:text-brand-700">{l.product.productName}</Link>
                  <p className="text-xs text-slate-500">{[l.size && `Size ${l.size}`, l.color].filter(Boolean).join(' - ') || l.product.itemCode}</p>
                  <p className="mt-1 text-sm text-slate-700">{formatMoney(ql ? ql.unitPrice : discountedPrice(l.product))}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <QuantityStepper size="sm" value={l.quantity} max={l.product.stock || 999} onChange={(n) => dispatch(setQuantity({ key: k, quantity: n }))} />
                    <button type="button" onClick={() => dispatch(removeItem(k))} className="flex items-center gap-1 text-xs text-slate-500 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /> Remove</button>
                  </div>
                </div>
                <p className="text-sm font-semibold text-slate-900">{ql ? formatMoney(ql.total) : ''}</p>
              </li>
            );
          })}
        </ul>

        <aside className="card h-fit space-y-4 p-5">
          <h2 className="text-sm font-semibold text-slate-900">Order summary</h2>
          {couponCode ? (
            <div className="flex items-center justify-between rounded-lg bg-brand-50 px-3 py-2 text-sm"><span className="flex items-center gap-2 font-medium text-brand-800"><Tag className="h-4 w-4" /> {couponCode}</span><button type="button" onClick={removeCoupon} aria-label="Remove coupon"><X className="h-4 w-4 text-slate-500" /></button></div>
          ) : (
            <form onSubmit={applyCoupon} className="flex gap-2">
              <input className="input uppercase" placeholder="Coupon code" aria-label="Coupon code" value={code} onChange={(e) => setCode(e.target.value)} />
              <Button type="submit" variant="secondary" disabled={!code.trim()}>Apply</Button>
            </form>
          )}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
          <dl className={`space-y-1.5 text-sm ${loading ? 'opacity-60' : ''}`}>
            <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{t ? formatMoney(t.subtotal) : '-'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Discount</dt><dd className="text-emerald-700">{t ? `-${formatMoney(t.discount)}` : '-'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Tax</dt><dd>{t ? formatMoney(t.tax) : '-'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Delivery</dt><dd>{t ? (t.deliveryCharge ? formatMoney(t.deliveryCharge) : 'Free') : '-'}</dd></div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold"><dt>Total</dt><dd>{t ? formatMoney(t.grandTotal) : '-'}</dd></div>
          </dl>
          <Button className="w-full" onClick={checkout} disabled={!quote || loading}>{user ? 'Proceed to checkout' : 'Sign in to checkout'}</Button>
          <p className="text-center text-xs text-slate-400">Prices, stock and offers are confirmed by the store when you order.</p>
        </aside>
      </div>
    </div>
  );
}
