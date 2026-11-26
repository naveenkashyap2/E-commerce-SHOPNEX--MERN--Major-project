const OBJECT_ID = /^[a-f\d]{24}$/i;

const isValidObjectId = (v) => typeof v === 'string' && OBJECT_ID.test(v);

const escapeRegex = (s) => String(s ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// "+91 98765-43210" -> "9876543210"
const normalizeMobile = (v) => {
  let d = String(v ?? '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return d;
};

const parsePagination = (query = {}, { defaultLimit = 10, maxLimit = 100 } = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

const toArray = (v) => {
  if (v === undefined || v === null || v === '') return [];
  if (Array.isArray(v)) return v.flatMap((x) => toArray(x));
  const s = String(v).trim();
  if (s.startsWith('[')) {
    try {
      return toArray(JSON.parse(s));
    } catch (e) {
      /* fall through */
    }
  }
  return s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
};

const pick = (obj = {}, keys = []) =>
  keys.reduce((acc, k) => {
    if (obj[k] !== undefined) acc[k] = obj[k];
    return acc;
  }, {});

// "7d" -> milliseconds
const parseDuration = (str, fallbackMs = 7 * 24 * 3600 * 1000) => {
  const m = /^(\d+)\s*([smhd])$/.exec(String(str || '').trim());
  if (!m) return fallbackMs;
  const mult = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[m[2]];
  return Number(m[1]) * mult;
};

module.exports = { isValidObjectId, escapeRegex, normalizeMobile, parsePagination, toArray, pick, parseDuration };
