import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import SearchInput, { FilterSelect } from '../../components/common/SearchInput';
import DataTable from '../../components/tables/DataTable';
import StatusBadge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import useListQuery from '../../hooks/useListQuery';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { orderService } from '../../services/orderService';
import { formatDateTime, formatMoney } from '../../utils/format';
import { ORDER_STATUSES, PAYMENT_LABELS } from '../../utils/constants';

export default function AdminOrders() {
  useDocumentTitle('Online orders');
  const navigate = useNavigate();
  const list = useListQuery(orderService.list);

  const columns = [
    { key: 'orderNumber', header: 'Order', render: (o) => <span className="font-mono text-xs font-semibold">{o.orderNumber}</span> },
    { key: 'createdAt', header: 'Placed', render: (o) => formatDateTime(o.createdAt) },
    { key: 'customer', header: 'Customer', render: (o) => (<div><p className="font-medium text-slate-900">{o.customerSnapshot?.name}</p><p className="text-xs text-slate-500">{o.shippingAddressSnapshot?.city}</p></div>) },
    { key: 'items', header: 'Items', align: 'right', render: (o) => o.itemsSnapshot.reduce((a, l) => a + l.quantity, 0) },
    { key: 'grandTotal', header: 'Total', align: 'right', render: (o) => <span className="font-semibold">{formatMoney(o.grandTotal)}</span> },
    { key: 'payment', header: 'Payment', render: (o) => (<div><p className="text-xs text-slate-500">{PAYMENT_LABELS[o.payment?.method] || o.payment?.method}</p><StatusBadge status={o.payment?.status} /></div>) },
    { key: 'orderStatus', header: 'Status', render: (o) => <StatusBadge status={o.orderStatus} /> },
    { key: 'actions', header: '', align: 'right', render: (o) => <Button variant="secondary" size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/admin/orders/${o._id}`); }}>Manage</Button> },
  ];

  return (
    <>
      <PageHeader title="Online orders" subtitle="Move orders through fulfilment, or cancel them before they ship" />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <SearchInput className="sm:w-72" value={list.q} onChange={list.search} placeholder="Order no., customer name or mobile" />
        <FilterSelect value={list.filters.status || ''} onChange={(v) => list.setFilter('status', v)} placeholder="All order statuses" options={ORDER_STATUSES} />
        <FilterSelect value={list.filters.paymentStatus || ''} onChange={(v) => list.setFilter('paymentStatus', v)} placeholder="All payment statuses" options={['PENDING', 'SUCCESS', 'FAILED', 'PARTIALLY_REFUNDED', 'REFUNDED']} />
        <FilterSelect value={list.filters.paymentMethod || ''} onChange={(v) => list.setFilter('paymentMethod', v)} placeholder="All methods" options={['COD', 'UPI', 'RAZORPAY'].map((m) => ({ value: m, label: PAYMENT_LABELS[m] }))} />
      </div>
      <DataTable columns={columns} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onPage={list.setPage} onRowClick={(o) => navigate(`/admin/orders/${o._id}`)} emptyTitle="No orders yet" emptyText="Orders placed from the storefront appear here." />
    </>
  );
}
