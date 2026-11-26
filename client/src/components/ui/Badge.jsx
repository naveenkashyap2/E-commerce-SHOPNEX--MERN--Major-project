import { titleCase } from '../../utils/format';

const TONES = {
  green: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  red: 'bg-red-50 text-red-700 ring-1 ring-red-200',
  amber: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  blue: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200',
  slate: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  violet: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200',
  teal: 'bg-brand-50 text-brand-700 ring-1 ring-brand-200',
};

const STATUS_TONE = {
  ACTIVE: 'green', INACTIVE: 'slate', ARCHIVED: 'slate',
  PENDING: 'amber', CONFIRMED: 'blue', PROCESSING: 'blue', SHIPPED: 'violet', DELIVERED: 'green', CANCELLED: 'red',
  RETURN_REQUESTED: 'amber', RETURNED: 'slate',
  SUCCESS: 'green', FAILED: 'red', REFUNDED: 'slate', PARTIALLY_REFUNDED: 'amber',
  REQUESTED: 'amber', APPROVED: 'blue', REJECTED: 'red', COMPLETED: 'green', PARTIALLY_RETURNED: 'amber',
  ONLINE: 'violet', COUNTER: 'teal', WALK_IN: 'slate',
  ADMIN: 'violet', SELLER: 'blue', CUSTOMER: 'slate',
  PURCHASE_IN: 'green', RETURN_IN: 'green', ADJUSTMENT_IN: 'blue', SALE_OUT: 'amber', ADJUSTMENT_OUT: 'red',
};

export function Badge({ tone = 'slate', children, className = '' }) {
  return <span className={`badge ${TONES[tone] || TONES.slate} ${className}`}>{children}</span>;
}

export default function StatusBadge({ status, label }) {
  if (!status) return null;
  return <Badge tone={STATUS_TONE[status] || 'slate'}>{label || titleCase(status)}</Badge>;
}
