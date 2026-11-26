import * as yup from 'yup';

const mobile = yup
  .string()
  .transform((v) => (v || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''))
  .matches(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number');

export const passwordRule = yup
  .string()
  .min(8, 'Password must be at least 8 characters')
  .matches(/[a-z]/, 'Include a lowercase letter')
  .matches(/[A-Z]/, 'Include an uppercase letter')
  .matches(/\d/, 'Include a number');

export const loginSchema = yup.object({
  identifier: yup.string().trim().required('Email or username is required'),
  password: yup.string().required('Password is required'),
});

export const signupSchema = yup.object({
  name: yup.string().trim().min(2, 'Enter your full name').max(80).required('Full name is required'),
  username: yup
    .string()
    .trim()
    .matches(/^[A-Za-z0-9_.]{3,30}$/, '3-30 characters: letters, numbers, _ or .')
    .required('Username is required'),
  email: yup.string().trim().email('Enter a valid email address').required('Email is required'),
  mobile: mobile.required('Mobile number is required'),
  password: passwordRule.required('Password is required'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('password')], 'Passwords do not match')
    .required('Confirm your password'),
});

export const changePasswordSchema = yup.object({
  currentPassword: yup.string().required('Current password is required'),
  newPassword: passwordRule.required('New password is required'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('newPassword')], 'Passwords do not match')
    .required('Confirm your new password'),
});

export const profileSchema = yup.object({
  name: yup.string().trim().min(2, 'Enter your name').max(80).required('Name is required'),
  email: yup.string().trim().email('Enter a valid email address').required('Email is required'),
  mobile: mobile.required('Mobile number is required'),
});

export const categorySchema = yup.object({
  categoryName: yup.string().trim().min(2, 'At least 2 characters').max(60).required('Category name is required'),
  categoryCode: yup
    .string()
    .trim()
    .matches(/^[A-Za-z0-9_-]{2,12}$/, '2-12 letters/numbers, e.g. CAT01')
    .required('Category code is required'),
  description: yup.string().max(500),
});

const money = (label) =>
  yup.number().typeError(`${label} must be a number`).min(0, `${label} cannot be negative`).required(`${label} is required`);

export const itemSchema = yup.object({
  productName: yup.string().trim().min(2).max(120).required('Product name is required'),
  itemId: yup
    .string()
    .trim()
    .matches(/^[A-Za-z0-9_-]{1,20}$/, 'Letters, numbers, - and _ only')
    .required('Item ID is required'),
  sku: yup
    .string()
    .trim()
    .matches(/^[A-Za-z0-9_-]{2,30}$/, 'Letters, numbers, - and _ only (2-30)')
    .required('SKU is required'),
  category: yup.string().required('Select a category'),
  brand: yup.string().max(60),
  description: yup.string().max(2000),
  purchasePrice: money('Purchase price'),
  sellingPrice: money('Selling price'),
  discount: yup.number().typeError('Enter a number').min(0).max(100, 'Max 100%').default(0),
  taxRate: yup.number().typeError('Enter a number').min(0).max(100, 'Max 100%').default(0),
  stock: yup.number().typeError('Enter a number').integer('Whole numbers only').min(0, 'Stock cannot be negative').default(0),
  minimumStock: yup.number().typeError('Enter a number').integer().min(0).default(5),
  sizes: yup.string(),
  colors: yup.string(),
});

export const counterSchema = yup.object({
  counterName: yup.string().trim().min(2).max(60).required('Counter name is required'),
  counterCode: yup
    .string()
    .trim()
    .matches(/^[A-Za-z0-9_-]{2,12}$/, '2-12 letters/numbers, e.g. C01')
    .required('Counter code is required'),
  location: yup.string().max(120),
  description: yup.string().max(300),
  assignedSeller: yup.string(),
});

export const customerSchema = yup.object({
  name: yup.string().trim().min(2, 'Enter the customer name').max(80).required('Name is required'),
  mobile: mobile.required('Mobile number is required'),
  email: yup.string().trim().email('Enter a valid email address'),
  address: yup.string().max(300),
  city: yup.string().max(80),
  state: yup.string().max(80),
  pincode: yup
    .string()
    .trim()
    .test('pin', 'Pincode must be 6 digits', (v) => !v || /^\d{6}$/.test(v)),
});

export const addressSchema = yup.object({
  label: yup.string().max(30),
  name: yup.string().trim().required('Name is required'),
  mobile: mobile.required('Mobile number is required'),
  line1: yup.string().trim().required('Address is required'),
  line2: yup.string(),
  city: yup.string().trim().required('City is required'),
  state: yup.string().trim().required('State is required'),
  pincode: yup
    .string()
    .trim()
    .matches(/^\d{6}$/, 'Pincode must be 6 digits')
    .required('Pincode is required'),
});

export const staffSchema = (isEdit) =>
  yup.object({
    name: yup.string().trim().min(2).max(80).required('Name is required'),
    username: isEdit ? yup.string() : yup.string().trim().matches(/^[A-Za-z0-9_.]{3,30}$/, '3-30 characters: letters, numbers, _ or .').required('Username is required'),
    email: yup.string().trim().email('Enter a valid email address').required('Email is required'),
    mobile: mobile.required('Mobile number is required'),
    password: isEdit
      ? yup.string().test('pw', 'Min 8 chars with upper, lower and a number', (v) => !v || /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(v))
      : passwordRule.required('Password is required'),
    role: yup.string().oneOf(['SELLER', 'ADMIN']),
    assignedCounter: yup.string(),
  });

export const offerSchema = yup.object({
  name: yup.string().trim().min(2).max(80).required('Offer name is required'),
  couponCode: yup
    .string()
    .trim()
    .matches(/^[A-Za-z0-9_-]{3,20}$/, '3-20 letters/numbers')
    .required('Coupon code is required'),
  discountType: yup.string().oneOf(['PERCENTAGE', 'FIXED']).required(),
  discountValue: yup
    .number()
    .typeError('Enter a number')
    .min(0)
    .when('discountType', { is: 'PERCENTAGE', then: (s) => s.max(100, 'Max 100%') })
    .required('Discount value is required'),
  minimumOrderAmount: yup.number().typeError('Enter a number').min(0).default(0),
  maximumDiscount: yup.number().typeError('Enter a number').min(0).default(0),
  startDate: yup.string().required('Start date is required'),
  endDate: yup
    .string()
    .required('End date is required')
    .test('after', 'End date must not be before the start date', function check(v) {
      return !v || !this.parent.startDate || v >= this.parent.startDate;
    }),
  usageLimit: yup.number().typeError('Enter a number').integer().min(0).default(0),
  perCustomerLimit: yup.number().typeError('Enter a number').integer().min(0).default(0),
});

export const stockSchema = yup.object({
  itemId: yup.string().required('Select a product'),
  quantity: yup.number().typeError('Enter a quantity').integer('Whole numbers only').min(1, 'Minimum 1').required('Quantity is required'),
  reason: yup.string().max(300),
});

export const checkoutSchema = yup.object({
  name: yup.string().trim().required('Name is required'),
  mobile: mobile.required('Mobile number is required'),
  email: yup.string().trim().email('Enter a valid email address'),
  line1: yup.string().trim().required('Address is required'),
  city: yup.string().trim().required('City is required'),
  state: yup.string().trim().required('State is required'),
  pincode: yup
    .string()
    .trim()
    .matches(/^\d{6}$/, 'Pincode must be 6 digits')
    .required('Pincode is required'),
});
