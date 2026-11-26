import { useState } from 'react';
import toast from 'react-hot-toast';
import { Eye, Pencil, Plus, Power } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import SearchInput, { FilterSelect } from '../../components/common/SearchInput';
import DataTable from '../../components/tables/DataTable';
import StatusBadge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import StatCard from '../../components/common/StatCard';
import CustomerFormModal from '../../components/modals/CustomerFormModal';
import InvoiceModal from '../../components/modals/InvoiceModal';
import ErrorState from '../../components/common/ErrorState';
import Spinner from '../../components/ui/Spinner';
import useAsync from '../../hooks/useAsync';
import useListQuery from '../../hooks/useListQuery';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import { formatDate, formatDateTime, formatMoney } from '../../utils/format';
import { IndianRupee, Receipt, ShoppingBag } from 'lucide-react';

export default function Customers() {
  useDocumentTitle('Customers');
  const list = useListQuery(adminService.customers);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);

  const toggle = async (c) => {
    try {
      await adminService.setCustomerStatus(c._id, c.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
      toast.success(`Customer ${c.status === 'ACTIVE' ? 'deactivated' : 'activated'}`);
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const columns = [
    { key: 'customerCode', header: 'ID', render: (c) => <span className="font-mono text-xs font-semibold">{c.customerCode}</span> },
    { key: 'name', header: 'Customer', render: (c) => (<div><p className="font-medium text-slate-900">{c.name}</p><p className="text-xs text-slate-500">{c.email || '-'}</p></div>) },
    { key: 'mobile', header: 'Mobile' },
    { key: 'city', header: 'City', render: (c) => c.city || '-' },
    { key: 'customerType', header: 'Type', render: (c) => <StatusBadge status={c.customerType} /> },
    { key: 'totalOrders', header: 'Purchases', align: 'right' },
    { key: 'totalSpending', header: 'Total spent', align: 'right', render: (c) => formatMoney(c.totalSpending) },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    {
      key: 'actions', header: '', align: 'right',
      render: (c) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" onClick={() => setViewing(c)} aria-label={`View ${c.name}`}><Eye className="h-4 w-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => toggle(c)} aria-label={c.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}><Power className="h-4 w-4" /></Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Customers" subtitle="Walk-in and online customers" actions={<Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add customer</Button>} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <SearchInput className="sm:w-72" value={list.q} onChange={list.search} placeholder="Search name, mobile or customer ID" />
        <FilterSelect value={list.filters.type || ''} onChange={(v) => list.setFilter('type', v)} placeholder="All types" options={[{ value: 'WALK_IN', label: 'Walk-in' }, { value: 'ONLINE', label: 'Online' }]} />
        <FilterSelect value={list.filters.status || ''} onChange={(v) => list.setFilter('status', v)} placeholder="All statuses" options={['ACTIVE', 'INACTIVE']} />
      </div>
      <DataTable columns={columns} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onPage={list.setPage} emptyTitle="No customers found" />

      {editing && <CustomerFormModal customer={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); list.reload(); }} />}
      {viewing && <CustomerDetail customer={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}

function CustomerDetail({ customer, onClose }) {
  const [page, setPage] = useState(1);
  const [invoiceFor, setInvoiceFor] = useState(null);
  const { data, loading, error, reload } = useAsync(() => adminService.customerHistory(customer._id, { page, limit: 8 }), [customer._id, page]);

  return (
    <Modal title={`${customer.name} (${customer.customerCode})`} size="lg" onClose={onClose}>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <StatCard label="Total spending" value={data ? formatMoney(data.summary.totalSpending) : '-'} icon={IndianRupee} loading={loading && !data} />
        <StatCard label="Purchases" value={data ? data.summary.totalPurchases : '-'} icon={Receipt} tone="blue" loading={loading && !data} />
        <StatCard label="Online orders" value={data ? data.summary.totalOnlineOrders : '-'} icon={ShoppingBag} tone="violet" loading={loading && !data} />
      </div>
      <dl className="mb-4 grid gap-2 text-sm sm:grid-cols-2">
        <div><dt className="inline text-slate-500">Mobile: </dt><dd className="inline">{customer.mobile}</dd></div>
        <div><dt className="inline text-slate-500">Email: </dt><dd className="inline">{customer.email || '-'}</dd></div>
        <div className="sm:col-span-2"><dt className="inline text-slate-500">Address: </dt><dd className="inline">{[customer.address, customer.city, customer.state, customer.pincode].filter(Boolean).join(', ') || '-'}</dd></div>
        <div><dt className="inline text-slate-500">Customer since: </dt><dd className="inline">{formatDate(customer.createdAt)}</dd></div>
      </dl>
      <h3 className="mb-2 text-sm font-semibold text-slate-900">Purchase history & invoices</h3>
      {loading && !data && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        data.items.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">No purchases yet.</p> : (
          <>
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {data.items.map((s) => (
                <li key={s._id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">{s.invoiceNumber} <StatusBadge status={s.saleType} /></p>
                    <p className="truncate text-xs text-slate-500">{formatDateTime(s.createdAt)} - {s.itemsSnapshot.map((i) => `${i.productName} x${i.quantity}`).join(', ')}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium">{formatMoney(s.grandTotal)}</span>
                    <Button variant="secondary" size="sm" onClick={() => setInvoiceFor(s._id)}>Invoice</Button>
                  </div>
                </li>
              ))}
            </ul>
            {data.pagination.pages > 1 && (
              <div className="mt-3 flex justify-end gap-2">
                <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                <Button variant="secondary" size="sm" disabled={page >= data.pagination.pages} onClick={() => setPage(page + 1)}>Next</Button>
              </div>
            )}
          </>
        )
      )}
      {invoiceFor && <InvoiceModal saleId={invoiceFor} onClose={() => setInvoiceFor(null)} />}
    </Modal>
  );
}
