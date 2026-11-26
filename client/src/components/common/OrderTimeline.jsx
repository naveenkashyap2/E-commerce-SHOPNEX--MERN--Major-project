import { Check, X } from 'lucide-react';
import { formatDateTime, titleCase } from '../../utils/format';

const FLOW = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

/** Progress tracker for an order. `history` is the order's statusHistory array. */
export default function OrderTimeline({ status, history = [] }) {
  const at = (s) => {
    const h = [...history].reverse().find((x) => x.status === s);
    return h ? formatDateTime(h.at) : null;
  };
  const off = ['CANCELLED', 'RETURN_REQUESTED', 'RETURNED'].includes(status);
  const reached = FLOW.indexOf(status);

  return (
    <div>
      <ol className="flex items-start" aria-label="Order progress">
        {FLOW.map((s, i) => {
          const done = reached >= i || (off && Boolean(at(s)));
          return (
            <li key={s} className="relative flex flex-1 flex-col items-center text-center">
              {i > 0 && <span className={`absolute right-1/2 top-3.5 h-0.5 w-full ${done ? 'bg-brand-600' : 'bg-slate-200'}`} aria-hidden="true" />}
              <span className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 ${done ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white text-slate-300'}`}>
                {done ? <Check className="h-4 w-4" /> : <span className="h-2 w-2 rounded-full bg-current" />}
              </span>
              <span className={`mt-1.5 text-[11px] font-medium ${done ? 'text-slate-900' : 'text-slate-400'}`}>{titleCase(s)}</span>
              <span className="text-[10px] text-slate-400">{at(s) || ''}</span>
            </li>
          );
        })}
      </ol>
      {off && (
        <p className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          <X className="h-4 w-4" /> {titleCase(status)}{at(status) ? ` on ${at(status)}` : ''}
        </p>
      )}
      {history.length > 0 && (
        <ul className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
          {[...history].reverse().map((h, i) => (
            <li key={i}><span className="font-medium text-slate-700">{titleCase(h.status)}</span> - {formatDateTime(h.at)}{h.note ? ` - ${h.note}` : ''}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
