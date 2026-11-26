// import { ImageOff } from 'lucide-react';

// export default function ProductImage({ src, alt = '', className = 'h-12 w-12' }) {
//   if (!src) {
//     return (
//       <div className={`flex shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-300 ${className}`} aria-hidden="true">
//         <ImageOff className="h-1/2 w-1/2" />
//       </div>
//     );
//   }
//   return <img src={src} alt={alt} loading="lazy" className={`shrink-0 rounded-lg object-cover ${className}`} />;
// }

// export function Avatar({ name = '', src, className = 'h-9 w-9' }) {
//   if (src) return <img src={src} alt={name} className={`rounded-full object-cover ${className}`} />;
//   const letters = name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
//   return (
//     <div className={`flex items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-800 ${className}`} aria-hidden="true">
//       {letters || '?'}
//     </div>
//   );
// }




//-------------------------------------------


import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';

export default function ProductImage({ src, alt = '', className = 'h-12 w-12' }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div className={`flex shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-300 ${className}`} aria-hidden="true">
        <ImageOff className="h-1/2 w-1/2" />
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={`shrink-0 rounded-lg object-cover ${className}`} />;
}

export function Avatar({ name = '', src, className = 'h-9 w-9' }) {
  if (src) return <img src={src} alt={name} className={`rounded-full object-cover ${className}`} />;
  const letters = name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
  return (
    <div className={`flex items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-800 ${className}`} aria-hidden="true">
      {letters || '?'}
    </div>
  );
}
