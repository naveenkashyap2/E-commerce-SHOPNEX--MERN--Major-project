// Strips MongoDB operator injection ({ "$gt": "" }, "a.b") from request input.
function clean(obj) {
  if (Array.isArray(obj)) return obj.forEach(clean);
  if (obj && typeof obj === 'object') {
    for (const key of Object.keys(obj)) {
      if (key.startsWith('$') || key.includes('.')) delete obj[key];
      else clean(obj[key]);
    }
  }
  return undefined;
}

module.exports = (req, res, next) => {
  clean(req.body);
  clean(req.query);
  clean(req.params);
  next();
};
