// const h = require('./setup');

// jest.setTimeout(120000);

// let admin;
// let seller;
// let customer;
// let category;
// let item;
// let counter;
// let sellerUser;
// let customerDoc;

// const rupees = (n) => Math.round(n * 100);
// const stockOf = async (id) => (await admin.get(`/api/items/${id}`)).body.data.item.stock;

// beforeAll(async () => {
//   await h.start();
//   await h.createAdmin();
//   admin = await h.login('admin@test.com', 'Admin@12345');
// });

// afterAll(async () => {
//   await h.stop();
// });

// describe('Authentication & roles', () => {
//   test('public signup always creates a CUSTOMER (role in body is ignored)', async () => {
//     const a = h.agent();
//     const res = await a.post('/api/auth/register').send({
//       name: 'Neha Customer', username: 'neha', email: 'neha@test.com', mobile: '9876543210',
//       password: 'Neha@12345', confirmPassword: 'Neha@12345', role: 'ADMIN',
//     });
//     expect(res.status).toBe(201);
//     expect(res.body.data.user.role).toBe('CUSTOMER');
//     expect(res.body.data.user.password).toBeUndefined();
//     customer = a;
//   });

//   test('duplicate email / username / mobile are rejected', async () => {
//     const base = { name: 'Dup', password: 'Neha@12345', confirmPassword: 'Neha@12345' };
//     const dupEmail = await h.agent().post('/api/auth/register').send({ ...base, username: 'x1', email: 'neha@test.com', mobile: '9876500001' });
//     const dupUser = await h.agent().post('/api/auth/register').send({ ...base, username: 'neha', email: 'x2@test.com', mobile: '9876500002' });
//     const dupMobile = await h.agent().post('/api/auth/register').send({ ...base, username: 'x3', email: 'x3@test.com', mobile: '9876543210' });
//     expect([dupEmail.status, dupUser.status, dupMobile.status]).toEqual([409, 409, 409]);
//   });

//   test('weak password / mismatch / bad mobile fail validation', async () => {
//     const res = await h.agent().post('/api/auth/register').send({
//       name: 'Bad', username: 'bad', email: 'bad@test.com', mobile: '123', password: 'weak', confirmPassword: 'other',
//     });
//     expect(res.status).toBe(400);
//     expect(res.body.errors.length).toBeGreaterThan(1);
//   });

//   test('invalid login -> 401; protected route without cookie -> 401', async () => {
//     const bad = await h.agent().post('/api/auth/login').send({ identifier: 'neha', password: 'wrong' });
//     expect(bad.status).toBe(401);
//     const noAuth = await h.agent().get('/api/auth/me');
//     expect(noAuth.status).toBe(401);
//   });

//   test('login works with username or email, cookie is HTTP-only, logout clears it', async () => {
//     const a = h.agent();
//     const res = await a.post('/api/auth/login').send({ identifier: 'NEHA', password: 'Neha@12345' });
//     expect(res.status).toBe(200);
//     expect(res.headers['set-cookie'].join(';')).toMatch(/HttpOnly/i);
//     expect((await a.get('/api/auth/me')).status).toBe(200);
//     await a.post('/api/auth/logout');
//     expect((await a.get('/api/auth/me')).status).toBe(401);
//   });

//   test('customer cannot reach admin APIs', async () => {
//     expect((await customer.get('/api/reports/dashboard')).status).toBe(403);
//     expect((await customer.get('/api/customers')).status).toBe(403);
//     expect((await customer.post('/api/categories').send({ categoryName: 'X', categoryCode: 'XX' })).status).toBe(403);
//     expect((await customer.get('/api/inventory')).status).toBe(403);
//   });
// });

// describe('Master data', () => {
//   test('category CRUD, unique code, and deletion guard', async () => {
//     const res = await admin.post('/api/categories').send({ categoryName: 'Jacket', categoryCode: 'cat01' });
//     expect(res.status).toBe(201);
//     category = res.body.data.category;
//     expect(category.categoryCode).toBe('CAT01');
//     expect((await admin.post('/api/categories').send({ categoryName: 'Other', categoryCode: 'CAT01' })).status).toBe(409);
//     const upd = await admin.put(`/api/categories/${category._id}`).send({ categoryName: 'Jackets', categoryCode: 'CAT01' });
//     expect(upd.status).toBe(200);
//     expect(upd.body.data.category.categoryName).toBe('Jackets');
//   });

//   test('product validation: negative price, unknown category, duplicate item id / sku', async () => {
//     const base = { productName: 'Daniel Jacket', itemId: 'D01', sku: 'DAN-01', category: category._id, purchasePrice: rupees(900), sellingPrice: rupees(1500), taxRate: 12, stock: 10, minimumStock: 2 };
//     expect((await admin.post('/api/items').send({ ...base, sellingPrice: -5 })).status).toBe(400);
//     expect((await admin.post('/api/items').send({ ...base, stock: -1 })).status).toBe(400);
//     expect((await admin.post('/api/items').send({ ...base, category: '507f1f77bcf86cd799439011' })).status).toBe(400);
//     const ok = await admin.post('/api/items').send(base);
//     expect(ok.status).toBe(201);
//     item = ok.body.data.item;
//     expect((await admin.post('/api/items').send({ ...base, sku: 'OTHER-1' })).status).toBe(409); // item id
//     expect((await admin.post('/api/items').send({ ...base, itemId: 'D02' })).status).toBe(409); // sku
//   });

//   test('category with products cannot be deleted', async () => {
//     expect((await admin.delete(`/api/categories/${category._id}`)).status).toBe(409);
//   });

//   test('seller + counter assignment; inactive counter is rejected later', async () => {
//     const s = await admin.post('/api/users').send({ name: 'Rahul', username: 'rahul', email: 'rahul@test.com', mobile: '9111111111', password: 'Seller@12345', role: 'SELLER' });
//     expect(s.status).toBe(201);
//     sellerUser = s.body.data.user;
//     const c = await admin.post('/api/counters').send({ counterName: 'Main Counter', counterCode: 'c01', assignedSeller: sellerUser._id });
//     expect(c.status).toBe(201);
//     counter = c.body.data.counter;
//     expect(counter.assignedSeller._id).toBe(sellerUser._id);
//     seller = await h.login('rahul@test.com', 'Seller@12345');
//     expect((await seller.get('/api/counters/my')).body.data.counter._id).toBe(counter._id);
//     expect((await seller.get('/api/users')).status).toBe(403);
//   });

//   test('customers: duplicate mobile blocked; seller can create and search', async () => {
//     const c1 = await seller.post('/api/customers').send({ name: 'Rahul Sharma', mobile: '+91 98765 11111' });
//     expect(c1.status).toBe(201);
//     customerDoc = c1.body.data.customer;
//     expect(customerDoc.mobile).toBe('9876511111');
//     const dup = await seller.post('/api/customers').send({ name: 'Another', mobile: '9876511111' });
//     expect(dup.status).toBe(409);
//     expect(dup.body.data.existing._id).toBe(customerDoc._id);
//     const found = await seller.get('/api/customers?q=98765111');
//     expect(found.body.data.items.length).toBe(1);
//   });
// });

// describe('POS billing', () => {
//   const bill = (extra = {}, key) => {
//     const r = seller.post('/api/sales/pos');
//     if (key) r.set('Idempotency-Key', key);
//     return r.send({ customerId: customerDoc._id, items: [{ itemId: item._id, quantity: 3 }], payment: { method: 'CASH' }, ...extra });
//   };

//   test('server calculates totals (client cannot set prices) and reduces stock', async () => {
//     const res = await bill({ unitPrice: 1, grandTotal: 1, items: [{ itemId: item._id, quantity: 3, unitPrice: 1 }] }, 'k-1');
//     expect(res.status).toBe(201);
//     const sale = res.body.data.sale;
//     expect(sale.subtotal).toBe(rupees(1500) * 3);
//     expect(sale.tax).toBe(Math.round(rupees(1500) * 3 * 0.12));
//     expect(sale.grandTotal).toBe(sale.subtotal + sale.tax);
//     expect(sale.saleType).toBe('COUNTER');
//     expect(sale.counterSnapshot.counterCode).toBe('C01');
//     expect(sale.customerSnapshot.name).toBe('Rahul Sharma');
//     expect(await stockOf(item._id)).toBe(7);
//   });

//   test('double click / retry with the same Idempotency-Key does not create a second sale', async () => {
//     const again = await bill({}, 'k-1');
//     expect(again.status).toBe(201);
//     expect(again.body.data.duplicate).toBe(true);
//     expect(await stockOf(item._id)).toBe(7);
//     const list = await admin.get('/api/sales?saleType=COUNTER');
//     expect(list.body.data.pagination.total).toBe(1);
//   });

//   test('overselling is rejected and nothing changes', async () => {
//     const res = await bill({ items: [{ itemId: item._id, quantity: 8 }] }, 'k-2');
//     expect(res.status).toBe(409);
//     expect(await stockOf(item._id)).toBe(7);
//   });

//   test('stock history records the sale; seller manual discount is capped', async () => {
//     const hist = await admin.get(`/api/inventory/history?itemId=${item._id}&type=SALE_OUT`);
//     expect(hist.body.data.items.length).toBe(1);
//     expect(hist.body.data.items[0]).toMatchObject({ quantity: 3, previousStock: 10, newStock: 7 });
//     const res = await bill({ manualDiscountPercent: 50 }, 'k-3');
//     expect(res.status).toBe(403);
//   });

//   test('invoice JSON + PDF are generated and snapshots survive product edits', async () => {
//     const sale = (await admin.get('/api/sales')).body.data.items[0];
//     await admin.put(`/api/items/${item._id}`).send({
//       productName: 'Renamed Jacket', itemId: 'D01', sku: 'DAN-01', category: category._id, purchasePrice: rupees(900), sellingPrice: rupees(9999),
//     });
//     const inv = await admin.get(`/api/sales/${sale._id}/invoice`);
//     expect(inv.status).toBe(200);
//     expect(inv.body.data.invoice.itemsSnapshot[0].productName).toBe('Daniel Jacket');
//     expect(inv.body.data.invoice.itemsSnapshot[0].unitPrice).toBe(rupees(1500));
//     const pdf = await admin.get(`/api/sales/${sale._id}/invoice?format=pdf`).buffer(true).parse((res, cb) => {
//       const chunks = [];
//       res.on('data', (c) => chunks.push(c));
//       res.on('end', () => cb(null, Buffer.concat(chunks)));
//     });
//     expect(pdf.headers['content-type']).toMatch(/application\/pdf/);
//     expect(pdf.body.slice(0, 4).toString()).toBe('%PDF');
//     // restore the original price for later tests
//     await admin.put(`/api/items/${item._id}`).send({
//       productName: 'Daniel Jacket', itemId: 'D01', sku: 'DAN-01', category: category._id, purchasePrice: rupees(900), sellingPrice: rupees(1500),
//     });
//   });

//   test('a seller only sees their own sales; inactive counters cannot bill', async () => {
//     expect((await seller.get('/api/sales')).body.data.pagination.total).toBe(1);
//     await admin.patch(`/api/counters/${counter._id}/status`).send({ status: 'INACTIVE' });
//     expect((await bill({}, 'k-4')).status).toBe(409);
//     await admin.patch(`/api/counters/${counter._id}/status`).send({ status: 'ACTIVE' });
//   });
// });

// describe('Inventory', () => {
//   test('stock-in, adjustment, and negative stock is impossible', async () => {
//     expect((await admin.post('/api/inventory/stock-in').send({ itemId: item._id, quantity: 5, reason: 'Purchase' })).status).toBe(201);
//     expect(await stockOf(item._id)).toBe(12);
//     expect((await admin.post('/api/inventory/adjustment').send({ itemId: item._id, type: 'OUT', quantity: 2, reason: 'Damaged' })).status).toBe(201);
//     expect(await stockOf(item._id)).toBe(10);
//     expect((await admin.post('/api/inventory/adjustment').send({ itemId: item._id, type: 'OUT', quantity: 999, reason: 'Oops' })).status).toBe(409);
//     expect((await admin.post('/api/inventory/adjustment').send({ itemId: item._id, type: 'OUT', quantity: 1 })).status).toBe(400);
//     expect(await stockOf(item._id)).toBe(10);
//   });

//   test('low stock list reflects minimum stock', async () => {
//     await admin.post('/api/inventory/adjustment').send({ itemId: item._id, type: 'OUT', quantity: 8, reason: 'Count correction' });
//     const low = await admin.get('/api/inventory/low-stock');
//     expect(low.body.data.items.map((i) => i.itemId)).toContain('D01');
//     await admin.post('/api/inventory/stock-in').send({ itemId: item._id, quantity: 8, reason: 'Restock' });
//   });
// });

// describe('Coupons', () => {
//   test('validated on the backend: valid, expired, minimum amount', async () => {
//     const day = 86400000;
//     await admin.post('/api/offers').send({ name: '10%', couponCode: 'save10', discountType: 'PERCENTAGE', discountValue: 10, minimumOrderAmount: rupees(1000), maximumDiscount: rupees(100), startDate: new Date(Date.now() - day), endDate: new Date(Date.now() + day) });
//     await admin.post('/api/offers').send({ name: 'Old', couponCode: 'OLD', discountType: 'FIXED', discountValue: rupees(50), startDate: new Date(Date.now() - 3 * day), endDate: new Date(Date.now() - day) });
//     const ok = await customer.post('/api/offers/validate').send({ couponCode: 'SAVE10', items: [{ itemId: item._id, quantity: 2 }] });
//     expect(ok.status).toBe(200);
//     expect(ok.body.data.totals.couponDiscount).toBe(rupees(100)); // capped
//     expect((await customer.post('/api/offers/validate').send({ couponCode: 'OLD', items: [{ itemId: item._id, quantity: 1 }] })).status).toBe(400);
//     expect((await customer.post('/api/offers/validate').send({ couponCode: 'NOPE', items: [{ itemId: item._id, quantity: 1 }] })).status).toBe(400);
//     expect((await customer.post('/api/offers/validate').send({ couponCode: 'SAVE10', items: [{ itemId: item._id, quantity: 0 }] })).status).toBe(400);
//   });
// });

// describe('Online orders, cancellation and returns', () => {
//   let order;
//   const shipping = { name: 'Neha', mobile: '9876543210', line1: '5 Park St', city: 'Kanpur', state: 'UP', pincode: '208001' };
//   const place = (qty, key, extra = {}) =>
//     customer.post('/api/orders').set('Idempotency-Key', key).send({ items: [{ itemId: item._id, quantity: qty }], payment: { method: 'COD' }, shipping, ...extra });

//   test('checkout: COD stays PENDING, stock is deducted, invoice exists, duplicate click is ignored', async () => {
//     const before = await stockOf(item._id);
//     const res = await place(2, 'o-1', { couponCode: 'SAVE10' });
//     expect(res.status).toBe(201);
//     order = res.body.data.order;
//     expect(order.orderStatus).toBe('PENDING');
//     expect(order.payment).toMatchObject({ method: 'COD', status: 'PENDING', amountPaid: 0 });
//     expect(order.discount).toBe(rupees(100));
//     expect(await stockOf(item._id)).toBe(before - 2);
//     const dup = await place(2, 'o-1', { couponCode: 'SAVE10' });
//     expect(dup.body.data.duplicate).toBe(true);
//     expect(await stockOf(item._id)).toBe(before - 2);
//     const inv = await customer.get(`/api/orders/${order._id}/invoice`);
//     expect(inv.status).toBe(200);
//     expect(inv.body.data.invoice.amountDue).toBe(order.grandTotal);
//   });

//   test('customers only see their own orders', async () => {
//     expect((await customer.get('/api/orders/my')).body.data.items.length).toBe(1);
//     const other = h.agent();
//     await other.post('/api/auth/register').send({ name: 'Other One', username: 'other', email: 'o@test.com', mobile: '9822222222', password: 'Other@12345', confirmPassword: 'Other@12345' });
//     expect((await other.get(`/api/orders/${order._id}`)).status).toBe(404);
//   });

//   test('status transitions are validated and cancellation restores stock', async () => {
//     expect((await admin.patch(`/api/orders/${order._id}/status`).send({ status: 'SHIPPED' })).status).toBe(409);
//     expect((await admin.patch(`/api/orders/${order._id}/status`).send({ status: 'CANCELLED' })).status).toBe(400);
//     const stockBefore = await stockOf(item._id);
//     const res = await customer.patch(`/api/orders/${order._id}/cancel`).send({ reason: 'Changed my mind' });
//     expect(res.status).toBe(200);
//     expect(res.body.data.order.orderStatus).toBe('CANCELLED');
//     expect(await stockOf(item._id)).toBe(stockBefore + 2);
//     expect((await customer.patch(`/api/orders/${order._id}/cancel`).send({})).status).toBe(409); // not twice
//     expect(await stockOf(item._id)).toBe(stockBefore + 2);
//   });

//   test('delivered order: COD collected, cannot be cancelled, can be returned once', async () => {
//     const res = await place(2, 'o-2');
//     order = res.body.data.order;
//     for (const status of ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED']) {
//       expect((await admin.patch(`/api/orders/${order._id}/status`).send({ status })).status).toBe(200);
//     }
//     const full = (await admin.get(`/api/orders/${order._id}`)).body.data.order;
//     expect(full.payment.status).toBe('SUCCESS');
//     expect((await admin.patch(`/api/orders/${order._id}/cancel`).send({})).status).toBe(409);

//     const stockBefore = await stockOf(item._id);
//     const over = await customer.post('/api/returns').send({ saleId: order.sale, items: [{ lineIndex: 0, quantity: 3 }], reason: 'Too many' });
//     expect(over.status).toBe(409);
//     const req = await customer.post('/api/returns').set('Idempotency-Key', 'r-1').send({ saleId: order.sale, items: [{ lineIndex: 0, quantity: 1 }], reason: 'Defective' });
//     expect(req.status).toBe(201);
//     const ret = req.body.data.return;
//     expect(ret.status).toBe('REQUESTED');
//     expect(ret.refundAmount).toBe(Math.round(full.itemsSnapshot[0].total / 2));
//     expect((await customer.post('/api/returns').set('Idempotency-Key', 'r-1').send({ saleId: order.sale, items: [{ lineIndex: 0, quantity: 1 }], reason: 'Defective' })).body.data.duplicate).toBe(true);
//     // remaining returnable = 1, so a second unit is allowed but a third is not
//     expect((await admin.post('/api/returns').send({ saleId: order.sale, items: [{ lineIndex: 0, quantity: 2 }], reason: 'x y z' })).status).toBe(409);

//     expect((await admin.patch(`/api/returns/${ret._id}/status`).send({ status: 'COMPLETED' })).status).toBe(409); // must approve first
//     expect((await admin.patch(`/api/returns/${ret._id}/status`).send({ status: 'APPROVED', restock: true })).status).toBe(200);
//     const done = await admin.patch(`/api/returns/${ret._id}/status`).send({ status: 'COMPLETED', restock: true });
//     expect(done.status).toBe(200);
//     expect(await stockOf(item._id)).toBe(stockBefore + 1);
//     expect((await admin.patch(`/api/returns/${ret._id}/status`).send({ status: 'COMPLETED' })).status).toBe(409); // no double processing
//     expect(await stockOf(item._id)).toBe(stockBefore + 1);

//     // refund is recorded separately and stays PENDING until confirmed
//     const refunds = (await admin.get('/api/payments?kind=REFUND')).body.data.items;
//     expect(refunds.length).toBe(1);
//     expect(refunds[0].status).toBe('PENDING');
//     expect(refunds[0].amount).toBe(ret.refundAmount);
//     expect((await admin.post(`/api/payments/${refunds[0]._id}/confirm-refund`).send({})).status).toBe(200);
//     expect((await admin.post(`/api/payments/${refunds[0]._id}/confirm-refund`).send({})).body.data.duplicate).toBe(true);
//     const parent = (await admin.get(`/api/payments/${refunds[0].refundOf}`)).body.data.payment;
//     expect(parent.status).toBe('PARTIALLY_REFUNDED');
//   });

//   test('returns without restock do not change stock', async () => {
//     const res = await place(1, 'o-3');
//     const o = res.body.data.order;
//     for (const status of ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED']) await admin.patch(`/api/orders/${o._id}/status`).send({ status });
//     const r = (await customer.post('/api/returns').send({ saleId: o.sale, items: [{ lineIndex: 0, quantity: 1 }], reason: 'Wrong size', restock: false })).body.data.return;
//     const before = await stockOf(item._id);
//     await admin.patch(`/api/returns/${r._id}/status`).send({ status: 'APPROVED' });
//     await admin.patch(`/api/returns/${r._id}/status`).send({ status: 'COMPLETED' });
//     expect(await stockOf(item._id)).toBe(before);
//     const sale = (await admin.get(`/api/sales/${o.sale}`)).body.data.sale;
//     expect(sale.status).toBe('RETURNED');
//   });
// });

// describe('Reports & settings', () => {
//   test('dashboard and reports read real data', async () => {
//     const dash = await admin.get('/api/reports/dashboard');
//     expect(dash.status).toBe(200);
//     expect(dash.body.data.cards.totalProducts).toBe(1);
//     expect(dash.body.data.cards.totalSales.count).toBeGreaterThan(0);
//     for (const p of ['sales', 'products', 'customers', 'sellers', 'counters', 'inventory', 'payments']) {
//       const r = await admin.get(`/api/reports/${p}`);
//       expect(r.status).toBe(200);
//       expect(r.body.data.definitions).toBeDefined();
//     }
//     const csv = await admin.get('/api/reports/sales?format=csv');
//     expect(csv.headers['content-type']).toMatch(/text\/csv/);
//     expect((await admin.get('/api/reports/sales?from=bad')).status).toBe(400);
//   });

//   test('sales CSV export and settings update', async () => {
//     const csv = await admin.get('/api/sales/export');
//     expect(csv.text.split('\n')[0]).toContain('Invoice No');
//     const s = await admin.put('/api/settings').send({ storeName: 'Test Store', lowStockThreshold: 3 });
//     expect(s.status).toBe(200);
//     expect(s.body.data.settings.storeName).toBe('Test Store');
//     expect((await seller.put('/api/settings').send({ storeName: 'Hack' })).status).toBe(403);
//   });
// });



//----------------------new code --------------------------



const h = require("./setup");

jest.setTimeout(120000);

let admin;
let seller;
let customer;
let category;
let item;
let counter;
let sellerUser;
let customerDoc;

const rupees = (n) => Math.round(n * 100);

const stockOf = async (id) => (await admin.get(`/api/items/${id}`)).body.data.item.stock;

beforeAll(async () => {
  await h.start();
  await h.createAdmin();
  admin = await h.login("admin@test.com", "Admin@12345");
});

afterAll(async () => {
  await h.stop();
});

describe("Authentication & roles", () => {
  test("public signup always creates a CUSTOMER (role in body is ignored)", async () => {
    const a = h.agent();

    const res = await a.post("/api/auth/register").send({
      name: "Neha Customer",
      username: "neha",
      email: "neha@test.com",
      mobile: "9876543210",
      password: "Neha@12345",
      confirmPassword: "Neha@12345",
      role: "ADMIN",
    });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe("CUSTOMER");
    expect(res.body.data.user.password).toBeUndefined();

    customer = a;
  });

  test("duplicate email / username / mobile are rejected", async () => {
    const base = {
      name: "Dup",
      password: "Neha@12345",
      confirmPassword: "Neha@12345",
    };

    const dupEmail = await h
      .agent()
      .post("/api/auth/register")
      .send({
        ...base,
        username: "x11",
        email: "neha@test.com",
        mobile: "9876500001",
      });

    const dupUser = await h
      .agent()
      .post("/api/auth/register")
      .send({
        ...base,
        username: "neha",
        email: "x2@test.com",
        mobile: "9876500002",
      });

    const dupMobile = await h
      .agent()
      .post("/api/auth/register")
      .send({
        ...base,
        username: "x33",
        email: "x3@test.com",
        mobile: "9876543210",
      });

    expect([dupEmail.status, dupUser.status, dupMobile.status]).toEqual([409, 409, 409]);
  });

  test("weak password / mismatch / bad mobile fail validation", async () => {
    const res = await h.agent().post("/api/auth/register").send({
      name: "Bad",
      username: "bad",
      email: "bad@test.com",
      mobile: "123",
      password: "weak",
      confirmPassword: "other",
    });

    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(1);
  });

  test("invalid login -> 401; protected route without cookie -> 401", async () => {
    const bad = await h.agent().post("/api/auth/login").send({
      identifier: "neha",
      password: "wrong",
    });

    expect(bad.status).toBe(401);

    const noAuth = await h.agent().get("/api/auth/me");

    expect(noAuth.status).toBe(401);
  });

  test("login works with username or email, cookie is HTTP-only, logout clears it", async () => {
    const a = h.agent();

    const res = await a.post("/api/auth/login").send({
      identifier: "NEHA",
      password: "Neha@12345",
    });

    expect(res.status).toBe(200);
    expect(res.headers["set-cookie"].join(";")).toMatch(/HttpOnly/i);
    expect((await a.get("/api/auth/me")).status).toBe(200);

    await a.post("/api/auth/logout");

    expect((await a.get("/api/auth/me")).status).toBe(401);
  });

  test("customer cannot reach admin APIs", async () => {
    expect((await customer.get("/api/reports/dashboard")).status).toBe(403);
    expect((await customer.get("/api/customers")).status).toBe(403);

    expect(
      (
        await customer.post("/api/categories").send({
          categoryName: "X",
          categoryCode: "XX",
        })
      ).status,
    ).toBe(403);

    expect((await customer.get("/api/inventory")).status).toBe(403);
  });
});

describe("Master data", () => {
  test("category CRUD, unique code, and deletion guard", async () => {
    const res = await admin.post("/api/categories").send({
      categoryName: "Jacket",
      categoryCode: "cat01",
    });

    expect(res.status).toBe(201);

    category = res.body.data.category;

    expect(category.categoryCode).toBe("CAT01");

    expect(
      (
        await admin.post("/api/categories").send({
          categoryName: "Other",
          categoryCode: "CAT01",
        })
      ).status,
    ).toBe(409);

    const upd = await admin.put(`/api/categories/${category._id}`).send({
      categoryName: "Jackets",
      categoryCode: "CAT01",
    });

    expect(upd.status).toBe(200);
    expect(upd.body.data.category.categoryName).toBe("Jackets");
  });

  test("product validation: negative price, unknown category, duplicate item id / sku", async () => {
    const base = {
      productName: "Daniel Jacket",
      itemId: "D01",
      sku: "DAN-01",
      category: category._id,
      purchasePrice: rupees(900),
      sellingPrice: rupees(1500),
      taxRate: 12,
      stock: 10,
      minimumStock: 2,
    };

    expect((await admin.post("/api/items").send({ ...base, sellingPrice: -5 })).status).toBe(400);

    expect((await admin.post("/api/items").send({ ...base, stock: -1 })).status).toBe(400);

    expect(
      (
        await admin.post("/api/items").send({
          ...base,
          category: "507f1f77bcf86cd799439011",
        })
      ).status,
    ).toBe(400);

    const ok = await admin.post("/api/items").send(base);

    expect(ok.status).toBe(201);

    item = ok.body.data.item;

    expect((await admin.post("/api/items").send({ ...base, sku: "OTHER-1" })).status).toBe(409); // duplicate item id

    expect((await admin.post("/api/items").send({ ...base, itemId: "D02" })).status).toBe(409); // duplicate SKU
  });

  test("category with products cannot be deleted", async () => {
    expect((await admin.delete(`/api/categories/${category._id}`)).status).toBe(409);
  });

  test("seller + counter assignment; inactive counter is rejected later", async () => {
    const s = await admin.post("/api/users").send({
      name: "Rahul",
      username: "rahul",
      email: "rahul@test.com",
      mobile: "9111111111",
      password: "Seller@12345",
      role: "SELLER",
    });

    expect(s.status).toBe(201);

    sellerUser = s.body.data.user;

    const c = await admin.post("/api/counters").send({
      counterName: "Main Counter",
      counterCode: "c01",
      assignedSeller: sellerUser._id,
    });

    expect(c.status).toBe(201);

    counter = c.body.data.counter;

    expect(counter.assignedSeller._id).toBe(sellerUser._id);

    seller = await h.login("rahul@test.com", "Seller@12345");

    expect((await seller.get("/api/counters/my")).body.data.counter._id).toBe(counter._id);

    expect((await seller.get("/api/users")).status).toBe(403);
  });

  test("customers: duplicate mobile blocked; seller can create and search", async () => {
    const c1 = await seller.post("/api/customers").send({
      name: "Rahul Sharma",
      mobile: "+91 98765 11111",
    });

    expect(c1.status).toBe(201);

    customerDoc = c1.body.data.customer;

    expect(customerDoc.mobile).toBe("9876511111");

    const dup = await seller.post("/api/customers").send({
      name: "Another",
      mobile: "9876511111",
    });

    expect(dup.status).toBe(409);
    expect(dup.body.data.existing._id).toBe(customerDoc._id);

    const found = await seller.get("/api/customers?q=98765111");

    expect(found.body.data.items.length).toBe(1);
  });
});

describe("POS billing", () => {
  const bill = (extra = {}, key) => {
    const r = seller.post("/api/sales/pos");

    if (key) {
      r.set("Idempotency-Key", key);
    }

    return r.send({
      customerId: customerDoc._id,
      items: [
        {
          itemId: item._id,
          quantity: 3,
        },
      ],
      payment: {
        method: "CASH",
      },
      ...extra,
    });
  };

  test("server calculates totals (client cannot set prices) and reduces stock", async () => {
    const res = await bill(
      {
        unitPrice: 1,
        grandTotal: 1,
        items: [
          {
            itemId: item._id,
            quantity: 3,
            unitPrice: 1,
          },
        ],
      },
      "k-1",
    );

    expect(res.status).toBe(201);

    const sale = res.body.data.sale;

    expect(sale.subtotal).toBe(rupees(1500) * 3);

    expect(sale.tax).toBe(Math.round(rupees(1500) * 3 * 0.12));

    expect(sale.grandTotal).toBe(sale.subtotal + sale.tax);
    expect(sale.saleType).toBe("COUNTER");
    expect(sale.counterSnapshot.counterCode).toBe("C01");
    expect(sale.customerSnapshot.name).toBe("Rahul Sharma");

    expect(await stockOf(item._id)).toBe(7);
  });

  test("double click / retry with the same Idempotency-Key does not create a second sale", async () => {
    const again = await bill({}, "k-1");

    expect(again.status).toBe(201);
    expect(again.body.data.duplicate).toBe(true);

    expect(await stockOf(item._id)).toBe(7);

    const list = await admin.get("/api/sales?saleType=COUNTER");

    expect(list.body.data.pagination.total).toBe(1);
  });

  test("overselling is rejected and nothing changes", async () => {
    const res = await bill(
      {
        items: [
          {
            itemId: item._id,
            quantity: 8,
          },
        ],
      },
      "k-2",
    );

    expect(res.status).toBe(409);
    expect(await stockOf(item._id)).toBe(7);
  });

  test("stock history records the sale; seller manual discount is capped", async () => {
    const hist = await admin.get(`/api/inventory/history?itemId=${item._id}&type=SALE_OUT`);

    expect(hist.body.data.items.length).toBe(1);

    expect(hist.body.data.items[0]).toMatchObject({
      quantity: 3,
      previousStock: 10,
      newStock: 7,
    });

    const res = await bill(
      {
        manualDiscountPercent: 50,
      },
      "k-3",
    );

    expect(res.status).toBe(403);
  });

  test("invoice JSON + PDF are generated and snapshots survive product edits", async () => {
    const sale = (await admin.get("/api/sales")).body.data.items[0];

    await admin.put(`/api/items/${item._id}`).send({
      productName: "Renamed Jacket",
      itemId: "D01",
      sku: "DAN-01",
      category: category._id,
      purchasePrice: rupees(900),
      sellingPrice: rupees(9999),
    });

    const inv = await admin.get(`/api/sales/${sale._id}/invoice`);

    expect(inv.status).toBe(200);

    expect(inv.body.data.invoice.itemsSnapshot[0].productName).toBe("Daniel Jacket");

    expect(inv.body.data.invoice.itemsSnapshot[0].unitPrice).toBe(rupees(1500));

    const pdf = await admin
      .get(`/api/sales/${sale._id}/invoice?format=pdf`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];

        res.on("data", (c) => chunks.push(c));

        res.on("end", () => {
          cb(null, Buffer.concat(chunks));
        });
      });

    expect(pdf.headers["content-type"]).toMatch(/application\/pdf/);
    expect(pdf.body.slice(0, 4).toString()).toBe("%PDF");

    // Restore the original price for later tests.
    await admin.put(`/api/items/${item._id}`).send({
      productName: "Daniel Jacket",
      itemId: "D01",
      sku: "DAN-01",
      category: category._id,
      purchasePrice: rupees(900),
      sellingPrice: rupees(1500),
    });
  });

  test("a seller only sees their own sales; inactive counters cannot bill", async () => {
    expect((await seller.get("/api/sales")).body.data.pagination.total).toBe(1);

    await admin.patch(`/api/counters/${counter._id}/status`).send({ status: "INACTIVE" });

    expect((await bill({}, "k-4")).status).toBe(409);

    await admin.patch(`/api/counters/${counter._id}/status`).send({ status: "ACTIVE" });
  });
});

describe("Inventory", () => {
  test("stock-in, adjustment, and negative stock is impossible", async () => {
    expect(
      (
        await admin.post("/api/inventory/stock-in").send({
          itemId: item._id,
          quantity: 5,
          reason: "Purchase",
        })
      ).status,
    ).toBe(201);

    expect(await stockOf(item._id)).toBe(12);

    expect(
      (
        await admin.post("/api/inventory/adjustment").send({
          itemId: item._id,
          type: "OUT",
          quantity: 2,
          reason: "Damaged",
        })
      ).status,
    ).toBe(201);

    expect(await stockOf(item._id)).toBe(10);

    expect(
      (
        await admin.post("/api/inventory/adjustment").send({
          itemId: item._id,
          type: "OUT",
          quantity: 999,
          reason: "Oops",
        })
      ).status,
    ).toBe(409);

    expect(
      (
        await admin.post("/api/inventory/adjustment").send({
          itemId: item._id,
          type: "OUT",
          quantity: 1,
        })
      ).status,
    ).toBe(400);

    expect(await stockOf(item._id)).toBe(10);
  });

  test("low stock list reflects minimum stock", async () => {
    await admin.post("/api/inventory/adjustment").send({
      itemId: item._id,
      type: "OUT",
      quantity: 8,
      reason: "Count correction",
    });

    const low = await admin.get("/api/inventory/low-stock");

    expect(low.body.data.items.map((i) => i.itemId)).toContain("D01");

    await admin.post("/api/inventory/stock-in").send({
      itemId: item._id,
      quantity: 8,
      reason: "Restock",
    });
  });
});

describe("Coupons", () => {
  test("validated on the backend: valid, expired, minimum amount", async () => {
    const day = 86400000;

    await admin.post("/api/offers").send({
      name: "10%",
      couponCode: "save10",
      discountType: "PERCENTAGE",
      discountValue: 10,
      minimumOrderAmount: rupees(1000),
      maximumDiscount: rupees(100),
      startDate: new Date(Date.now() - day),
      endDate: new Date(Date.now() + day),
    });

    await admin.post("/api/offers").send({
      name: "Old",
      couponCode: "OLD",
      discountType: "FIXED",
      discountValue: rupees(50),
      startDate: new Date(Date.now() - 3 * day),
      endDate: new Date(Date.now() - day),
    });

    const ok = await customer.post("/api/offers/validate").send({
      couponCode: "SAVE10",
      items: [
        {
          itemId: item._id,
          quantity: 2,
        },
      ],
    });

    expect(ok.status).toBe(200);
    expect(ok.body.data.totals.couponDiscount).toBe(rupees(100));

    expect(
      (
        await customer.post("/api/offers/validate").send({
          couponCode: "OLD",
          items: [{ itemId: item._id, quantity: 1 }],
        })
      ).status,
    ).toBe(400);

    expect(
      (
        await customer.post("/api/offers/validate").send({
          couponCode: "NOPE",
          items: [{ itemId: item._id, quantity: 1 }],
        })
      ).status,
    ).toBe(400);

    expect(
      (
        await customer.post("/api/offers/validate").send({
          couponCode: "SAVE10",
          items: [{ itemId: item._id, quantity: 0 }],
        })
      ).status,
    ).toBe(400);
  });
});

describe("Online orders, cancellation and returns", () => {
  let order;

  const shipping = {
    name: "Neha",
    mobile: "9876543210",
    line1: "5 Park St",
    city: "Kanpur",
    state: "UP",
    pincode: "208001",
  };

  const place = (qty, key, extra = {}) =>
    customer
      .post("/api/orders")
      .set("Idempotency-Key", key)
      .send({
        items: [
          {
            itemId: item._id,
            quantity: qty,
          },
        ],
        payment: {
          method: "COD",
        },
        shipping,
        ...extra,
      });

  test("checkout: COD stays PENDING, stock is deducted, invoice exists, duplicate click is ignored", async () => {
    const before = await stockOf(item._id);

    const res = await place(2, "o-1", {
      couponCode: "SAVE10",
    });

    expect(res.status).toBe(201);

    order = res.body.data.order;

    expect(order.orderStatus).toBe("PENDING");

    expect(order.payment).toMatchObject({
      method: "COD",
      status: "PENDING",
      amountPaid: 0,
    });

    expect(order.discount).toBe(rupees(100));
    expect(await stockOf(item._id)).toBe(before - 2);

    const dup = await place(2, "o-1", {
      couponCode: "SAVE10",
    });

    expect(dup.body.data.duplicate).toBe(true);
    expect(await stockOf(item._id)).toBe(before - 2);

    const inv = await customer.get(`/api/orders/${order._id}/invoice`);

    expect(inv.status).toBe(200);
    expect(inv.body.data.invoice.amountDue).toBe(order.grandTotal);
  });

  test("customers only see their own orders", async () => {
    expect((await customer.get("/api/orders/my")).body.data.items.length).toBe(1);

    const other = h.agent();

    await other.post("/api/auth/register").send({
      name: "Other One",
      username: "other",
      email: "o@test.com",
      mobile: "9822222222",
      password: "Other@12345",
      confirmPassword: "Other@12345",
    });

    expect((await other.get(`/api/orders/${order._id}`)).status).toBe(404);
  });

  test("status transitions are validated and cancellation restores stock", async () => {
    expect(
      (await admin.patch(`/api/orders/${order._id}/status`).send({ status: "SHIPPED" })).status,
    ).toBe(409);

    expect(
      (await admin.patch(`/api/orders/${order._id}/status`).send({ status: "CANCELLED" })).status,
    ).toBe(400);

    const stockBefore = await stockOf(item._id);

    const res = await customer.patch(`/api/orders/${order._id}/cancel`).send({
      reason: "Changed my mind",
    });

    expect(res.status).toBe(200);
    expect(res.body.data.order.orderStatus).toBe("CANCELLED");

    expect(await stockOf(item._id)).toBe(stockBefore + 2);

    expect((await customer.patch(`/api/orders/${order._id}/cancel`).send({})).status).toBe(409);

    expect(await stockOf(item._id)).toBe(stockBefore + 2);
  });

  test("delivered order: COD collected, cannot be cancelled, can be returned once", async () => {
    const res = await place(2, "o-2");

    order = res.body.data.order;

    for (const status of ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"]) {
      expect((await admin.patch(`/api/orders/${order._id}/status`).send({ status })).status).toBe(
        200,
      );
    }

    const full = (await admin.get(`/api/orders/${order._id}`)).body.data.order;

    expect(full.payment.status).toBe("SUCCESS");

    expect((await admin.patch(`/api/orders/${order._id}/cancel`).send({})).status).toBe(409);

    const stockBefore = await stockOf(item._id);

    const over = await customer.post("/api/returns").send({
      saleId: order.sale,
      items: [
        {
          lineIndex: 0,
          quantity: 3,
        },
      ],
      reason: "Too many",
    });

    expect(over.status).toBe(409);

    const req = await customer
      .post("/api/returns")
      .set("Idempotency-Key", "r-1")
      .send({
        saleId: order.sale,
        items: [
          {
            lineIndex: 0,
            quantity: 1,
          },
        ],
        reason: "Defective",
      });

    expect(req.status).toBe(201);

    const ret = req.body.data.return;

    expect(ret.status).toBe("REQUESTED");

    expect(ret.refundAmount).toBe(Math.round(full.itemsSnapshot[0].total / 2));

    expect(
      (
        await customer
          .post("/api/returns")
          .set("Idempotency-Key", "r-1")
          .send({
            saleId: order.sale,
            items: [
              {
                lineIndex: 0,
                quantity: 1,
              },
            ],
            reason: "Defective",
          })
      ).body.data.duplicate,
    ).toBe(true);

    // Remaining returnable = 1, so a second unit is allowed but a third is not.
    expect(
      (
        await admin.post("/api/returns").send({
          saleId: order.sale,
          items: [
            {
              lineIndex: 0,
              quantity: 2,
            },
          ],
          reason: "x y z",
        })
      ).status,
    ).toBe(409);

    expect(
      (await admin.patch(`/api/returns/${ret._id}/status`).send({ status: "COMPLETED" })).status,
    ).toBe(409);

    expect(
      (
        await admin.patch(`/api/returns/${ret._id}/status`).send({
          status: "APPROVED",
          restock: true,
        })
      ).status,
    ).toBe(200);

    const done = await admin.patch(`/api/returns/${ret._id}/status`).send({
      status: "COMPLETED",
      restock: true,
    });

    expect(done.status).toBe(200);
    expect(await stockOf(item._id)).toBe(stockBefore + 1);

    expect(
      (await admin.patch(`/api/returns/${ret._id}/status`).send({ status: "COMPLETED" })).status,
    ).toBe(409);

    expect(await stockOf(item._id)).toBe(stockBefore + 1);

    // Refund is recorded separately and stays PENDING until confirmed.
    const refunds = (await admin.get("/api/payments?kind=REFUND")).body.data.items;

    expect(refunds.length).toBe(1);
    expect(refunds[0].status).toBe("PENDING");
    expect(refunds[0].amount).toBe(ret.refundAmount);

    expect(
      (await admin.post(`/api/payments/${refunds[0]._id}/confirm-refund`).send({})).status,
    ).toBe(200);

    expect(
      (await admin.post(`/api/payments/${refunds[0]._id}/confirm-refund`).send({})).body.data
        .duplicate,
    ).toBe(true);

    const parent = (await admin.get(`/api/payments/${refunds[0].refundOf}`)).body.data.payment;

    expect(parent.status).toBe("PARTIALLY_REFUNDED");
  });

  test("returns without restock do not change stock", async () => {
    const res = await place(1, "o-3");

    const o = res.body.data.order;

    for (const status of ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"]) {
      await admin.patch(`/api/orders/${o._id}/status`).send({ status });
    }

    const r = (
      await customer.post("/api/returns").send({
        saleId: o.sale,
        items: [
          {
            lineIndex: 0,
            quantity: 1,
          },
        ],
        reason: "Wrong size",
        restock: false,
      })
    ).body.data.return;

    const before = await stockOf(item._id);

    await admin.patch(`/api/returns/${r._id}/status`).send({ status: "APPROVED" });

    await admin.patch(`/api/returns/${r._id}/status`).send({ status: "COMPLETED" });

    expect(await stockOf(item._id)).toBe(before);

    const sale = (await admin.get(`/api/sales/${o.sale}`)).body.data.sale;

    expect(sale.status).toBe("RETURNED");
  });
});

describe("Reports & settings", () => {
  test("dashboard and reports read real data", async () => {
    const dash = await admin.get("/api/reports/dashboard");

    expect(dash.status).toBe(200);
    expect(dash.body.data.cards.totalProducts).toBe(1);

    expect(dash.body.data.cards.totalSales.count).toBeGreaterThan(0);

    for (const p of [
      "sales",
      "products",
      "customers",
      "sellers",
      "counters",
      "inventory",
      "payments",
    ]) {
      const r = await admin.get(`/api/reports/${p}`);

      expect(r.status).toBe(200);
      expect(r.body.data.definitions).toBeDefined();
    }

    const csv = await admin.get("/api/reports/sales?format=csv");

    expect(csv.headers["content-type"]).toMatch(/text\/csv/);

    expect((await admin.get("/api/reports/sales?from=bad")).status).toBe(400);
  });

  test("sales CSV export and settings update", async () => {
    const csv = await admin.get("/api/sales/export");

    expect(csv.text.split("\n")[0]).toContain("Invoice No");

    const s = await admin.put("/api/settings").send({
      storeName: "Test Store",
      lowStockThreshold: 3,
    });

    expect(s.status).toBe(200);
    expect(s.body.data.settings.storeName).toBe("Test Store");

    expect(
      (
        await seller.put("/api/settings").send({
          storeName: "Hack",
        })
      ).status,
    ).toBe(403);
  });
});
