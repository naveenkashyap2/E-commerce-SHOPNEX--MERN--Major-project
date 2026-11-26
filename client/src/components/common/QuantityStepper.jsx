import { Minus, Plus } from 'lucide-react';

export default function QuantityStepper({ value, onChange, min = 1, max = 999, size = 'md' }) {
  const s = size === 'sm' ? 'h-7 w-7' : 'h-9 w-9';
  const set = (n) => onChange(Math.max(min, Math.min(max, n)));
  return (
    <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
      <button type="button" className={`${s} flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40`} onClick={() => set(value - 1)} disabled={value <= min} aria-label="Decrease quantity">
        <Minus className="h-3.5 w-3.5" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(e) => set(parseInt(e.target.value, 10) || min)}
        aria-label="Quantity"
        className={`${size === 'sm' ? 'h-7 w-10 text-xs' : 'h-9 w-12 text-sm'} border-x border-slate-200 text-center [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none`}
      />
      <button type="button" className={`${s} flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40`} onClick={() => set(value + 1)} disabled={value >= max} aria-label="Increase quantity">
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
