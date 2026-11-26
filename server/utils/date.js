const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');
const ApiError = require('./ApiError');

dayjs.extend(utc);
dayjs.extend(timezone);

const TZ = 'Asia/Kolkata';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const startOfDay = (d = new Date()) => dayjs(d).tz(TZ).startOf('day').toDate();
const endOfDay = (d = new Date()) => dayjs(d).tz(TZ).endOf('day').toDate();
const formatDateTime = (d) => dayjs(d).tz(TZ).format('DD MMM YYYY, hh:mm A');
const formatDate = (d) => dayjs(d).tz(TZ).format('DD MMM YYYY');

/** Parses ?from=YYYY-MM-DD&to=YYYY-MM-DD (India time). Default: last `defaultDays` days. */
function parseRange(query = {}, { defaultDays = 30 } = {}) {
  if ((query.from && !DATE_RE.test(query.from)) || (query.to && !DATE_RE.test(query.to))) {
    throw new ApiError(400, 'Dates must be in YYYY-MM-DD format');
  }
  const to = query.to ? dayjs.tz(`${query.to} 23:59:59`, TZ).toDate() : endOfDay();
  const from = query.from
    ? dayjs.tz(`${query.from} 00:00:00`, TZ).toDate()
    : dayjs(to).tz(TZ).subtract(defaultDays - 1, 'day').startOf('day').toDate();
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) throw new ApiError(400, 'Invalid date range');
  if (from > to) throw new ApiError(400, 'Start date must not be after end date');
  return { from, to };
}

const PERIOD_FORMATS = { daily: '%Y-%m-%d', weekly: '%G-W%V', monthly: '%Y-%m', yearly: '%Y' };
const periodFormat = (p) => PERIOD_FORMATS[p] || PERIOD_FORMATS.daily;

module.exports = { TZ, startOfDay, endOfDay, formatDateTime, formatDate, parseRange, periodFormat };
