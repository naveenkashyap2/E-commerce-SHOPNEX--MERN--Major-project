const mongoose = require('mongoose');
const config = require('./env');

async function connectDB(uri = config.mongoUri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });

  // Load every model, create collections (required before multi-document
  // transactions on older servers) and build indexes.
  require('../models');
  for (const name of mongoose.modelNames()) {
    const model = mongoose.model(name);
    try {
      await model.createCollection();
    } catch (err) {
      // collection already exists
    }
    await model.init();
  }

  if (config.useTransactions) {
    try {
      const hello = await mongoose.connection.db.admin().command({ hello: 1 });
      if (!hello.setName && !hello.msg) {
        console.warn(
          '[warn] MongoDB is not a replica set. Transactions will fail. Use docker-compose up -d, ' +
            'MongoDB Atlas, or set USE_TRANSACTIONS=false (see README).'
        );
      }
    } catch (err) {
      /* ignore */
    }
  }
  return mongoose.connection;
}

module.exports = connectDB;
