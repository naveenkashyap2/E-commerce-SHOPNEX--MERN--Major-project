const Customer = require('../models/Customer');
const ApiError = require('../utils/ApiError');
const { nextNumber } = require('../utils/sequence');

const CUSTOMER_FIELDS = ['name', 'mobile', 'email', 'address', 'city', 'state', 'pincode', 'profileImage'];

async function nextCustomerCode() {
  return nextNumber('customer', 'CUST', 5);
}

/** Creates a customer; throws 409 (with the existing record) if the mobile number is already registered. */
async function createCustomer(data, { customerType = 'WALK_IN', user } = {}) {
  const existing = await Customer.findOne({ mobile: data.mobile });
  if (existing) {
    const err = new ApiError(409, 'A customer with this mobile number already exists', [{ field: 'mobile', existingId: existing._id }]);
    err.existing = existing;
    throw err;
  }
  const doc = { customerType, customerCode: await nextCustomerCode() };
  CUSTOMER_FIELDS.forEach((k) => {
    if (data[k] !== undefined && data[k] !== '') doc[k] = data[k];
  });
  if (user) doc.user = user._id;
  return Customer.create(doc);
}

/** Every CUSTOMER user has exactly one Customer record (linked by user, or adopted by mobile number). */
async function ensureCustomerForUser(user) {
  let customer = await Customer.findOne({ user: user._id });
  if (customer) return customer;

  customer = await Customer.findOne({ mobile: user.mobile });
  if (customer) {
    if (customer.user && String(customer.user) !== String(user._id)) {
      throw new ApiError(409, 'This mobile number is already linked to another account');
    }
    customer.user = user._id;
    if (!customer.email) customer.email = user.email;
    await customer.save();
    return customer;
  }
  return createCustomer(
    { name: user.name, mobile: user.mobile, email: user.email, profileImage: user.profileImage },
    { customerType: 'ONLINE', user }
  );
}

module.exports = { createCustomer, ensureCustomerForUser, nextCustomerCode, CUSTOMER_FIELDS };
