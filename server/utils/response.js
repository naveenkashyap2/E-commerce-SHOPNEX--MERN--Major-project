const ok = (res, data = {}, message = 'Operation completed successfully', status = 200) =>
  res.status(status).json({ success: true, message, data });

const created = (res, data = {}, message = 'Created successfully') => ok(res, data, message, 201);

const paginated = (res, items, { page, limit, total }, extra = {}, message) =>
  ok(
    res,
    { items, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) }, ...extra },
    message
  );

module.exports = { ok, created, paginated };
