import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, Boxes, Clock, CreditCard, IndianRupee, Layers, RotateCcw, Receipt, ShoppingBag, Store, TrendingUp, UserCog, Users,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/ui/Badge';
import DateRangeFilter, { defaultRange } from '../../components/common/DateRangeFilter';
import { AmountAreaChart, AmountBarChart, ChartCard, DonutChart } from '../../components/charts/Charts';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { adminService } from '../../services/adminService';
import { formatDateTime, formatMoney, formatNumber } from '../../utils/format';
import { PAYMENT_LABELS } from '../../utils/constants';

const PERIODS = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

export default function Dashboard() {
  useDocumentTitle('Dashboard');
  const [range, setRange] = useState(defaultRange(29));
  const [period, setPeriod] = useState('daily');
  const { data, loading, error, reload } = useAsync(() => adminService.report('dashboard', { ...range, period }), [range.from, range.to, period]);

  const c = data?.cards;
  const ch = data?.charts;
  const cards = [
    { label: 'Total sales', value: c && formatNumber(c.totalSales.count), hint: c && formatMoney(c.totalSales.amount), icon: Receipt, tone: 'teal' },
    { label: "Today's sales", value: c && formatMoney(c.todaySales.amount), hint: c && `${c.todaySales.count} bills`, icon: TrendingUp, tone: 'green' },
    { label: 'Total revenue (net)', value: c && formatMoney(c.totalRevenue), hint: 'Paid sales minus refunds', icon: IndianRupee, tone: 'violet' },
    { label: 'Products', value: c && formatNumber(c.totalProducts), icon: Boxes, tone: 'blue' },
    { label: 'Categories', value: c && formatNumber(c.totalCategories), icon: Layers, tone: 'blue' },
    { label: 'Customers', value: c && formatNumber(c.totalCustomers), icon: Users, tone: 'teal' },
    { label: 'Sellers', value: c && formatNumber(c.totalSellers), icon: UserCog, tone: 'teal' },
    { label: 'Online orders', value: c && formatNumber(c.totalOrders), icon: ShoppingBag, tone: 'violet' },
    { label: 'Pending orders', value: c && formatNumber(c.pendingOrders), icon: Clock, tone: 'amber' },
    { label: 'Counters', value: c && formatNumber(c.totalCounters), icon: Store, tone: 'blue' },
    { label: 'Low stock', value: c && formatNumber(c.lowStockProducts), icon: AlertTriangle, tone: 'red' },
    { label: 'Returns', value: c && formatNumber(c.totalReturns), icon: RotateCcw, tone: 'amber' },
  ];

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Live overview of your store, from the database" />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <DateRangeFilter value={range} onChange={setRange} />
        <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5" role="group" aria-label="Chart period">
          {PERIODS.map((p) => (
            <button key={p.value} type="button" onClick={() => setPeriod(p.value)} aria-pressed={period === p.value} className={`rounded-md px-3 py-1 text-xs font-medium ${period === p.value ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {error && !data ? (
        <div className="card"><ErrorState message={error} onRetry={reload} /></div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {cards.map((card) => <StatCard key={card.label} {...card} loading={loading && !data} />)}
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            <ChartCard className="lg:col-span-2" title="Sales" subtitle={`${PERIODS.find((p) => p.value === period).label} gross sales in the selected range`} loading={loading && !data} empty={ch && ch.sales.length === 0}>
              <AmountAreaChart data={ch?.sales || []} series={[{ key: 'amount', name: 'Sales amount' }]} />
            </ChartCard>
            <ChartCard title="Online vs counter" subtitle="Selected range" loading={loading && !data} empty={ch && ch.onlineVsCounter.length === 0}>
              <DonutChart data={(ch?.onlineVsCounter || []).map((r) => ({ ...r, name: r.type === 'ONLINE' ? 'Online' : 'Counter' }))} nameKey="name" valueKey="amount" />
            </ChartCard>
            <ChartCard title="Monthly revenue" subtitle="Last 12 months, paid sales" loading={loading && !data} empty={ch && ch.monthlyRevenue.length === 0}>
              <AmountBarChart data={ch?.monthlyRevenue || []} series={[{ key: 'revenue', name: 'Revenue' }]} />
            </ChartCard>
            <ChartCard title="Yearly revenue" subtitle="All time, paid sales" loading={loading && !data} empty={ch && ch.yearlyRevenue.length === 0}>
              <AmountBarChart data={ch?.yearlyRevenue || []} series={[{ key: 'revenue', name: 'Revenue' }]} />
            </ChartCard>
            <ChartCard title="Payment methods" subtitle="Selected range" loading={loading && !data} empty={ch && ch.paymentMethods.length === 0}>
              <DonutChart data={(ch?.paymentMethods || []).map((r) => ({ ...r, name: PAYMENT_LABELS[r.method] || r.method }))} nameKey="name" valueKey="amount" />
            </ChartCard>
            <ChartCard title="Top selling products" subtitle="By units sold" loading={loading && !data} empty={ch && ch.topProducts.length === 0}>
              <AmountBarChart layout="vertical" money={false} data={ch?.topProducts || []} xKey="name" series={[{ key: 'quantity', name: 'Units sold' }]} />
            </ChartCard>
            <ChartCard title="Category-wise sales" subtitle="By revenue" loading={loading && !data} empty={ch && ch.categorySales.length === 0}>
              <AmountBarChart layout="vertical" data={ch?.categorySales || []} xKey="category" series={[{ key: 'revenue', name: 'Revenue' }]} />
            </ChartCard>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            <section className="card">
              <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <h3 className="text-sm font-semibold text-slate-900">Recent online orders</h3>
                <Link to="/admin/orders" className="text-xs font-medium text-brand-700 hover:underline">View all</Link>
              </header>
              {data && data.recentOrders.length === 0 ? <EmptyState title="No orders yet" /> : (
                <ul className="divide-y divide-slate-100">
                  {(data?.recentOrders || []).map((o) => (
                    <li key={o._id}>
                      <Link to={`/admin/orders/${o._id}`} className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-slate-50">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">{o.orderNumber}</p>
                          <p className="truncate text-xs text-slate-500">{o.customerSnapshot?.name} - {formatDateTime(o.createdAt)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium">{formatMoney(o.grandTotal)}</p>
                          <StatusBadge status={o.orderStatus} />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card">
              <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <h3 className="text-sm font-semibold text-slate-900">Recent POS sales</h3>
                <Link to="/admin/sales" className="text-xs font-medium text-brand-700 hover:underline">View all</Link>
              </header>
              {data && data.recentPosSales.length === 0 ? <EmptyState title="No counter sales yet" /> : (
                <ul className="divide-y divide-slate-100">
                  {(data?.recentPosSales || []).map((s) => (
                    <li key={s._id} className="flex items-center justify-between gap-2 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">{s.invoiceNumber}</p>
                        <p className="truncate text-xs text-slate-500">{s.customerSnapshot?.name} - {s.counterSnapshot?.counterName}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">{formatMoney(s.grandTotal)}</p>
                        <p className="text-xs text-slate-400">{formatDateTime(s.createdAt)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card">
              <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900"><AlertTriangle className="h-4 w-4 text-amber-500" /> Low stock alerts</h3>
                <Link to="/admin/inventory" className="text-xs font-medium text-brand-700 hover:underline">Inventory</Link>
              </header>
              {data && data.lowStock.length === 0 ? <EmptyState icon={CreditCard} title="Stock levels are healthy" /> : (
                <ul className="divide-y divide-slate-100">
                  {(data?.lowStock || []).map((i) => (
                    <li key={i._id} className="flex items-center justify-between gap-2 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">{i.productName}</p>
                        <p className="text-xs text-slate-500">{i.itemId}</p>
                      </div>
                      <span className={`badge ${i.stock === 0 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>{i.stock === 0 ? 'Out of stock' : `${i.stock} left`}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
