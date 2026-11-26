const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { parseDuration } = require('./helpers');

const COOKIE_NAME = 'token';

const signToken = (user) =>
  jwt.sign({ id: String(user._id), role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

const cookieOptions = () => ({
  httpOnly: true,
  secure: config.isProd,
  sameSite: config.isProd ? 'none' : 'lax',
  maxAge: parseDuration(config.jwtExpiresIn),
  path: '/',
});

const setAuthCookie = (res, token) => res.cookie(COOKIE_NAME, token, cookieOptions());
const clearAuthCookie = (res) => {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(COOKIE_NAME, opts);
};

module.exports = { COOKIE_NAME, signToken, setAuthCookie, clearAuthCookie };
