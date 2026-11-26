import PageHeader from '../../components/common/PageHeader';
import SearchInput, { FilterSelect } from '../../components/common/SearchInput';
import DataTable from '../../components/tables/DataTable';
import { Badge } from '../../components/ui/Badge';
import ProductImage from '../../components/common/ProductImage';
import useAsync from '../../hooks/useAsync';
import useListQuery from '../../hooks/useListQuery';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { productService } from '../../services/productService';
import { discountedPrice, formatMoney } from '../../utils/format';

/** Read-only catalogue for sellers: price and live stock, no purchase prices. */
export default function SellerProducts() {
  useDocumentTitle('Products');
  const list = useListQuery(productService.list, { initialFilters: { sort: 'name' } });
  const cats = useAsync(() => productService.categories({ limit: 200 }), []);

  const columns = [
    { key: 'img', header: '', render: (p) => <ProductImage src={p.images?.[0]} alt={p.productName} className="h-10 w-10" /> },
    { key: 'productName', header: 'Product', render: (p) => (<div><p className="font-medium text-slate-900">{p.productName}</p><p className="text-xs text-slate-500">{p.itemId} / {p.sku}</p></div>) },
    { key: 'category', header: 'Category', render: (p) => p.category?.categoryName || '-' },
    { key: 'brand', header: 'Brand', render: (p) => p.brand || '-' },
    { key: 'price', header: 'Price', align: 'right', render: (p) => (<div><p className="font-medium">{formatMoney(discountedPrice(p))}</p>{p.discount > 0 && <p className="text-xs text-slate-400 line-through">{formatMoney(p.sellingPrice)}</p>}</div>) },
    { key: 'taxRate', header: 'Tax', align: 'right', render: (p) => `${p.taxRate}%` },
    { key: 'stock', header: 'Stock', align: 'right', render: (p) => (p.stock === 0 ? <Badge tone="red">Out of stock</Badge> : <Badge tone={p.stock <= p.minimumStock ? 'amber' : 'green'}>{p.stock}</Badge>) },
  ];

  return (
    <>
      <PageHeader title="Products" subtitle="Live prices and stock (read only)" />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <SearchInput className="sm:w-72" value={list.q} onChange={list.search} placeholder="Search name, item ID, SKU, brand" />
        <FilterSelect value={list.filters.category || ''} onChange={(v) => list.setFilter('category', v)} placeholder="All categories" options={(cats.data?.items || []).map((c) => ({ value: c._id, label: c.categoryName }))} />
        <FilterSelect value={list.filters.stock || ''} onChange={(v) => list.setFilter('stock', v)} placeholder="Any stock" options={[{ value: 'in', label: 'In stock' }, { value: 'low', label: 'Low stock' }, { value: 'out', label: 'Out of stock' }]} />
      </div>
      <DataTable columns={columns} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onPage={list.setPage} emptyTitle="No products found" />
    </>
  );
}
