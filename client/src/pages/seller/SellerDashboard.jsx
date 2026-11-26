import { Link } from 'react-router-dom';
import { IndianRupee, Plus, Receipt, Store, TrendingUp } from 'lucide-react';
import { useSelector } from 'react-redux';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import StatusBadge from '../../components/ui/Badge';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { salesService } from '../../services/salesService';
import { selectUser } from '../../features/auth/authSlice';
import { daysAgoInput, formatDateTime, formatMoney, formatNumber, toDateInput } from '../../utils/format';

export default function SellerDashboard() {
  useDocumentTitle('Seller dashboard');
  const user = useSelector(selectUser);
  const today = toDateInput();
  const { data, loading, error, reload } = useAsync(async () => {
    const [counter, todaySales, monthSales, recent] = await Promise.all([
      salesService.myCounter(),
      salesService.list({ from: today, to: today, limit: 1 }),
      salesService.list({ from: daysAgoInput(29), to: today, limit: 1 }),
      salesService.list({ limit: 6 }),
    ]);
    return { counter: counter.counter, today: todaySales.summary, month: monthSales.summary, recent: recent.items };
  }, [today]);

  if (error && !data) return <div className="card"><ErrorState message={error} onRetry={reload} /></div>;
  const l = loading && !data;

  return (
    <>
      <PageHeader title={`Welcome, ${user?.name?.split(' ')[0] || 'seller'}`} subtitle="Your counter at a glance" actions={<Link to="/seller/pos" className="btn btn-primary"><Plus className="h-4 w-4" /> New bill</Link>} />
      {data && !data.counter && (
        <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800" role="status">No counter is assigned to you yet, so you cannot generate bills. Please contact an admin.</p>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Counter" value={data?.counter ? data.counter.counterName : '-'} hint={data?.counter?.counterCode} icon={Store} loading={l} />
        <StatCard label="Today's bills" value={data ? formatNumber(data.today.count) : '-'} icon={Receipt} tone="blue" loading={l} />
        <StatCard label="Today's sales" value={data ? formatMoney(data.today.amount) : '-'} icon={IndianRupee} tone="green" loading={l} />
        <StatCard label="Last 30 days" value={data ? formatMoney(data.month.amount) : '-'} hint={data ? `${data.month.count} bills` : ''} icon={TrendingUp} tone="violet" loading={l} />
      </div>
      <section className="card mt-5">
        <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="text-sm font-semibold">Recent bills</h2>
          <Link to="/seller/sales" className="text-xs font-medium text-brand-700 hover:underline">View all</Link>
        </header>
        {data && data.recent.length === 0 ? <EmptyState title="No bills yet" text="Generate your first bill from the POS screen." /> : (
          <ul className="divide-y divide-slate-100">
            {(data?.recent || []).map((s) => (
              <li key={s._id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">{s.invoiceNumber}</p>
                  <p className="truncate text-xs text-slate-500">{s.customerSnapshot?.name} - {formatDateTime(s.createdAt)}</p>
                </div>
                <div className="text-right"><p className="text-sm font-semibold">{formatMoney(s.grandTotal)}</p><StatusBadge status={s.payment?.status} /></div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
