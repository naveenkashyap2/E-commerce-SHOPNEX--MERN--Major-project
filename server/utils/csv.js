const cell = (v) => {
  if (v === null || v === undefined) return '';
  let s = v instanceof Date ? v.toISOString() : String(v);
  // neutralise spreadsheet formula injection for text values
  if (typeof v === 'string' && /^[=+\-@]/.test(s)) s = `'${s}`;
  if (/[",\n\r]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
};

/**
 * columns: [{ key, label, type?: 'money'|'number'|'text'|'date', value?: (row)=>any }]
 * money values are integer paise and are exported as rupees with 2 decimals.
 */
function toCsv(columns, rows) {
  const head = columns.map((c) => cell(c.label)).join(',');
  const lines = rows.map((r) =>
    columns
      .map((c) => {
        let v = c.value ? c.value(r) : r[c.key];
        if (c.type === 'money' && v !== null && v !== undefined && v !== '') v = (Number(v) / 100).toFixed(2);
        return cell(v);
      })
      .join(',')
  );
  return [head, ...lines].join('\r\n');
}

function sendCsv(res, filename, columns, rows) {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(`﻿${toCsv(columns, rows)}`);
}

module.exports = { toCsv, sendCsv };
