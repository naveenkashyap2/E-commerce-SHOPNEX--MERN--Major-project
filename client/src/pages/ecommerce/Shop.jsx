import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import ProductCard from '../../components/common/ProductCard';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Pagination from '../../components/ui/Pagination';
import Button from '../../components/ui/Button';
import { SkeletonCards } from '../../components/ui/Skeleton';
import useAsync from '../../hooks/useAsync';
import useDebounce from '../../hooks/useDebounce';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { productService } from '../../services/productService';
import { fromPaise, toPaise } from '../../utils/format';

const SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'name', label: 'Name' },
];
const LIMIT = 12;

const toggle = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export default function Shop() {
  const { code } = useParams();
  const [sp, setSp] = useSearchParams();
  const urlQ = sp.get('q') || '';
  const [q, setQ] = useState(urlQ);
  const [category, setCategory] = useState('');
  const [brands, setBrands] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [colors, setColors] = useState([]);
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const [sort, setSort] = useState('newest');
  const [inStock, setInStock] = useState(false);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const dq = useDebounce(q, 400);

  // keep the box in sync when the header search navigates here
  useEffect(() => { setQ(urlQ); setPage(1); }, [urlQ]);
  useEffect(() => { setPage(1); }, [code]);

  const cats = useAsync(() => productService.categories({ limit: 100 }), []);
  const facets = useAsync(() => productService.facets(), []);
  const activeCat = (cats.data?.items || []).find((c) => c.categoryCode === code);
  useDocumentTitle(activeCat ? activeCat.categoryName : 'Shop');

  const params = useMemo(() => {
    const p = { page, limit: LIMIT, sort };
    if (dq) p.q = dq;
    if (code) p.categoryCode = code;
    else if (category) p.category = category;
    if (brands.length) p.brand = brands;
    if (sizes.length) p.size = sizes;
    if (colors.length) p.color = colors;
    if (min !== '') p.minPrice = toPaise(min);
    if (max !== '') p.maxPrice = toPaise(max);
    if (inStock) p.stock = 'in';
    return p;
  }, [page, sort, dq, code, category, brands, sizes, colors, min, max, inStock]);

  const list = useAsync(() => productService.list(params), [JSON.stringify(params)]);

  const reset = () => { setQ(''); setCategory(''); setBrands([]); setSizes([]); setColors([]); setMin(''); setMax(''); setInStock(false); setPage(1); if (urlQ) setSp({}); };
  const change = (fn) => (v) => { fn(v); setPage(1); };
  const f = facets.data;

  const Check = ({ label, checked, onChange }) => (
    <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-700" checked={checked} onChange={onChange} /> {label}</label>
  );

  const Filters = (
    <div className="space-y-5">
      <div><label className="label" htmlFor="shop-q">Search</label><input id="shop-q" className="input" value={q} onChange={(e) => change(setQ)(e.target.value)} placeholder="Name, brand..." /></div>
      {!code && (
        <div>
          <label className="label" htmlFor="shop-cat">Category</label>
          <select id="shop-cat" className="input" value={category} onChange={(e) => change(setCategory)(e.target.value)}>
            <option value="">All categories</option>
            {(cats.data?.items || []).map((c) => <option key={c._id} value={c._id}>{c.categoryName}</option>)}
          </select>
        </div>
      )}
      <div>
        <p className="label">Price (Rs)</p>
        <div className="flex items-center gap-2">
          <input type="number" min="0" className="input" placeholder={f ? String(Math.floor(fromPaise(f.price.min))) : 'Min'} aria-label="Minimum price" value={min} onChange={(e) => change(setMin)(e.target.value)} />
          <span className="text-slate-400">-</span>
          <input type="number" min="0" className="input" placeholder={f ? String(Math.ceil(fromPaise(f.price.max))) : 'Max'} aria-label="Maximum price" value={max} onChange={(e) => change(setMax)(e.target.value)} />
        </div>
      </div>
      {f && f.brands.length > 0 && <fieldset><legend className="label">Brand</legend><div className="space-y-1.5">{f.brands.map((b) => <Check key={b} label={b} checked={brands.includes(b)} onChange={() => change(setBrands)(toggle(brands, b))} />)}</div></fieldset>}
      {f && f.sizes.length > 0 && <fieldset><legend className="label">Size</legend><div className="flex flex-wrap gap-2">{f.sizes.map((s) => <button key={s} type="button" aria-pressed={sizes.includes(s)} onClick={() => change(setSizes)(toggle(sizes, s))} className={`rounded-md border px-2.5 py-1 text-xs font-medium ${sizes.includes(s) ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-300 text-slate-600'}`}>{s}</button>)}</div></fieldset>}
      {f && f.colors.length > 0 && <fieldset><legend className="label">Colour</legend><div className="space-y-1.5">{f.colors.map((c) => <Check key={c} label={c} checked={colors.includes(c)} onChange={() => change(setColors)(toggle(colors, c))} />)}</div></fieldset>}
      <Check label="In stock only" checked={inStock} onChange={() => change(setInStock)(!inStock)} />
      <Button variant="secondary" className="w-full" onClick={reset}>Clear filters</Button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{activeCat ? activeCat.categoryName : 'All products'}</h1>
          {list.data && <p className="text-sm text-slate-500">{list.data.pagination.total} products</p>}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" className="lg:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open}><SlidersHorizontal className="h-4 w-4" /> Filters</Button>
          <select className="input w-auto" aria-label="Sort products" value={sort} onChange={(e) => change(setSort)(e.target.value)}>
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className={`${open ? 'block' : 'hidden'} lg:block`} aria-label="Filters"><div className="card p-4">{Filters}</div></aside>
        <div>
          {list.error && !list.data ? <div className="card"><ErrorState message={list.error} onRetry={list.reload} /></div> : list.loading && !list.data ? <SkeletonCards count={6} className="h-64" /> : list.data.items.length === 0 ? (
            <div className="card"><EmptyState title="No products found" text="Try different filters or search words." action={<Button variant="secondary" onClick={reset}>Clear filters</Button>} /></div>
          ) : (
            <>
              <ul className={`grid grid-cols-2 gap-4 md:grid-cols-3 ${list.loading ? 'opacity-60' : ''}`}>
                {list.data.items.map((p) => <li key={p._id}><ProductCard product={p} /></li>)}
              </ul>
              <div className="mt-6"><Pagination pagination={list.data.pagination} onPage={setPage} /></div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
