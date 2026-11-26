import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { orderService } from '../services/orderService';
import { replaceItems, lineKey } from '../features/cart/cartSlice';

const toProduct = (p) => ({
  productName: p.productName,
  itemCode: p.itemId,
  sku: p.sku,
  sellingPrice: p.sellingPrice,
  discount: p.discount,
  stock: p.stock,
  image: p.images && p.images[0],
});

/**
 * For logged-in customers: merge the saved server cart into the local cart once after login,
 * then save the cart (debounced) whenever it changes. Guests keep a localStorage-only cart.
 */
export default function useCartSync() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const items = useSelector((s) => s.cart.items);
  const merged = useRef(false);
  const timer = useRef(null);
  const isCustomer = user && user.role === 'CUSTOMER';

  useEffect(() => {
    if (!isCustomer) {
      merged.current = false;
      return;
    }
    if (merged.current) return;
    merged.current = true;
    orderService
      .getCart()
      .then((server) => {
        const map = new Map(items.map((l) => [lineKey(l), l]));
        server.items.forEach((s) => {
          const key = lineKey(s);
          if (map.has(key)) map.get(key).quantity = Math.max(map.get(key).quantity, s.quantity);
          else map.set(key, { itemId: s.itemId, quantity: s.quantity, size: s.size, color: s.color, product: toProduct(s.product) });
        });
        dispatch(replaceItems([...map.values()].map((l) => ({ ...l }))));
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCustomer]);

  useEffect(() => {
    if (!isCustomer || !merged.current) return undefined;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      orderService.saveCart(items.map(({ itemId, quantity, size, color }) => ({ itemId, quantity, size, color }))).catch(() => {});
    }, 800);
    return () => clearTimeout(timer.current);
  }, [items, isCustomer]);
}
