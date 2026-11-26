export const ROLES = { ADMIN: 'ADMIN', SELLER: 'SELLER', CUSTOMER: 'CUSTOMER' };

export const homeForRole = (role) => (role === 'ADMIN' ? '/admin' : role === 'SELLER' ? '/seller' : '/');

export const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED'];
export const PAYMENT_STATUSES = ['PENDING', 'SUCCESS', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'];
export const RETURN_STATUSES = ['REQUESTED', 'APPROVED', 'REJECTED', 'COMPLETED'];
export const MOVEMENT_TYPES = ['PURCHASE_IN', 'SALE_OUT', 'RETURN_IN', 'ADJUSTMENT_IN', 'ADJUSTMENT_OUT'];

export const PAYMENT_LABELS = { CASH: 'Cash', UPI: 'UPI', CARD: 'Card', COD: 'Cash on Delivery', RAZORPAY: 'Razorpay', OTHER: 'Other' };

export const RETURN_REASONS = ['Defective / damaged', 'Wrong size', 'Wrong item received', 'Not as described', 'Changed my mind', 'Other'];

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];
