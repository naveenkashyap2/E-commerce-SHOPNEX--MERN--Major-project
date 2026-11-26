import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import PageHeader from '../../components/common/PageHeader';
import ErrorState from '../../components/common/ErrorState';
import Spinner from '../../components/ui/Spinner';
import Button from '../../components/ui/Button';
import ImageUpload from '../../components/forms/ImageUpload';
import { TextAreaField, TextField } from '../../components/forms/Fields';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import { loadPublicSettings } from '../../features/products/settingsSlice';
import { fromPaise, toPaise } from '../../utils/format';
import { PAYMENT_LABELS } from '../../utils/constants';

const POS_METHODS = ['CASH', 'UPI', 'CARD', 'OTHER'];
const ONLINE_METHODS = ['COD', 'UPI', 'RAZORPAY'];

export default function Settings() {
  useDocumentTitle('Business settings');
  const dispatch = useDispatch();
  const { data, loading, error, reload } = useAsync(() => adminService.settings(), []);
  const [form, setForm] = useState(null);
  const [logo, setLogo] = useState([]);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!data) return;
    const s = data.settings;
    setForm({
      storeName: s.storeName, address: s.address || '', phone: s.phone || '', email: s.email || '', gstin: s.gstin || '', currency: s.currency,
      invoicePrefix: s.invoicePrefix, orderPrefix: s.orderPrefix, taxEnabled: s.taxEnabled,
      lowStockThreshold: s.lowStockThreshold, deliveryCharge: fromPaise(s.deliveryCharge), freeDeliveryThreshold: fromPaise(s.freeDeliveryThreshold),
      returnPolicy: s.returnPolicy || '', returnWindowDays: s.returnWindowDays, maxSellerDiscountPercent: s.maxSellerDiscountPercent,
      allowCouponsOnPOS: s.allowCouponsOnPOS, requireSellerOnCounter: s.requireSellerOnCounter,
      posPaymentMethods: s.paymentMethods.pos, onlinePaymentMethods: s.paymentMethods.online,
    });
  }, [data]);

  if (loading && !form) return <Spinner />;
  if (error && !form) return <div className="card"><ErrorState message={error} onRetry={reload} /></div>;
  if (!form) return null;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const toggleMethod = (key, m) => setForm((f) => ({ ...f, [key]: f[key].includes(m) ? f[key].filter((x) => x !== m) : [...f[key], m] }));

  const validate = () => {
    const e = {};
    if (form.storeName.trim().length < 2) e.storeName = { message: 'Store name is required' };
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) e.email = { message: 'Enter a valid email address' };
    if (!/^[A-Za-z0-9]{2,8}$/.test(form.invoicePrefix)) e.invoicePrefix = { message: '2-8 letters or numbers' };
    if (!/^[A-Za-z0-9]{2,8}$/.test(form.orderPrefix)) e.orderPrefix = { message: '2-8 letters or numbers' };
    ['lowStockThreshold', 'deliveryCharge', 'freeDeliveryThreshold', 'returnWindowDays', 'maxSellerDiscountPercent'].forEach((k) => {
      if (form[k] === '' || Number(form[k]) < 0 || Number.isNaN(Number(form[k]))) e[k] = { message: 'Enter a number of 0 or more' };
    });
    if (Number(form.maxSellerDiscountPercent) > 100) e.maxSellerDiscountPercent = { message: 'Maximum is 100%' };
    if (!form.posPaymentMethods.length) e.posPaymentMethods = { message: 'Enable at least one method' };
    if (!form.onlinePaymentMethods.length) e.onlinePaymentMethods = { message: 'Enable at least one method' };
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async (ev) => {
    ev.preventDefault();
    if (!validate()) {
      toast.error('Please fix the highlighted fields');
      return;
    }
    setBusy(true);
    const fd = new FormData();
    Object.entries({
      storeName: form.storeName.trim(), address: form.address, phone: form.phone, email: form.email, gstin: form.gstin, currency: form.currency,
      invoicePrefix: form.invoicePrefix, orderPrefix: form.orderPrefix, taxEnabled: form.taxEnabled, lowStockThreshold: form.lowStockThreshold,
      deliveryCharge: toPaise(form.deliveryCharge), freeDeliveryThreshold: toPaise(form.freeDeliveryThreshold), returnPolicy: form.returnPolicy,
      returnWindowDays: form.returnWindowDays, maxSellerDiscountPercent: form.maxSellerDiscountPercent, allowCouponsOnPOS: form.allowCouponsOnPOS,
      requireSellerOnCounter: form.requireSellerOnCounter,
    }).forEach(([k, v]) => fd.append(k, v));
    form.posPaymentMethods.forEach((m) => fd.append('posPaymentMethods', m));
    form.onlinePaymentMethods.forEach((m) => fd.append('onlinePaymentMethods', m));
    if (logo[0]) fd.append('storeLogo', logo[0]);
    try {
      await adminService.saveSettings(fd);
      toast.success('Settings saved');
      setLogo([]);
      dispatch(loadPublicSettings());
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const Section = ({ title, children, cols = 'sm:grid-cols-2' }) => (
    <section className="card p-5">
      <h2 className="mb-4 text-sm font-semibold text-slate-900">{title}</h2>
      <div className={`grid gap-4 ${cols}`}>{children}</div>
    </section>
  );
  const Checks = ({ label, keyName, options, error: err }) => (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-3">
        {options.map((m) => (
          <label key={m} className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-700" checked={form[keyName].includes(m)} onChange={() => toggleMethod(keyName, m)} />
            {PAYMENT_LABELS[m]}
          </label>
        ))}
      </div>
      {err && <p className="mt-1 text-xs text-red-600" role="alert">{err.message}</p>}
    </fieldset>
  );
  const razorpayNote = !data.razorpayEnabled && form.onlinePaymentMethods.includes('RAZORPAY');

  return (
    <>
      <PageHeader title="Business settings" subtitle="Store profile, tax, invoices, delivery and payment methods" />
      <form onSubmit={save} className="space-y-5" noValidate>
        <Section title="Store profile">
          <TextField label="Store name" required value={form.storeName} onChange={set('storeName')} error={errors.storeName} name="storeName" />
          <TextField label="GSTIN (optional)" value={form.gstin} onChange={set('gstin')} name="gstin" />
          <TextField label="Contact number" value={form.phone} onChange={set('phone')} name="phone" />
          <TextField label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} name="email" />
          <TextAreaField className="sm:col-span-2" label="Store address" rows={2} value={form.address} onChange={set('address')} name="address" />
          <div className="sm:col-span-2"><ImageUpload label="Store logo" files={logo} onFiles={setLogo} existing={logo.length ? [] : data.settings.storeLogo ? [data.settings.storeLogo] : []} /></div>
        </Section>

        <Section title="Tax, invoices & currency">
          <TextField label="Currency" value={form.currency} disabled name="currency" hint="Amounts are stored in paise (INR)" />
          <label className="mt-6 flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-700" checked={form.taxEnabled} onChange={set('taxEnabled')} /> Charge tax (per-product tax rates)</label>
          <TextField label="Invoice prefix" value={form.invoicePrefix} onChange={set('invoicePrefix')} error={errors.invoicePrefix} name="invoicePrefix" hint="e.g. INV gives INV-000001" />
          <TextField label="Order prefix" value={form.orderPrefix} onChange={set('orderPrefix')} error={errors.orderPrefix} name="orderPrefix" />
        </Section>

        <Section title="Inventory, delivery & returns">
          <TextField label="Low stock threshold" type="number" min="0" value={form.lowStockThreshold} onChange={set('lowStockThreshold')} error={errors.lowStockThreshold} name="lowStockThreshold" />
          <TextField label="Delivery charge (Rs)" type="number" min="0" step="0.01" value={form.deliveryCharge} onChange={set('deliveryCharge')} error={errors.deliveryCharge} name="deliveryCharge" />
          <TextField label="Free delivery above (Rs)" type="number" min="0" step="0.01" value={form.freeDeliveryThreshold} onChange={set('freeDeliveryThreshold')} error={errors.freeDeliveryThreshold} name="freeDeliveryThreshold" hint="0 = delivery is never free" />
          <TextField label="Return window (days)" type="number" min="0" value={form.returnWindowDays} onChange={set('returnWindowDays')} error={errors.returnWindowDays} name="returnWindowDays" hint="Counted from delivery. 0 = no limit" />
          <TextAreaField className="sm:col-span-2" label="Return policy" rows={2} value={form.returnPolicy} onChange={set('returnPolicy')} name="returnPolicy" />
        </Section>

        <Section title="Counter billing rules">
          <TextField label="Max manual discount for sellers (%)" type="number" min="0" max="100" value={form.maxSellerDiscountPercent} onChange={set('maxSellerDiscountPercent')} error={errors.maxSellerDiscountPercent} name="maxSellerDiscountPercent" />
          <div className="space-y-2 pt-6">
            <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-700" checked={form.allowCouponsOnPOS} onChange={set('allowCouponsOnPOS')} /> Allow coupons at the counter</label>
            <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-700" checked={form.requireSellerOnCounter} onChange={set('requireSellerOnCounter')} /> Active counters must have an assigned seller</label>
          </div>
        </Section>

        <Section title="Payment methods">
          <Checks label="Counter (POS)" keyName="posPaymentMethods" options={POS_METHODS} error={errors.posPaymentMethods} />
          <div>
            <Checks label="Online store" keyName="onlinePaymentMethods" options={ONLINE_METHODS} error={errors.onlinePaymentMethods} />
            {razorpayNote && <p className="mt-2 text-xs text-amber-600">Razorpay keys are not configured on the server, so it stays hidden from customers.</p>}
          </div>
        </Section>

        <div className="flex justify-end"><Button type="submit" loading={busy}>Save settings</Button></div>
      </form>
    </>
  );
}
