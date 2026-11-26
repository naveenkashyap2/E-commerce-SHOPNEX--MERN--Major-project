import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Pagination from '../../components/ui/Pagination';
import StatusBadge from '../../components/ui/Badge';
import { FilterSelect } from '../../components/common/SearchInput';
import { SkeletonCards } from '../../components/ui/Skeleton';
import useListQuery from '../../hooks/useListQuery';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { orderService } from '../../services/orderService';
import { formatDateTime, formatMoney } from '../../utils/format';
import { ORDER_STATUSES } from '../../utils/constants';

export default function MyOrders() {
  useDocumentTitle('My orders');
  const list = useListQuery(orderService.mine, { limit: 8 });
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">My orders</h1>
        <FilterSelect value={list.filters.status || ''} onChange={(v) => list.setFilter('status', v)} placeholder="All orders" options={ORDER_STATUSES} />
      </div>
      {list.error && !list.data ? <div className="card"><ErrorState message={list.error} onRetry={list.reload} /></div> : list.loading && !list.data ? <SkeletonCards count={3} className="h-28" /> : list.items.length === 0 ? (
        <div className="card"><EmptyState icon={Package} title="No orders yet" text="When you place an order it will show up here." action={<Link to="/shop" className="btn btn-primary">Start shopping</Link>} /></div>
      ) : (
        <>
          <ul className="space-y-3">
            {list.items.map((o) => (
              <li key={o._id}>
                <Link to={`/account/orders/${o._id}`} className="card block p-4 transition hover:border-brand-400">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div><p className="font-mono text-sm font-semibold text-slate-900">{o.orderNumber}</p><p className="text-xs text-slate-500">{formatDateTime(o.createdAt)}</p></div>
                    <StatusBadge status={o.orderStatus} />
                  </div>
                  <p className="mt-2 truncate text-sm text-slate-600">{o.itemsSnapshot.map((i) => `${i.productName} x${i.quantity}`).join(', ')}</p>
                  <p className="mt-1 text-sm font-semibold">{formatMoney(o.grandTotal)}</p>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4"><Pagination pagination={list.pagination} onPage={list.setPage} /></div>
        </>
      )}
    </div>
  );
}
