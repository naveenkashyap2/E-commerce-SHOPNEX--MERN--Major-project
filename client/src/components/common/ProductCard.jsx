import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { ShoppingCart } from 'lucide-react';
import ProductImage from './ProductImage';
import { addItem } from '../../features/cart/cartSlice';
import { discountedPrice, formatMoney } from '../../utils/format';

/** Storefront product tile. Quick add is only offered when the product has no size/colour choice. */
export default function ProductCard({ product: p }) {
  const dispatch = useDispatch();
  const out = p.stock <= 0;
  const needsChoice = (p.sizes && p.sizes.length > 0) || (p.colors && p.colors.length > 0);

  const quickAdd = () => {
    dispatch(addItem({
      itemId: p._id,
      quantity: 1,
      product: { productName: p.productName, itemCode: p.itemId, sku: p.sku, sellingPrice: p.sellingPrice, discount: p.discount, stock: p.stock, image: p.images?.[0] },
    }));
    toast.success('Added to cart');
  };

  return (
    <article className="card group flex h-full flex-col overflow-hidden">
      <Link to={`/product/${p._id}`} className="relative block" aria-label={p.productName}>
        <ProductImage src={p.images?.[0]} alt={p.productName} className="h-48 w-full transition group-hover:scale-[1.02]" />
        {p.discount > 0 && !out && <span className="absolute left-2 top-2 rounded bg-red-600 px-2 py-0.5 text-xs font-semibold text-white">{p.discount}% OFF</span>}
        {out && <span className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm font-semibold text-slate-700">Out of stock</span>}
      </Link>
      <div className="flex flex-1 flex-col p-3">
        <p className="text-xs text-slate-500">{p.category?.categoryName || p.brand}</p>
        <Link to={`/product/${p._id}`} className="line-clamp-2 text-sm font-medium text-slate-900 hover:text-brand-700">{p.productName}</Link>
        <div className="mt-auto flex items-end justify-between pt-3">
          <div>
            <span className="text-base font-semibold text-slate-900">{formatMoney(discountedPrice(p))}</span>
            {p.discount > 0 && <span className="ml-1.5 text-xs text-slate-400 line-through">{formatMoney(p.sellingPrice)}</span>}
          </div>
          {needsChoice ? (
            <Link to={`/product/${p._id}`} className="btn btn-secondary btn-sm">Options</Link>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" disabled={out} onClick={quickAdd} aria-label={`Add ${p.productName} to cart`}><ShoppingCart className="h-4 w-4" /></button>
          )}
        </div>
      </div>
    </article>
  );
}
