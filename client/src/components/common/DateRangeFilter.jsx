import { daysAgoInput, toDateInput } from '../../utils/format';

const PRESETS = [
  { label: 'Today', days: 0 },
  { label: '7 days', days: 6 },
  { label: '30 days', days: 29 },
  { label: '1 year', days: 364 },
];

export const defaultRange = (days = 29) => ({ from: daysAgoInput(days), to: toDateInput() });

export default function DateRangeFilter({ value, onChange, showPresets = true }) {
  const active = PRESETS.find((p) => value.from === daysAgoInput(p.days) && value.to === toDateInput());
  return (
    <div className="flex flex-wrap items-center gap-2">
      {showPresets &&
        PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => onChange({ from: daysAgoInput(p.days), to: toDateInput() })}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${active === p ? 'bg-brand-700 text-white' : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'}`}
          >
            {p.label}
          </button>
        ))}
      <input type="date" aria-label="From date" className="input w-auto py-1.5" value={value.from} max={value.to} onChange={(e) => e.target.value && onChange({ ...value, from: e.target.value })} />
      <span className="text-xs text-slate-400">to</span>
      <input type="date" aria-label="To date" className="input w-auto py-1.5" value={value.to} min={value.from} onChange={(e) => e.target.value && onChange({ ...value, to: e.target.value })} />
    </div>
  );
}
