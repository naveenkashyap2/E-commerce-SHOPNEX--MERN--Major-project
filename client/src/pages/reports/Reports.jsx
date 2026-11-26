import { useState } from 'react';
import toast from 'react-hot-toast';
import { Download } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import ErrorState from '../../components/common/ErrorState';
import DateRangeFilter, { defaultRange } from '../../components/common/DateRangeFilter';
import DataTable from '../../components/tables/DataTable';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/Badge';
import { AmountAreaChart, AmountBarChart, ChartCard, DonutChart } from '../../components/charts/Charts';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import { formatMoney, formatNumber } from '../../utils/format';
import { MOVEMENT_TYPES, PAYMENT_LABELS } from '../../utils/constants';

const TABS = [
  { id: 'sales', label: 'Sales' },
  { id: 'products', label: 'Products' },
  { id: 'customers', label: 'Customers' },
  { id: 'sellers', label: 'Sellers' },
  { id: 'counters', label: 'Counters' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'payments', label: 'Payments' },
];
const PERIODS = ['daily', 'weekly', 'monthly', 'yearly'];

// DataTable needs a unique _id per row; report rows are aggregates without one
const rowsOf = (arr, extra = {}) => (arr || []).map((r, i) => ({ _id: String(r.id || r.itemId || r.period || r.method || r.status || r.type || r.mobile || i) + i, ...r, ...extra }));

export default function Reports() {
  useDocumentTitle('Reports');
  const [tab, setTab] = useState('sales');
  const [range, setRange] = useState(defaultRange(29));
  const [period, setPeriod] = useState('daily');
  const [saleType, setSaleType] = useState('');
  const [exporting, setExporting] = useState(false);

  const params = { ...range, ...(tab === 'sales' ? { period, ...(saleType ? { saleType } : {}) } : {}) };
  const { data, loading, error, reload } = useAsync(() => adminService.report(tab, params), [tab, range.from, range.to, period, saleType]);
  // never show the previous tab's data under the new tab's layout
  const ready = data && !loading;

  const exportCsv = async () => {
    setExporting(true);
    try {
      await adminService.reportCsv(tab, params);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <PageHeader title="Reports" subtitle="Computed on the server from stored invoices and payments" actions={<Button variant="secondary" onClick={exportCsv} loading={exporting}><Download className="h-4 w-4" /> Export CSV</Button>} />

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} type="button" onClick={() => setTab(t.id)} className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium ${tab === t.id ? 'border-brand-700 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <DateRangeFilter value={range} onChange={setRange} />
        {tab === 'sales' && (
          <div className="flex flex-wrap gap-2">
            <select aria-label="Period" className="input w-auto py-1.5" value={period} onChange={(e) => setPeriod(e.target.value)}>
              {PERIODS.map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}
            </select>
            <select aria-label="Sale type" className="input w-auto py-1.5" value={saleType} onChange={(e) => setSaleType(e.target.value)}>
              <option value="">Online + counter</option>
              <option value="COUNTER">Counter only</option>
              <option value="ONLINE">Online only</option>
            </select>
          </div>
        )}
      </div>

      {error && !ready ? (
        <div className="card"><ErrorState message={error} onRetry={reload} /></div>
      ) : (
        <>
          {tab === 'sales' && <SalesReport data={ready ? data : null} />}
          {tab === 'products' && <ProductsReport data={ready ? data : null} />}
          {tab === 'customers' && <CustomersReport data={ready ? data : null} />}
          {(tab === 'sellers' || tab === 'counters') && <StaffReport kind={tab} data={ready ? data : null} />}
          {tab === 'inventory' && <InventoryReport data={ready ? data : null} />}
          {tab === 'payments' && <PaymentsReport data={ready ? data : null} />}
          {ready && data.definitions && (
            <details className="mt-6 text-xs text-slate-500">
              <summary className="cursor-pointer font-medium">How revenue is defined</summary>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {Object.entries(data.definitions).map(([k, v]) => <li key={k}><strong>{k}</strong>: {v}</li>)}
              </ul>
            </details>
          )}
        </>
      )}
    </>
  );
}

const Skel = ({ n = 4 }) => <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: n }, (_, i) => <StatCard key={i} loading label="" value="" />)}</div>;

function SalesReport({ data }) {
  if (!data) return <Skel />;
  const s = data.summary;
  const rows = rowsOf(data.series);
  const columns = [
    { key: 'period', header: 'Period' },
    { key: 'orders', header: 'Bills', align: 'right' },
    { key: 'grossSales', header: 'Gross sales', align: 'right', render: (r) => formatMoney(r.grossSales) },
    { key: 'discount', header: 'Discounts', align: 'right', render: (r) => formatMoney(r.discount) },
    { key: 'tax', header: 'Tax', align: 'right', render: (r) => formatMoney(r.tax) },
    { key: 'paidRevenue', header: 'Paid revenue', align: 'right', render: (r) => formatMoney(r.paidRevenue) },
  ];
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Bills" value={formatNumber(s.orders)} />
        <StatCard label="Gross sales" value={formatMoney(s.grossSales)} tone="violet" />
        <StatCard label="Paid revenue" value={formatMoney(s.paidRevenue)} tone="green" />
        <StatCard label="Tax collected" value={formatMoney(s.tax)} tone="blue" />
      </div>
      <div className="mt-5">
        <ChartCard title="Gross vs paid" empty={rows.length === 0}>
          <AmountAreaChart data={rows} xKey="period" series={[{ key: 'grossSales', name: 'Gross sales' }, { key: 'paidRevenue', name: 'Paid revenue' }]} />
        </ChartCard>
      </div>
      <div className="mt-5"><DataTable columns={columns} rows={rows} emptyTitle="No sales in this period" /></div>
    </>
  );
}

function ProductsReport({ data }) {
  if (!data) return <Skel n={2} />;
  const cols = [
    { key: 'itemId', header: 'Item ID' },
    { key: 'productName', header: 'Product' },
    { key: 'category', header: 'Category', render: (r) => r.category || '-' },
    { key: 'quantity', header: 'Units sold', align: 'right' },
    { key: 'revenue', header: 'Revenue', align: 'right', render: (r) => formatMoney(r.revenue) },
    { key: 'stock', header: 'Stock', align: 'right' },
  ];
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Best selling" subtitle="Units sold" empty={data.bestSelling.length === 0}>
          <AmountBarChart layout="vertical" money={false} data={data.bestSelling} xKey="productName" series={[{ key: 'quantity', name: 'Units sold' }]} />
        </ChartCard>
        <ChartCard title="Category-wise sales" subtitle="Revenue" empty={data.categorySales.length === 0}>
          <DonutChart data={data.categorySales} nameKey="category" valueKey="revenue" />
        </ChartCard>
      </div>
      <h3 className="mb-2 mt-6 text-sm font-semibold text-slate-900">Least selling products</h3>
      <DataTable columns={cols} rows={rowsOf(data.leastSelling)} />
      <h3 className="mb-2 mt-6 text-sm font-semibold text-slate-900">Product-wise revenue</h3>
      <DataTable columns={cols} rows={rowsOf(data.productRevenue)} />
    </>
  );
}

function CustomersReport({ data }) {
  if (!data) return <Skel n={3} />;
  const columns = [
    { key: 'customer', header: 'Customer' },
    { key: 'mobile', header: 'Mobile' },
    { key: 'purchases', header: 'Purchases', align: 'right' },
    { key: 'spent', header: 'Spent', align: 'right', render: (r) => formatMoney(r.spent) },
  ];
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Total customers" value={formatNumber(data.summary.totalCustomers)} />
        <StatCard label="New in this period" value={formatNumber(data.summary.newCustomers)} tone="green" />
        <StatCard label="Repeat customers" value={formatNumber(data.summary.repeatCustomers)} tone="violet" />
      </div>
      <h3 className="mb-2 mt-6 text-sm font-semibold text-slate-900">Customer-wise spending</h3>
      <DataTable columns={columns} rows={rowsOf(data.spending)} emptyTitle="No purchases in this period" />
    </>
  );
}

function StaffReport({ kind, data }) {
  if (!data) return <Skel n={2} />;
  const rows = rowsOf(kind === 'sellers' ? data.sellers : data.counters);
  const label = kind === 'sellers' ? 'Seller' : 'Counter';
  const columns = [
    { key: 'name', header: label, render: (r) => (<div><p className="font-medium text-slate-900">{r.name}</p><p className="text-xs text-slate-500">{r.code}</p></div>) },
    { key: 'sales', header: 'Bills', align: 'right' },
    { key: 'grossSales', header: 'Gross sales', align: 'right', render: (r) => formatMoney(r.grossSales) },
    { key: 'revenue', header: 'Paid revenue', align: 'right', render: (r) => formatMoney(r.revenue) },
    { key: 'discount', header: 'Discounts', align: 'right', render: (r) => formatMoney(r.discount) },
    { key: 'averageBill', header: 'Avg bill', align: 'right', render: (r) => formatMoney(r.averageBill) },
    { key: 'share', header: 'Share', align: 'right', render: (r) => `${r.share}%` },
  ];
  return (
    <>
      <ChartCard title={`${label}-wise sales`} subtitle="Gross sales in the selected range" empty={rows.length === 0}>
        <AmountBarChart layout="vertical" data={rows} xKey="name" series={[{ key: 'grossSales', name: 'Gross sales' }]} />
      </ChartCard>
      <div className="mt-5"><DataTable columns={columns} rows={rows} emptyTitle="No counter sales in this period" /></div>
    </>
  );
}

function InventoryReport({ data }) {
  if (!data) return <Skel n={3} />;
  const stockCols = [
    { key: 'itemId', header: 'Item ID' },
    { key: 'productName', header: 'Product' },
    { key: 'category', header: 'Category', render: (r) => r.category || '-' },
    { key: 'stock', header: 'Stock', align: 'right' },
    { key: 'minimumStock', header: 'Min', align: 'right' },
    { key: 'purchasePrice', header: 'Cost', align: 'right', render: (r) => formatMoney(r.purchasePrice) },
    { key: 'stockValue', header: 'Stock value', align: 'right', render: (r) => formatMoney(r.stockValue) },
  ];
  const moveCols = [
    { key: 'type', header: 'Movement', render: (r) => <StatusBadge status={r.type} /> },
    { key: 'movements', header: 'Entries', align: 'right' },
    { key: 'units', header: 'Units', align: 'right' },
  ];
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Units in stock" value={formatNumber(data.valuation.totalUnits)} />
        <StatCard label="Stock value (cost)" value={formatMoney(data.valuation.costValue)} tone="violet" />
        <StatCard label="Stock value (retail)" value={formatMoney(data.valuation.retailValue)} tone="green" />
      </div>
      <h3 className="mb-2 mt-6 text-sm font-semibold text-slate-900">Low-stock products ({data.lowStock.length})</h3>
      <DataTable columns={stockCols.filter((c) => ['itemId', 'productName', 'stock', 'minimumStock'].includes(c.key))} rows={rowsOf(data.lowStock)} emptyTitle="No low-stock products" emptyText="All products are above their minimum level." />
      <h3 className="mb-2 mt-6 text-sm font-semibold text-slate-900">Stock movement in range</h3>
      <DataTable columns={moveCols} rows={rowsOf(data.movement.filter((m) => MOVEMENT_TYPES.includes(m.type)))} emptyTitle="No movements in this period" />
      <h3 className="mb-2 mt-6 text-sm font-semibold text-slate-900">Stock valuation</h3>
      <DataTable columns={stockCols} rows={rowsOf(data.stock)} />
    </>
  );
}

function PaymentsReport({ data }) {
  if (!data) return <Skel n={6} />;
  const f = data.financial;
  const columns = [
    { key: 'method', header: 'Method', render: (r) => PAYMENT_LABELS[r.method] || r.method },
    { key: 'count', header: 'Sales', align: 'right' },
    { key: 'amount', header: 'Billed', align: 'right', render: (r) => formatMoney(r.amount) },
    { key: 'collected', header: 'Collected', align: 'right', render: (r) => formatMoney(r.collected) },
  ];
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Gross sales" value={formatMoney(f.grossSales)} tone="violet" />
        <StatCard label="Paid revenue" value={formatMoney(f.totalRevenue)} tone="green" />
        <StatCard label="Discounts given" value={formatMoney(f.totalDiscounts)} tone="amber" />
        <StatCard label="Tax" value={formatMoney(f.totalTax)} tone="blue" />
        <StatCard label="Refunds paid" value={formatMoney(f.totalRefunds)} tone="red" />
        <StatCard label="Net revenue" value={formatMoney(f.netRevenue)} />
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <ChartCard title="By payment method" empty={data.byMethod.length === 0}>
          <DonutChart data={data.byMethod.map((r) => ({ ...r, name: PAYMENT_LABELS[r.method] || r.method }))} nameKey="name" valueKey="amount" />
        </ChartCard>
        <ChartCard title="By payment status" empty={data.byStatus.length === 0}>
          <DonutChart data={data.byStatus.map((r) => ({ ...r, name: r.status }))} nameKey="name" valueKey="amount" />
        </ChartCard>
      </div>
      <div className="mt-5"><DataTable columns={columns} rows={rowsOf(data.byMethod)} emptyTitle="No payments in this period" /></div>
    </>
  );
}
