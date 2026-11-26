const PDFDocument = require('pdfkit');
const Invoice = require('../models/Invoice');
const { formatINR } = require('../utils/money');
const { formatDateTime } = require('../utils/date');

const plain = (d) => (d && typeof d.toObject === 'function' ? d.toObject() : d);

/** Builds (does not save) the immutable invoice document for a sale. Server-controlled data only. */
function buildInvoice(sale, settings) {
  const s = plain(sale);
  return new Invoice({
    invoiceNumber: s.invoiceNumber,
    sale: s._id,
    order: s.order,
    saleType: s.saleType,
    customerSnapshot: s.customerSnapshot,
    shippingAddressSnapshot: s.shippingAddressSnapshot,
    itemsSnapshot: s.itemsSnapshot,
    totalsSnapshot: {
      subtotal: s.subtotal,
      discount: s.discount,
      tax: s.tax,
      deliveryCharge: s.deliveryCharge,
      grandTotal: s.grandTotal,
    },
    paymentMethod: s.payment && s.payment.method,
    sellerSnapshot: s.sellerSnapshot,
    counterSnapshot: s.counterSnapshot,
    storeSnapshot: {
      storeName: settings.storeName,
      storeLogo: settings.storeLogo,
      address: settings.address,
      phone: settings.phone,
      email: settings.email,
      gstin: settings.gstin,
      returnPolicy: settings.returnPolicy,
    },
    issuedAt: new Date(),
  });
}

/** Invoice snapshot + live payment status (the snapshot itself never changes). */
function presentInvoice(invoice, sale) {
  const inv = plain(invoice);
  const s = plain(sale);
  const pay = s.payment || {};
  const cancelled = s.status === 'CANCELLED';
  const amountPaid = pay.amountPaid || 0;
  return {
    ...inv,
    saleId: s._id,
    orderNumber: s.orderNumber,
    saleStatus: s.status,
    paymentMethod: pay.method || inv.paymentMethod,
    paymentStatus: pay.status,
    amountPaid,
    amountDue: cancelled ? 0 : Math.max(0, inv.totalsSnapshot.grandTotal - amountPaid),
  };
}

function renderPdf(view) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    try {
      draw(doc, view);
    } catch (err) {
      reject(err);
      return;
    }
    doc.end();
  });
}

function draw(doc, v) {
  const store = v.storeSnapshot || {};
  const cust = v.customerSnapshot || {};
  const t = v.totalsSnapshot;
  const left = 40;
  const right = 555;

  doc.font('Helvetica-Bold').fontSize(18).text(store.storeName || 'Store', left, 40);
  doc.font('Helvetica').fontSize(9).fillColor('#444');
  if (store.address) doc.text(store.address, left, doc.y, { width: 260 });
  const contact = [store.phone, store.email].filter(Boolean).join('  |  ');
  if (contact) doc.text(contact, left, doc.y, { width: 260 });
  if (store.gstin) doc.text(`GSTIN: ${store.gstin}`, left, doc.y, { width: 260 });

  doc.fillColor('#000').font('Helvetica-Bold').fontSize(14).text('TAX INVOICE', 340, 40, { width: 215, align: 'right' });
  doc.font('Helvetica').fontSize(9);
  const meta = [
    ['Invoice No', v.invoiceNumber],
    ['Date', formatDateTime(v.issuedAt)],
    ['Type', v.saleType === 'ONLINE' ? 'Online order' : 'Counter sale'],
    v.orderNumber ? ['Order No', v.orderNumber] : null,
    ['Payment', `${v.paymentMethod || '-'} (${v.paymentStatus || '-'})`],
  ].filter(Boolean);
  let my = 60;
  meta.forEach(([k, val]) => {
    doc.text(`${k}: ${val}`, 340, my, { width: 215, align: 'right' });
    my += 12;
  });

  let y = Math.max(doc.y, my) + 14;
  doc.moveTo(left, y).lineTo(right, y).strokeColor('#bbb').stroke();
  y += 10;

  doc.font('Helvetica-Bold').fontSize(9).fillColor('#000').text('BILL TO', left, y);
  doc.font('Helvetica').text(
    [cust.name, cust.mobile && `Mobile: ${cust.mobile}`, cust.email, [cust.address, cust.city, cust.state, cust.pincode].filter(Boolean).join(', ')]
      .filter(Boolean)
      .join('\n'),
    left,
    y + 12,
    { width: 250 }
  );
  const afterBill = doc.y;

  let rightY = y;
  if (v.shippingAddressSnapshot && v.shippingAddressSnapshot.line1) {
    const a = v.shippingAddressSnapshot;
    doc.font('Helvetica-Bold').text('DELIVER TO', 310, rightY);
    doc.font('Helvetica').text(
      [a.name, a.mobile, [a.line1, a.line2, a.city, a.state, a.pincode].filter(Boolean).join(', ')].filter(Boolean).join('\n'),
      310,
      rightY + 12,
      { width: 245 }
    );
    rightY = doc.y + 6;
  }
  if (v.sellerSnapshot && v.sellerSnapshot.name) {
    doc.font('Helvetica-Bold').text('SERVED BY', 310, rightY);
    const c = v.counterSnapshot || {};
    doc.font('Helvetica').text(
      `${v.sellerSnapshot.name}${c.counterName ? `\n${c.counterName} (${c.counterCode})` : ''}`,
      310,
      rightY + 12,
      { width: 245 }
    );
    rightY = doc.y;
  }

  y = Math.max(afterBill, rightY) + 14;

  const cols = [
    { label: '#', x: 40, w: 18, align: 'left' },
    { label: 'Product', x: 60, w: 170, align: 'left' },
    { label: 'Qty', x: 232, w: 28, align: 'right' },
    { label: 'Unit', x: 264, w: 62, align: 'right' },
    { label: 'Disc.', x: 330, w: 58, align: 'right' },
    { label: 'Tax', x: 392, w: 58, align: 'right' },
    { label: 'Total', x: 454, w: 101, align: 'right' },
  ];
  const header = () => {
    doc.rect(left, y, right - left, 18).fill('#f1f1f1');
    doc.fillColor('#000').font('Helvetica-Bold').fontSize(8.5);
    cols.forEach((c) => doc.text(c.label, c.x, y + 5, { width: c.w, align: c.align }));
    y += 22;
  };
  header();

  doc.font('Helvetica').fontSize(8.5);
  v.itemsSnapshot.forEach((l, i) => {
    if (y > 730) {
      doc.addPage();
      y = 40;
      header();
      doc.font('Helvetica').fontSize(8.5);
    }
    const variant = [l.size && `Size ${l.size}`, l.color].filter(Boolean).join(', ');
    doc.fillColor('#000').text(String(i + 1), cols[0].x, y, { width: cols[0].w });
    doc.text(l.productName, cols[1].x, y, { width: cols[1].w });
    doc.fillColor('#666').fontSize(7.5).text(`${l.itemId} / ${l.sku}${variant ? ` / ${variant}` : ''}`, cols[1].x, y + 10, { width: cols[1].w });
    doc.fillColor('#000').fontSize(8.5);
    doc.text(String(l.quantity), cols[2].x, y, { width: cols[2].w, align: 'right' });
    doc.text(formatINR(l.unitPrice), cols[3].x, y, { width: cols[3].w, align: 'right' });
    doc.text(formatINR(l.discount), cols[4].x, y, { width: cols[4].w, align: 'right' });
    doc.text(`${formatINR(l.tax)}`, cols[5].x, y, { width: cols[5].w, align: 'right' });
    doc.text(formatINR(l.total), cols[6].x, y, { width: cols[6].w, align: 'right' });
    y += 26;
    doc.moveTo(left, y - 4).lineTo(right, y - 4).strokeColor('#e5e5e5').stroke();
  });

  if (y > 650) {
    doc.addPage();
    y = 40;
  }
  y += 6;
  const totalsRows = [
    ['Subtotal', formatINR(t.subtotal)],
    ['Total Discount', `- ${formatINR(t.discount)}`],
    ['Tax', formatINR(t.tax)],
    ['Delivery Charges', formatINR(t.deliveryCharge)],
  ];
  doc.font('Helvetica').fontSize(9).fillColor('#000');
  totalsRows.forEach(([k, val]) => {
    doc.text(k, 340, y, { width: 110 });
    doc.text(val, 454, y, { width: 101, align: 'right' });
    y += 14;
  });
  doc.font('Helvetica-Bold').fontSize(11);
  doc.text('Grand Total', 340, y + 2, { width: 110 });
  doc.text(formatINR(t.grandTotal), 454, y + 2, { width: 101, align: 'right' });
  y += 22;
  doc.font('Helvetica').fontSize(9);
  doc.text('Amount Paid', 340, y, { width: 110 });
  doc.text(formatINR(v.amountPaid), 454, y, { width: 101, align: 'right' });
  y += 14;
  doc.text('Amount Due', 340, y, { width: 110 });
  doc.text(formatINR(v.amountDue), 454, y, { width: 101, align: 'right' });
  y += 30;

  if (store.returnPolicy) {
    doc.fontSize(8).fillColor('#666').text(`Return policy: ${store.returnPolicy}`, left, y, { width: right - left });
  }
  doc.fontSize(8).fillColor('#666').text('This is a computer generated invoice.', left, doc.y + 6, { width: right - left, align: 'center' });
}

module.exports = { buildInvoice, presentInvoice, renderPdf };
