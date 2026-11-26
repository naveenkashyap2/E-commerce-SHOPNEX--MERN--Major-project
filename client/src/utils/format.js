// The API stores all money as integer paise. These helpers are for DISPLAY and form input only;
// every real calculation is done by the server.
export const toPaise = (rupees) => Math.round((Number(rupees) + Number.EPSILON) * 100);
export const fromPaise = (paise) => Number(paise || 0) / 100;

export const formatMoney = (paise) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    fromPaise(paise)
  );

export const formatMoneyShort = (paise) => {
  const v = fromPaise(paise);
  if (Math.abs(v) >= 10000000) return `₹${(v / 10000000).toFixed(1)}Cr`;
  if (Math.abs(v) >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
  if (Math.abs(v) >= 1000) return `₹${(v / 1000).toFixed(1)}k`;
  return `₹${v.toFixed(0)}`;
};

export const formatNumber = (n) => new Intl.NumberFormat('en-IN').format(Number(n || 0));

const TZ = 'Asia/Kolkata';
export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: TZ }) : '-';
export const formatDateTime = (d) =>
  d
    ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: TZ })
    : '-';

// yyyy-mm-dd in India time (used by <input type="date">)
export const toDateInput = (d = new Date()) => new Date(d).toLocaleDateString('en-CA', { timeZone: TZ });
export const daysAgoInput = (n) => toDateInput(new Date(Date.now() - n * 86400000));

export const titleCase = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

export const discountedPrice = (product) =>
  product ? product.discountedPrice ?? Math.round(product.sellingPrice - (product.sellingPrice * (product.discount || 0)) / 100) : 0;

export const imageUrl = (src) => src || null;

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

export const uuid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
