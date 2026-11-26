import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import { Pencil, Plus, Power, Trash2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import SearchInput, { FilterSelect } from '../../components/common/SearchInput';
import DataTable from '../../components/tables/DataTable';
import StatusBadge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/modals/ConfirmDialog';
import ImageUpload from '../../components/forms/ImageUpload';
import ProductImage from '../../components/common/ProductImage';
import { SelectField, TextAreaField, TextField } from '../../components/forms/Fields';
import useAsync from '../../hooks/useAsync';
import useListQuery from '../../hooks/useListQuery';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { productService } from '../../services/productService';
import { getErrorMessage, getFieldErrors } from '../../services/api';
import { itemSchema } from '../../utils/schemas';
import { formatMoney, fromPaise, toPaise } from '../../utils/format';

const SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'name', label: 'Name' },
  { value: 'stock_asc', label: 'Stock: low to high' },
];

export default function Products() {
  useDocumentTitle('Products');
  const list = useListQuery(productService.list, { initialFilters: { sort: 'newest' } });
  const cats = useAsync(() => productService.categories({ limit: 200 }), []);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const categories = cats.data?.items || [];

  const toggle = async (p) => {
    try {
      await productService.setStatus(p._id, p.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
      toast.success(`Product ${p.status === 'ACTIVE' ? 'deactivated' : 'activated'}`);
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      const res = await productService.remove(confirm._id);
      toast.success(res.archived ? 'Product has sales history - archived instead of deleted' : 'Product deleted');
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const columns = [
    { key: 'img', header: '', render: (p) => <ProductImage src={p.images?.[0]} alt={p.productName} className="h-10 w-10" /> },
    { key: 'productName', header: 'Product', render: (p) => (<div><p className="font-medium text-slate-900">{p.productName}</p><p className="text-xs text-slate-500">{p.itemId} / {p.sku}</p></div>) },
    { key: 'category', header: 'Category', render: (p) => p.category?.categoryName || '-' },
    { key: 'brand', header: 'Brand', render: (p) => p.brand || '-' },
    { key: 'sellingPrice', header: 'Price', align: 'right', render: (p) => (<div><p>{formatMoney(p.sellingPrice)}</p>{p.discount > 0 && <p className="text-xs text-emerald-600">{p.discount}% off</p>}</div>) },
    { key: 'taxRate', header: 'Tax', align: 'right', render: (p) => `${p.taxRate}%` },
    { key: 'stock', header: 'Stock', align: 'right', render: (p) => <span className={p.stock <= p.minimumStock ? 'font-semibold text-red-600' : ''}>{p.stock}</span> },
    { key: 'status', header: 'Status', render: (p) => <StatusBadge status={p.status} /> },
    {
      key: 'actions', header: '', align: 'right',
      render: (p) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" onClick={() => setEditing(p)} aria-label={`Edit ${p.productName}`}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => toggle(p)} aria-label={p.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}><Power className="h-4 w-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => setConfirm(p)} aria-label={`Delete ${p.productName}`}><Trash2 className="h-4 w-4 text-red-500" /></Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Products" subtitle="Item master" actions={<Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add product</Button>} />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:flex-wrap">
        <SearchInput className="lg:w-72" value={list.q} onChange={list.search} placeholder="Search name, item ID, SKU, brand" />
        <FilterSelect value={list.filters.category || ''} onChange={(v) => list.setFilter('category', v)} placeholder="All categories" options={categories.map((c) => ({ value: c._id, label: c.categoryName }))} />
        <FilterSelect value={list.filters.stock || ''} onChange={(v) => list.setFilter('stock', v)} placeholder="Any stock" options={[{ value: 'in', label: 'In stock' }, { value: 'low', label: 'Low stock' }, { value: 'out', label: 'Out of stock' }]} />
        <FilterSelect value={list.filters.status || ''} onChange={(v) => list.setFilter('status', v)} placeholder="Active & inactive" options={[{ value: 'ACTIVE', label: 'Active' }, { value: 'INACTIVE', label: 'Inactive' }, { value: 'ARCHIVED', label: 'Archived' }]} />
        <FilterSelect value={list.filters.sort || 'newest'} onChange={(v) => list.setFilter('sort', v || 'newest')} placeholder="Sort" options={SORTS} />
        <input type="number" min="0" placeholder="Min price (Rs)" aria-label="Minimum price in rupees" className="input w-36" value={list.filters.minPrice === undefined ? '' : fromPaise(list.filters.minPrice)} onChange={(e) => list.setFilter('minPrice', e.target.value === '' ? '' : toPaise(e.target.value))} />
        <input type="number" min="0" placeholder="Max price (Rs)" aria-label="Maximum price in rupees" className="input w-36" value={list.filters.maxPrice === undefined ? '' : fromPaise(list.filters.maxPrice)} onChange={(e) => list.setFilter('maxPrice', e.target.value === '' ? '' : toPaise(e.target.value))} />
      </div>
      <DataTable columns={columns} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onPage={list.setPage} emptyTitle="No products found" emptyText="Add a product or adjust the filters." />

      {editing && <ProductForm product={editing === 'new' ? null : editing} categories={categories} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); list.reload(); }} />}
      {confirm && (
        <ConfirmDialog danger loading={busy} title="Delete product" confirmLabel="Delete"
          message={`Delete "${confirm.productName}"? Products that appear in past sales are archived instead so invoices stay intact.`}
          onConfirm={remove} onCancel={() => setConfirm(null)} />
      )}
    </>
  );
}

function ProductForm({ product, categories, onClose, onSaved }) {
  const isEdit = Boolean(product);
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState([]);
  const [existing, setExisting] = useState(product?.images || []);
  const { register, handleSubmit, setError, formState: { errors } } = useForm({
    resolver: yupResolver(itemSchema),
    defaultValues: {
      productName: product?.productName || '', itemId: product?.itemId || '', sku: product?.sku || '',
      category: product?.category?._id || '', brand: product?.brand || '', description: product?.description || '',
      purchasePrice: product ? fromPaise(product.purchasePrice) : '', sellingPrice: product ? fromPaise(product.sellingPrice) : '',
      discount: product?.discount ?? 0, taxRate: product?.taxRate ?? 0, stock: product?.stock ?? 0, minimumStock: product?.minimumStock ?? 5,
      sizes: (product?.sizes || []).join(', '), colors: (product?.colors || []).join(', '),
    },
  });

  const submit = async (v) => {
    setBusy(true);
    const payload = {
      productName: v.productName, itemId: v.itemId, sku: v.sku, category: v.category, brand: v.brand || '', description: v.description || '',
      purchasePrice: toPaise(v.purchasePrice), sellingPrice: toPaise(v.sellingPrice), discount: v.discount, taxRate: v.taxRate,
      minimumStock: v.minimumStock, sizes: v.sizes || '', colors: v.colors || '',
    };
    if (!isEdit) payload.stock = v.stock;
    try {
      if (isEdit) await productService.update(product._id, payload, files, existing);
      else await productService.create(payload, files);
      toast.success(isEdit ? 'Product updated' : 'Product created');
      onSaved();
    } catch (err) {
      Object.entries(getFieldErrors(err)).forEach(([f, message]) => setError(f, { message }));
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal size="lg" title={isEdit ? 'Edit product' : 'New product'} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="product-form" loading={busy}>{isEdit ? 'Save changes' : 'Create product'}</Button></>}>
      <form id="product-form" onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-3" noValidate>
        <TextField className="sm:col-span-2" label="Product name" required error={errors.productName} {...register('productName')} />
        <SelectField label="Category" required error={errors.category} {...register('category')}>
          <option value="">Select...</option>
          {categories.map((c) => <option key={c._id} value={c._id}>{c.categoryName}{c.status !== 'ACTIVE' ? ' (inactive)' : ''}</option>)}
        </SelectField>
        <TextField label="Item ID" required hint="Unique, e.g. D01" error={errors.itemId} {...register('itemId')} />
        <TextField label="SKU" required hint="Unique" error={errors.sku} {...register('sku')} />
        <TextField label="Brand" error={errors.brand} {...register('brand')} />
        <TextField label="Purchase price (Rs)" type="number" step="0.01" min="0" required error={errors.purchasePrice} {...register('purchasePrice')} />
        <TextField label="Selling price (Rs)" type="number" step="0.01" min="0" required error={errors.sellingPrice} {...register('sellingPrice')} />
        <TextField label="Discount (%)" type="number" step="0.01" min="0" max="100" error={errors.discount} {...register('discount')} />
        <TextField label="Tax (%)" type="number" step="0.01" min="0" max="100" error={errors.taxRate} {...register('taxRate')} />
        <TextField label={isEdit ? 'Stock (use Inventory to change)' : 'Opening stock'} type="number" min="0" disabled={isEdit} error={errors.stock} {...register('stock')} />
        <TextField label="Minimum stock alert" type="number" min="0" error={errors.minimumStock} {...register('minimumStock')} />
        <TextField label="Sizes" hint="Comma separated: S, M, L" error={errors.sizes} {...register('sizes')} />
        <TextField label="Colors" hint="Comma separated: Red, Blue" error={errors.colors} {...register('colors')} />
        <TextAreaField className="sm:col-span-3" label="Description" error={errors.description} {...register('description')} />
        <div className="sm:col-span-3">
          <ImageUpload label="Product images (up to 5)" multiple max={5} files={files} onFiles={setFiles} existing={existing} onExisting={setExisting} />
        </div>
      </form>
    </Modal>
  );
}
