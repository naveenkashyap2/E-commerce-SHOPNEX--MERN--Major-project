/* Dependency-free unit tests for the pure business logic (no database needed).
   Run with: npm run test:unit */
const assert = require('assert');
const pricing = require('../../services/pricingService');
const { toPaise, pct } = require('../../utils/money');
const { canTransition, canCancel, allowedNext } = require('../../utils/orderStatus');
const { normalizeMobile, isValidObjectId, toArray, parseDuration } = require('../../utils/helpers');
const { toCsv } = require('../../utils/csv');
const ApiError = require('../../utils/ApiError');

let passed = 0;
let failed = 0;
const test = (name, fn) => {
  try {
    fn();
    passed += 1;
    console.log(`  ok   ${name}`);
  } catch (err) {
    failed += 1;
    console.log(`  FAIL ${name}\n       ${err.message}`);
  }
};

const line = (o = {}) => ({
  item: o.item || 'i1', categoryId: o.categoryId || 'c1', productName: 'P', itemId: 'X', sku: 'X-1',
  quantity: 1, unitPrice: 100000, discountPercent: 0, taxRate: 0, ...o,
});

console.log('money');
test('toPaise avoids float errors', () => {
  assert.strictEqual(toPaise(19.99), 1999);
  assert.strictEqual(toPaise(0.1 + 0.2), 30);
  assert.strictEqual(toPaise(1234.565), 123457);
});
test('pct rounds to integer paise', () => {
  assert.strictEqual(pct(10000, 18), 1800);
  assert.strictEqual(pct(999, 5), 50);
});

console.log('pricing');
test('PRD example: 2x2000 + 1x1500 = 5500, 10% off -> 4950', () => {
  const { totals } = pricing.calculate({
    lines: [line({ item: 'a', quantity: 2, unitPrice: 200000 }), line({ item: 'b', unitPrice: 150000 })],
    manualDiscountPercent: 10,
  });
  assert.strictEqual(totals.subtotal, 550000);
  assert.strictEqual(totals.discount, 55000);
  assert.strictEqual(totals.grandTotal, 495000);
});
test('totals are internally consistent with tax', () => {
  const { rows, totals } = pricing.calculate({
    lines: [line({ unitPrice: 99999, quantity: 3, taxRate: 12, discountPercent: 7 }), line({ item: 'b', unitPrice: 12345, taxRate: 5 })],
    manualDiscountPercent: 3.5,
  });
  const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
  assert.strictEqual(sum('total'), totals.grandTotal);
  assert.strictEqual(sum('discount'), totals.discount);
  assert.strictEqual(sum('tax'), totals.tax);
  assert.strictEqual(totals.subtotal - totals.discount + totals.tax, totals.grandTotal);
  rows.forEach((r) => assert.ok(Number.isInteger(r.total) && r.total >= 0));
});
test('tax is charged on the discounted amount', () => {
  const { totals } = pricing.calculate({ lines: [line({ unitPrice: 100000, taxRate: 10, discountPercent: 20 })] });
  assert.strictEqual(totals.discount, 20000);
  assert.strictEqual(totals.tax, 8000);
  assert.strictEqual(totals.grandTotal, 88000);
});
test('percentage coupon with maximum discount cap', () => {
  const offer = { discountType: 'PERCENTAGE', discountValue: 50, maximumDiscount: 30000, minimumOrderAmount: 0 };
  const { totals } = pricing.calculate({ lines: [line({ unitPrice: 200000 })], offer });
  assert.strictEqual(totals.couponDiscount, 30000);
  assert.strictEqual(totals.grandTotal, 170000);
});
test('fixed coupon can never exceed the order value', () => {
  const offer = { discountType: 'FIXED', discountValue: 999999, minimumOrderAmount: 0 };
  const { totals } = pricing.calculate({ lines: [line({ unitPrice: 50000 })], offer });
  assert.strictEqual(totals.couponDiscount, 50000);
  assert.strictEqual(totals.grandTotal, 0);
});
test('coupon minimum order amount is enforced', () => {
  const offer = { discountType: 'FIXED', discountValue: 20000, minimumOrderAmount: 200000 };
  assert.throws(() => pricing.calculate({ lines: [line({ unitPrice: 100000 })], offer }), (e) => e instanceof ApiError && /Minimum order/.test(e.message));
});
test('coupon applies only to eligible categories', () => {
  const offer = { discountType: 'PERCENTAGE', discountValue: 10, applicableCategories: ['c1'], minimumOrderAmount: 0 };
  const { rows } = pricing.calculate({
    lines: [line({ item: 'a', categoryId: 'c1', unitPrice: 100000 }), line({ item: 'b', categoryId: 'c2', unitPrice: 100000 })],
    offer,
  });
  assert.strictEqual(rows[0].couponDiscount, 10000);
  assert.strictEqual(rows[1].couponDiscount, 0);
});
test('coupon with no eligible items is rejected', () => {
  const offer = { discountType: 'PERCENTAGE', discountValue: 10, applicableCategories: ['zzz'] };
  assert.throws(() => pricing.calculate({ lines: [line()], offer }), ApiError);
});
test('allocate always sums to the total', () => {
  for (const [total, w] of [[1001, [3, 3, 3]], [7, [1, 1, 1, 1, 1]], [99999, [12345, 67890, 1]], [5, [0, 0, 5]]]) {
    const parts = pricing.allocate(total, w);
    assert.strictEqual(parts.reduce((a, b) => a + b, 0), total);
  }
});
test('delivery charge and free-delivery threshold', () => {
  const calc = (price) => pricing.calculate({ lines: [line({ unitPrice: price })], delivery: { charge: 5000, freeAbove: 100000 } }).totals;
  assert.strictEqual(calc(50000).deliveryCharge, 5000);
  assert.strictEqual(calc(50000).grandTotal, 55000);
  assert.strictEqual(calc(100000).deliveryCharge, 0);
});
test('tax can be switched off', () => {
  const { totals } = pricing.calculate({ lines: [line({ taxRate: 18 })], taxEnabled: false });
  assert.strictEqual(totals.tax, 0);
});
test('rejects invalid quantities, prices and empty carts', () => {
  assert.throws(() => pricing.calculate({ lines: [] }), ApiError);
  assert.throws(() => pricing.calculate({ lines: [line({ quantity: 0 })] }), ApiError);
  assert.throws(() => pricing.calculate({ lines: [line({ quantity: 1.5 })] }), ApiError);
  assert.throws(() => pricing.calculate({ lines: [line({ unitPrice: -1 })] }), ApiError);
  assert.throws(() => pricing.calculate({ lines: [line()], manualDiscountPercent: 101 }), ApiError);
});

console.log('order status');
test('forward flow only', () => {
  assert.ok(canTransition('PENDING', 'CONFIRMED'));
  assert.ok(canTransition('SHIPPED', 'DELIVERED'));
  assert.ok(!canTransition('PENDING', 'SHIPPED'));
  assert.ok(!canTransition('DELIVERED', 'PENDING'));
  assert.ok(!canTransition('CANCELLED', 'CONFIRMED'));
  assert.deepStrictEqual(allowedNext('DELIVERED'), []);
});
test('cancellation rules', () => {
  assert.ok(canCancel('PENDING', 'ADMIN') && canCancel('PROCESSING', 'ADMIN'));
  assert.ok(!canCancel('SHIPPED', 'ADMIN') && !canCancel('DELIVERED', 'ADMIN'));
  assert.ok(canCancel('CONFIRMED', 'CUSTOMER'));
  assert.ok(!canCancel('PROCESSING', 'CUSTOMER'));
});

console.log('helpers');
test('normalizeMobile', () => {
  assert.strictEqual(normalizeMobile('+91 98765-43210'), '9876543210');
  assert.strictEqual(normalizeMobile('09876543210'), '9876543210');
  assert.strictEqual(normalizeMobile('98765 43210'), '9876543210');
});
test('isValidObjectId', () => {
  assert.ok(isValidObjectId('507f1f77bcf86cd799439011'));
  assert.ok(!isValidObjectId('nope'));
  assert.ok(!isValidObjectId({ $gt: '' }));
});
test('toArray & parseDuration', () => {
  assert.deepStrictEqual(toArray('S, M ,L'), ['S', 'M', 'L']);
  assert.deepStrictEqual(toArray('["a","b"]'), ['a', 'b']);
  assert.deepStrictEqual(toArray(undefined), []);
  assert.strictEqual(parseDuration('7d'), 7 * 86400000);
  assert.strictEqual(parseDuration('15m'), 900000);
});
test('csv escaping and formula-injection guard', () => {
  const csv = toCsv([{ label: 'A', key: 'a' }, { label: 'B', key: 'b', type: 'money' }], [{ a: 'x,"y"', b: 12345 }, { a: '=cmd()', b: 0 }]);
  const lines = csv.split('\r\n');
  assert.strictEqual(lines[0], 'A,B');
  assert.strictEqual(lines[1], '"x,""y""",123.45');
  assert.strictEqual(lines[2], "'=cmd(),0.00");
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
