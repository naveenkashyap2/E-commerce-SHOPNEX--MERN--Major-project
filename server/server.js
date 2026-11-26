const config = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');

async function start() {
  try {
    await connectDB();
    console.log('[db] MongoDB connected');
  } catch (err) {
    console.error('[db] Could not connect to MongoDB:', err.message);
    console.error('     Check MONGO_URI in server/.env (see README: MongoDB setup).');
    process.exit(1);
  }
  const server = app.listen(config.port, () => {
    console.log(`[server] API running on http://localhost:${config.port} (${config.nodeEnv})`);
  });
  const shutdown = () => server.close(() => process.exit(0));
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

process.on('unhandledRejection', (err) => console.error('[unhandledRejection]', err));
start();
