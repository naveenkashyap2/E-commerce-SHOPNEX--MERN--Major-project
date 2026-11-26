import Skeleton from '../ui/Skeleton';

const TONES = {
  teal: 'bg-brand-50 text-brand-700',
  amber: 'bg-amber-50 text-amber-700',
  blue: 'bg-sky-50 text-sky-700',
  violet: 'bg-violet-50 text-violet-700',
  red: 'bg-red-50 text-red-700',
  green: 'bg-emerald-50 text-emerald-700',
};

export default function StatCard({ label, value, hint, icon: Icon, tone = 'teal', loading }) {
  return (
    <div className="card flex items-start gap-3 p-4">
      {Icon && (
        <div className={`rounded-lg p-2 ${TONES[tone]}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        {loading ? (
          <Skeleton className="mt-2 h-6 w-24" />
        ) : (
          <p className="mt-1 truncate text-xl font-semibold text-slate-900">{value}</p>
        )}
        {hint && !loading && <p className="mt-0.5 truncate text-xs text-slate-500">{hint}</p>}
      </div>
    </div>
  );
}
