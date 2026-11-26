import { SkeletonRows } from '../ui/Skeleton';
import EmptyState from '../common/EmptyState';
import ErrorState from '../common/ErrorState';
import Pagination from '../ui/Pagination';

/**
 * columns: [{ key, header, render?(row), className?, align? }]
 * Handles loading skeletons, error + retry, empty state and pagination.
 */
export default function DataTable({
  columns, rows = [], loading, error, onRetry, pagination, onPage, rowKey = '_id',
  emptyTitle = 'No records found', emptyText = 'Try changing your search or filters.', emptyAction, onRowClick,
}) {
  const showSkeleton = loading && rows.length === 0;
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={`th ${c.align === 'right' ? 'text-right' : ''}`}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={`divide-y divide-slate-100 ${loading && !showSkeleton ? 'opacity-60' : ''}`}>
            {showSkeleton && <SkeletonRows rows={6} cols={columns.length} />}
            {!showSkeleton &&
              !error &&
              rows.map((row) => (
                <tr
                  key={row[rowKey]}
                  className={`hover:bg-slate-50/70 ${onRowClick ? 'cursor-pointer' : ''}`}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {columns.map((c) => (
                    <td key={c.key} className={`td ${c.align === 'right' ? 'text-right' : ''} ${c.className || ''}`}>
                      {c.render ? c.render(row) : row[c.key] ?? '-'}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      {error && <ErrorState message={error} onRetry={onRetry} />}
      {!error && !loading && rows.length === 0 && <EmptyState title={emptyTitle} text={emptyText} action={emptyAction} />}
      {!error && <Pagination pagination={pagination} onPage={onPage} />}
    </div>
  );
}
