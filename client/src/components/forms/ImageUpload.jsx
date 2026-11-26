import { useEffect, useMemo, useRef } from 'react';
import toast from 'react-hot-toast';
import { ImagePlus, X } from 'lucide-react';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX = 5 * 1024 * 1024;

/**
 * files: File[] (new uploads), existing: string[] (already stored urls)
 * Validates type and size in the browser; the server validates again.
 */
export default function ImageUpload({ label = 'Images', files = [], onFiles, existing = [], onExisting, multiple = false, max = 5 }) {
  const input = useRef(null);
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);
  const total = files.length + existing.length;

  const pick = (e) => {
    const chosen = Array.from(e.target.files || []);
    e.target.value = '';
    const good = [];
    for (const f of chosen) {
      if (!TYPES.includes(f.type)) toast.error(`${f.name}: only JPEG, PNG or WebP images are allowed`);
      else if (f.size > MAX) toast.error(`${f.name}: image must be 5MB or smaller`);
      else good.push(f);
    }
    if (!good.length) return;
    const room = max - existing.length;
    onFiles(multiple ? [...files, ...good].slice(0, room) : good.slice(0, 1));
  };

  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex flex-wrap gap-3">
        {existing.map((url) => (
          <div key={url} className="relative h-20 w-20">
            <img src={url} alt="" className="h-full w-full rounded-lg border border-slate-200 object-cover" />
            {onExisting && (
              <button type="button" onClick={() => onExisting(existing.filter((u) => u !== url))} className="absolute -right-2 -top-2 rounded-full bg-red-600 p-0.5 text-white" aria-label="Remove image">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
        {previews.map((url, i) => (
          <div key={url} className="relative h-20 w-20">
            <img src={url} alt="" className="h-full w-full rounded-lg border border-brand-300 object-cover" />
            <button type="button" onClick={() => onFiles(files.filter((_, idx) => idx !== i))} className="absolute -right-2 -top-2 rounded-full bg-red-600 p-0.5 text-white" aria-label="Remove image">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {(multiple ? total < max : total === 0) && (
          <button type="button" onClick={() => input.current?.click()} className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-slate-300 text-xs text-slate-500 hover:border-brand-500 hover:text-brand-700">
            <ImagePlus className="h-5 w-5" />
            Add
          </button>
        )}
      </div>
      <input ref={input} type="file" accept={TYPES.join(',')} multiple={multiple} className="hidden" onChange={pick} />
      <p className="mt-1 text-xs text-slate-500">JPEG, PNG or WebP, up to 5MB each.</p>
    </div>
  );
}
