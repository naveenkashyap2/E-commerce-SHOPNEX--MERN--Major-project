// All money in the system is stored and calculated as integer paise.
const toPaise = (rupees) => Math.round((Number(rupees) + Number.EPSILON) * 100);
const fromPaise = (paise) => Number(paise) / 100;
const pct = (amountPaise, percent) => Math.round((amountPaise * Number(percent || 0)) / 100);
const formatINR = (paise) =>
  `Rs. ${fromPaise(paise).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

module.exports = { toPaise, fromPaise, pct, formatINR };
