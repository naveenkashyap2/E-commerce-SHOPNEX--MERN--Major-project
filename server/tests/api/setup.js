// Shared test harness: boots the real Express app against an in-memory MongoDB REPLICA SET
// (so real multi-document transactions are exercised).
process.env.NODE_ENV = 'test';
process.env.USE_TRANSACTIONS = 'true';
process.env.JWT_SECRET = 'test-secret';

const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const supertest = require('supertest');

let replSet;
let app;

async function start() {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const connectDB = require('../../config/db');
  await connectDB(replSet.getUri());
  app = require('../../app');
  return app;
}

async function stop() {
  await mongoose.disconnect();
  if (replSet) await replSet.stop();
}

async function clearDb() {
  const cols = await mongoose.connection.db.collections();
  for (const c of cols) await c.deleteMany({});
}

const agent = () => supertest.agent(app);

async function createAdmin(overrides = {}) {
  const { User } = require('../../models');
  return User.create({
    name: 'Admin', username: 'admin', email: 'admin@test.com', mobile: '9000000001', password: 'Admin@12345', role: 'ADMIN', ...overrides,
  });
}

async function login(identifier, password) {
  const a = agent();
  const res = await a.post('/api/auth/login').send({ identifier, password });
  if (res.status !== 200) throw new Error(`login failed for ${identifier}: ${res.status} ${JSON.stringify(res.body)}`);
  return a;
}

module.exports = { start, stop, clearDb, agent, createAdmin, login };
