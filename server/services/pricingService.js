// Pure pricing engine (no database access) - every amount is integer paise.
const ApiError = require('../utils/ApiError');
const { pct } = require('../utils/money');

const sum = (arr) => arr.reduce((a, b) => a + b, 0);

/** Splits an integer `total` across `weights` proportionally; the parts always add up to `total`. */
function allocate(total, weights) {
  const out = weights.map(() => 0);
  const weightSum = sum(weights);
  if (total <= 0 || weightSum <= 0) return out;
  let given = 0;
  weights.forEach((w, i) => {
    out[i] = Number((BigInt(total) * BigInt(w)) / BigInt(weightSum));
    given += out[i];
  });
  let remainder = total - given;
  const order = weights.map((w, i) => i).sort((a, b) => weights[b] - weights[a]);
  for (let k = 0; remainder > 0 && k < order.length; k += 1) {
    if (weights[order[k]] > 0) {
      out[order[k]] += 1;
      remainder -= 1;
    }
  }
  return out;
}

function isEligible(offer, row) {
  const cats = (offer.applicableCategories || []).map(String);
  const items = (offer.applicableItems || []).map(String);
  if (!cats.length && !items.length) return true;
  return cats.includes(String(row.categoryId)) || items.includes(String(row.item));
}

/**
 * lines: [{ item, categoryId, productName, itemId, sku, brand, categoryName, size, color,
 *           quantity, unitPrice, discountPercent, taxRate }]
 * offer: validated Offer (plain object or document) or null
 * returns { rows, totals }
 */
function calculate({ lines, offer = null, manualDiscountPercent = 0, delivery = {}, taxEnabled = true }) {
  if (!Array.isArray(lines) || lines.length === 0) throw new ApiError(400, 'Add at least one product');

  const rows = lines.map((l) => {
    if (!Number.isInteger(l.quantity) || l.quantity < 1) throw new ApiError(400, 'Quantity must be a whole number of at least 1');
    if (!Number.isInteger(l.unitPrice) || l.unitPrice < 0) throw new ApiError(400, 'Invalid unit price');
    const grossAmount = l.unitPrice * l.quantity;
    const itemDiscount = pct(grossAmount, l.discountPercent || 0);
    return { ...l, grossAmount, itemDiscount, afterItem: grossAmount - itemDiscount, couponDiscount: 0, manualDiscount: 0 };
  });

  const afterItemTotal = sum(rows.map((r) => r.afterItem));

  // ----- coupon -----
  if (offer) {
    const eligible = rows.map((r) => isEligible(offer, r));
    const base = sum(rows.map((r, i) => (eligible[i] ? r.afterItem : 0)));
    if (base <= 0) throw new ApiError(400, 'This coupon is not applicable to the items in your cart');
    if (afterItemTotal < (offer.minimumOrderAmount || 0)) {
      throw new ApiError(400, `Minimum order amount for this coupon is Rs. ${((offer.minimumOrderAmount || 0) / 100).toFixed(2)}`);
    }
    let raw = offer.discountType === 'PERCENTAGE' ? pct(base, offer.discountValue) : offer.discountValue;
    raw = Math.min(raw, base);
    if (offer.maximumDiscount > 0) raw = Math.min(raw, offer.maximumDiscount);
    const parts = allocate(raw, rows.map((r, i) => (eligible[i] ? r.afterItem : 0)));
    rows.forEach((r, i) => {
      r.couponDiscount = parts[i];
    });
  }

  // ----- manual (seller) discount, applied after item + coupon discounts -----
  const manualPct = Number(manualDiscountPercent) || 0;
  if (manualPct < 0 || manualPct > 100) throw new ApiError(400, 'Invalid discount percentage');
  if (manualPct > 0) {
    const bases = rows.map((r) => r.afterItem - r.couponDiscount);
    const manualTotal = pct(sum(bases), manualPct);
    const parts = allocate(manualTotal, bases);
    rows.forEach((r, i) => {
      r.manualDiscount = parts[i];
    });
  }

  // ----- tax per line on the discounted (taxable) amount -----
  const finalRows = rows.map((r) => {
    const discount = r.itemDiscount + r.couponDiscount + r.manualDiscount;
    const taxableAmount = r.grossAmount - discount;
    const tax = taxEnabled ? pct(taxableAmount, r.taxRate || 0) : 0;
    const { afterItem, discountPercent, ...rest } = r;
    return { ...rest, discount, taxableAmount, tax, total: taxableAmount + tax };
  });

  const subtotal = sum(finalRows.map((r) => r.grossAmount));
  const itemDiscount = sum(finalRows.map((r) => r.itemDiscount));
  const couponDiscount = sum(finalRows.map((r) => r.couponDiscount));
  const manualDiscount = sum(finalRows.map((r) => r.manualDiscount));
  const discount = itemDiscount + couponDiscount + manualDiscount;
  const taxable = subtotal - discount;
  const tax = sum(finalRows.map((r) => r.tax));
  const { charge = 0, freeAbove = 0 } = delivery;
  const deliveryCharge = charge > 0 && !(freeAbove > 0 && taxable >= freeAbove) ? charge : 0;

  return {
    rows: finalRows,
    totals: {
      subtotal,
      itemDiscount,
      couponDiscount,
      manualDiscount,
      discount,
      taxable,
      tax,
      deliveryCharge,
      grandTotal: taxable + tax + deliveryCharge,
    },
  };
}

module.exports = { calculate, allocate, isEligible };
