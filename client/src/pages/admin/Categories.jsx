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
import { TextField, TextAreaField } from '../../components/forms/Fields';
import useListQuery from '../../hooks/useListQuery';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { productService } from '../../services/productService';
import { getErrorMessage, getFieldErrors } from '../../services/api';
import { categorySchema } from '../../utils/schemas';
import { formatDate } from '../../utils/format';

export default function Categories() {
  useDocumentTitle('Categories');
  const list = useListQuery(productService.categories);
  const [editing, setEditing] = useState(null); // null | 'new' | category
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  const toggle = async (c) => {
    try {
      await productService.setCategoryStatus(c._id, c.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
      toast.success(`Category ${c.status === 'ACTIVE' ? 'deactivated' : 'activated'}`);
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await productService.removeCategory(confirm._id);
      toast.success('Category deleted');
      setConfirm(null);
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    { key: 'image', header: '', render: (c) => <ProductImage src={c.image} alt={c.categoryName} className="h-10 w-10" /> },
    { key: 'categoryCode', header: 'Code', render: (c) => <span className="font-mono text-xs font-semibold">{c.categoryCode}</span> },
    { key: 'categoryName', header: 'Category', render: (c) => <span className="font-medium text-slate-900">{c.categoryName}</span> },
    { key: 'description', header: 'Description', render: (c) => <span className="line-clamp-1 max-w-xs text-slate-500">{c.description || '-'}</span> },
    { key: 'productCount', header: 'Products', align: 'right' },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    { key: 'createdAt', header: 'Created', render: (c) => formatDate(c.createdAt) },
    {
      key: 'actions', header: '', align: 'right',
      render: (c) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" onClick={() => setEditing(c)} aria-label={`Edit ${c.categoryName}`}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => toggle(c)} aria-label={c.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}><Power className="h-4 w-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => setConfirm(c)} aria-label={`Delete ${c.categoryName}`}><Trash2 className="h-4 w-4 text-red-500" /></Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Categories" subtitle="Group your products" actions={<Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add category</Button>} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <SearchInput className="sm:w-72" value={list.q} onChange={list.search} placeholder="Search name or code" />
        <FilterSelect value={list.filters.status || ''} onChange={(v) => list.setFilter('status', v)} placeholder="All statuses" options={['ACTIVE', 'INACTIVE']} />
      </div>
      <DataTable columns={columns} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onPage={list.setPage} emptyTitle="No categories yet" emptyText="Create your first category to start adding products." />

      {editing && <CategoryForm category={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); list.reload(); }} />}
      {confirm && (
        <ConfirmDialog
          danger loading={busy} title="Delete category" confirmLabel="Delete"
          message={`Delete "${confirm.categoryName}"? Categories that have products cannot be deleted - deactivate them instead.`}
          onConfirm={remove} onCancel={() => setConfirm(null)}
        />
      )}
    </>
  );
}

function CategoryForm({ category, onClose, onSaved }) {
  const isEdit = Boolean(category);
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState([]);
  const [existing, setExisting] = useState(category?.image ? [category.image] : []);
  const { register, handleSubmit, setError, formState: { errors } } = useForm({
    resolver: yupResolver(categorySchema),
    defaultValues: { categoryName: category?.categoryName || '', categoryCode: category?.categoryCode || '', description: category?.description || '' },
  });

  const submit = async (values) => {
    setBusy(true);
    try {
      if (isEdit) await productService.updateCategory(category._id, values, files[0]);
      else await productService.createCategory(values, files[0]);
      toast.success(isEdit ? 'Category updated' : 'Category created');
      onSaved();
    } catch (err) {
      Object.entries(getFieldErrors(err)).forEach(([f, message]) => setError(f, { message }));
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={isEdit ? 'Edit category' : 'New category'} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="category-form" loading={busy}>{isEdit ? 'Save changes' : 'Create category'}</Button></>}>
      <form id="category-form" onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <TextField label="Category name" required error={errors.categoryName} {...register('categoryName')} />
        <TextField label="Category code" required hint="Unique, e.g. CAT01" error={errors.categoryCode} {...register('categoryCode')} />
        <TextAreaField className="sm:col-span-2" label="Description" error={errors.description} {...register('description')} />
        <div className="sm:col-span-2">
          <ImageUpload label="Category image" files={files} onFiles={setFiles} existing={files.length ? [] : existing} onExisting={setExisting} />
        </div>
      </form>
    </Modal>
  );
}
