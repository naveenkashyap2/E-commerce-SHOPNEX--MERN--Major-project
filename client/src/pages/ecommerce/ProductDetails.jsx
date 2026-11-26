import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { ShoppingCart } from 'lucide-react';
import ProductImage from '../../components/common/ProductImage';
import ProductCard from '../../components/common/ProductCard';
import QuantityStepper from '../../components/common/QuantityStepper';
import ErrorState from '../../components/common/ErrorState';
import Spinner from '../../components/ui/Spinner';
import Button from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { productService } from '../../services/productService';
import { addItem } from '../../features/cart/cartSlice';
import { discountedPrice, formatMoney } from '../../utils/format';

export default function ProductDetails() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(() => productService.get(id), [id]);
  const p = data?.item;
  const related = useAsync(() => (p ? productService.list({ category: p.category?._id, limit: 5 }) : Promise.resolve({ items: [] })), [p?._id]);
  const [qty, setQty] = useState(1);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [img, setImg] = useState(0);
  const [showErr, setShowErr] = useState(false);
  useDocumentTitle(p ? p.productName : 'Product');

  if (loading && !data) return <div className="py-20"><Spinner /></div>;
  if (error && !data) return <div className="mx-auto max-w-3xl px-4 py-16"><ErrorState message={error} onRetry={reload} /><div className="mt-4 text-center"><Link to="/shop" className="text-brand-700 hover:underline">Back to shop</Link></div></div>;
  if (!p) return null;

  const out = p.stock <= 0;
  const sizes = p.sizes || [];
  const colors = p.colors || [];
  const add = () => {
    if ((sizes.length && !size) || (colors.length && !color)) {
      setShowErr(true);
      return false;
    }
    dispatch(addItem({
      itemId: p._id, quantity: qty, size: size || undefined, color: color || undefined,
      product: { productName: p.productName, itemCode: p.itemId, sku: p.sku, sellingPrice: p.sellingPrice, discount: p.discount, stock: p.stock, image: p.images?.[0] },
    }));
    toast.success('Added to cart');
    return true;
  };
  const buyNow = () => { if (add()) navigate('/cart'); };

  const Chips = ({ label, values, value, onChange }) => (
    <fieldset className="mt-4">
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {values.map((v) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={`rounded-md border px-3 py-1.5 text-sm font-medium ${value === v ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-300 text-slate-700 hover:border-slate-400'}`}>{v}</button>
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <nav className="mb-4 text-sm text-slate-500" aria-label="Breadcrumb">
        <Link to="/shop" className="hover:text-slate-800">Shop</Link> / {p.category && <><Link to={`/category/${p.category.categoryCode}`} className="hover:text-slate-800">{p.category.categoryName}</Link> / </>}<span className="text-slate-800">{p.productName}</span>
      </nav>
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <ProductImage src={p.images?.[img]} alt={p.productName} className="h-80 w-full sm:h-[28rem]" />
          {p.images?.length > 1 && (
            <ul className="mt-3 flex gap-2">
              {p.images.map((src, i) => (
                <li key={src}><button type="button" onClick={() => setImg(i)} aria-label={`Show image ${i + 1}`} aria-pressed={img === i} className={`overflow-hidden rounded-lg border-2 ${img === i ? 'border-brand-600' : 'border-transparent'}`}><ProductImage src={src} alt="" className="h-16 w-16" /></button></li>
              ))}
            </ul>
          )}
        </div>
        <div>
          {p.brand && <p className="text-sm font-medium text-brand-700">{p.brand}</p>}
          <h1 className="text-2xl font-bold text-slate-900">{p.productName}</h1>
          <p className="mt-1 text-xs text-slate-500">Item {p.itemId} - SKU {p.sku}</p>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-slate-900">{formatMoney(discountedPrice(p))}</span>
            {p.discount > 0 && <><span className="text-lg text-slate-400 line-through">{formatMoney(p.sellingPrice)}</span><Badge tone="red">{p.discount}% off</Badge></>}
          </div>
          <p className="mt-1 text-xs text-slate-500">{p.taxRate > 0 ? `Includes ${p.taxRate}% tax in the final bill` : 'No tax'}</p>
          <p className="mt-3">{out ? <Badge tone="red">Out of stock</Badge> : p.stock <= p.minimumStock ? <Badge tone="amber">Only {p.stock} left</Badge> : <Badge tone="green">In stock</Badge>}</p>
          {p.description && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">{p.description}</p>}
          {sizes.length > 0 && <Chips label="Size" values={sizes} value={size} onChange={setSize} />}
          {colors.length > 0 && <Chips label="Colour" values={colors} value={color} onChange={setColor} />}
          {showErr && <p className="mt-2 text-sm text-red-600" role="alert">Please choose {sizes.length && !size ? 'a size' : 'a colour'} first.</p>}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <QuantityStepper value={qty} onChange={setQty} max={Math.max(1, p.stock)} />
            <Button onClick={add} disabled={out}><ShoppingCart className="h-4 w-4" /> Add to cart</Button>
            <Button variant="secondary" onClick={buyNow} disabled={out}>Buy now</Button>
          </div>
        </div>
      </div>
      {related.data && related.data.items.filter((r) => r._id !== p._id).length > 0 && (
        <section className="mt-12" aria-labelledby="rel-h">
          <h2 id="rel-h" className="mb-3 text-lg font-semibold text-slate-900">You may also like</h2>
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.data.items.filter((r) => r._id !== p._id).slice(0, 4).map((r) => <li key={r._id}><ProductCard product={r} /></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
