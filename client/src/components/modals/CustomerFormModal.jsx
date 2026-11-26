import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { TextField, TextAreaField } from '../forms/Fields';
import { customerSchema } from '../../utils/schemas';
import { adminService } from '../../services/adminService';
import { getErrorMessage, getFieldErrors } from '../../services/api';

/**
 * Create / edit a customer. onSaved(customer) is called on success.
 * If the mobile number already exists, onExisting(customer) lets the caller select that record (POS).
 */
export default function CustomerFormModal({ customer, initialMobile = '', onClose, onSaved, onExisting }) {
  const isEdit = Boolean(customer);
  const [busy, setBusy] = useState(false);
  const {
    register, handleSubmit, setError, formState: { errors },
  } = useForm({
    resolver: yupResolver(customerSchema),
    defaultValues: {
      name: customer?.name || '', mobile: customer?.mobile || initialMobile, email: customer?.email || '',
      address: customer?.address || '', city: customer?.city || '', state: customer?.state || '', pincode: customer?.pincode || '',
    },
  });

  const submit = async (values) => {
    setBusy(true);
    try {
      const data = isEdit ? await adminService.updateCustomer(customer._id, values) : await adminService.createCustomer(values);
      toast.success(isEdit ? 'Customer updated' : 'Customer created');
      onSaved(data.customer);
    } catch (err) {
      const existing = err.response?.data?.data?.existing;
      if (existing && onExisting) {
        toast('A customer with this number already exists - selected.', { icon: 'ℹ️' });
        onExisting(existing);
        return;
      }
      Object.entries(getFieldErrors(err)).forEach(([f, message]) => setError(f, { message }));
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Edit customer' : 'New customer'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="customer-form" loading={busy}>{isEdit ? 'Save changes' : 'Create customer'}</Button>
        </>
      }
    >
      <form id="customer-form" onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <TextField label="Full name" required error={errors.name} {...register('name')} />
        <TextField label="Mobile number" required inputMode="numeric" error={errors.mobile} {...register('mobile')} />
        <TextField label="Email" type="email" error={errors.email} {...register('email')} />
        <TextField label="Pincode" inputMode="numeric" error={errors.pincode} {...register('pincode')} />
        <TextAreaField className="sm:col-span-2" label="Address" rows={2} error={errors.address} {...register('address')} />
        <TextField label="City" error={errors.city} {...register('city')} />
        <TextField label="State" error={errors.state} {...register('state')} />
      </form>
    </Modal>
  );
}
