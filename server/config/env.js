const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

const PLACEHOLDER = /^your_/i;
const real = (v) => (v && !PLACEHOLDER.test(v) ? v : undefined);

if (isProd && !real(process.env.JWT_SECRET)) {
  throw new Error('JWT_SECRET must be set to a long random value in production');
}

const config = {
  nodeEnv,
  isProd,
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri:
    process.env.MONGO_URI ||
    'mongodb://127.0.0.1:27017/retail_erp?replicaSet=rs0&directConnection=true',
  useTransactions: String(process.env.USE_TRANSACTIONS ?? 'true').toLowerCase() !== 'false',
  jwtSecret: real(process.env.JWT_SECRET) || 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bcryptRounds: nodeEnv === 'test' ? 4 : 10,
  cloudinary: {
    cloudName: real(process.env.CLOUDINARY_CLOUD_NAME),
    apiKey: real(process.env.CLOUDINARY_API_KEY),
    apiSecret: real(process.env.CLOUDINARY_API_SECRET),
  },
  razorpay: {
    keyId: real(process.env.RAZORPAY_KEY_ID),
    keySecret: real(process.env.RAZORPAY_KEY_SECRET),
    webhookSecret: real(process.env.RAZORPAY_WEBHOOK_SECRET),
  },
};

config.razorpay.enabled = Boolean(config.razorpay.keyId && config.razorpay.keySecret);

module.exports = config;
