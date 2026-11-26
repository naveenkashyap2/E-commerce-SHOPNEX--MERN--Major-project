const { body } = require('express-validator');
const { normalizeMobile } = require('../utils/helpers');

const strongPassword = (value) => {
  const v = String(value || '');
  if (v.length < 8) throw new Error('Password must be at least 8 characters');
  if (!/[a-z]/.test(v) || !/[A-Z]/.test(v) || !/\d/.test(v)) {
    throw new Error('Password must include an uppercase letter, a lowercase letter and a number');
  }
  return true;
};

const mobileField = (name = 'mobile') =>
  body(name)
    .customSanitizer(normalizeMobile)
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Enter a valid 10-digit mobile number');

const register = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Full name must be 2-80 characters'),
  body('username')
    .trim()
    .toLowerCase()
    .matches(/^[a-z0-9_.]{3,30}$/)
    .withMessage('Username must be 3-30 characters: letters, numbers, underscore or dot'),
  body('email').trim().toLowerCase().isEmail().withMessage('Enter a valid email address'),
  mobileField(),
  body('password').custom(strongPassword),
  body('confirmPassword')
    .custom((v, { req }) => v === req.body.password)
    .withMessage('Passwords do not match'),
];

const login = [
  body('identifier').trim().notEmpty().withMessage('Email or username is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

const changePassword = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').custom(strongPassword),
  body('confirmPassword')
    .custom((v, { req }) => v === req.body.newPassword)
    .withMessage('Passwords do not match'),
];

const createUser = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
  body('username')
    .trim()
    .toLowerCase()
    .matches(/^[a-z0-9_.]{3,30}$/)
    .withMessage('Username must be 3-30 characters: letters, numbers, underscore or dot'),
  body('email').trim().toLowerCase().isEmail().withMessage('Enter a valid email address'),
  mobileField(),
  body('password').custom(strongPassword),
  body('role').isIn(['SELLER', 'ADMIN']).withMessage('Role must be SELLER or ADMIN'),
];

const updateProfile = [
  body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
  body('email').optional().trim().toLowerCase().isEmail().withMessage('Enter a valid email address'),
  body('mobile')
    .optional()
    .customSanitizer(normalizeMobile)
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Enter a valid 10-digit mobile number'),
];

const address = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  mobileField(),
  body('line1').trim().notEmpty().withMessage('Address is required'),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('state').trim().notEmpty().withMessage('State is required'),
  body('pincode').trim().matches(/^\d{6}$/).withMessage('Pincode must be 6 digits'),
];

module.exports = { strongPassword, mobileField, register, login, changePassword, createUser, updateProfile, address };
