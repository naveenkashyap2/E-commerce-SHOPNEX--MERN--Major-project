const mongoose = require('mongoose');
const config = require('../config/env');

function makeCtx(session) {
  const undos = [];
  const created = [];
  return {
    session,
    undos,
    created,
    undo: (fn) => undos.push(fn),
    track: (Model, id) => created.push([Model, id]),
  };
}

/**
 * Runs `work(ctx)` atomically.
 *  - USE_TRANSACTIONS=true (default): a real MongoDB transaction (replica set required).
 *    Everything commits together or rolls back together; transient errors are retried.
 *  - USE_TRANSACTIONS=false: no transaction. Stock changes are conditional atomic updates and,
 *    if anything fails, previously applied steps are compensated (stock restored, created
 *    documents removed).
 */
async function withTx(work) {
  if (config.useTransactions) {
    const session = await mongoose.startSession();
    try {
      let result;
      await session.withTransaction(async () => {
        result = await work(makeCtx(session));
      });
      return result;
    } finally {
      await session.endSession();
    }
  }

  const ctx = makeCtx(null);
  try {
    return await work(ctx);
  } catch (err) {
    for (const fn of [...ctx.undos].reverse()) {
      try {
        await fn();
      } catch (e) {
        console.error('[rollback] undo failed:', e.message);
      }
    }
    for (const [Model, id] of [...ctx.created].reverse()) {
      try {
        await Model.deleteOne({ _id: id });
      } catch (e) {
        console.error('[rollback] cleanup failed:', e.message);
      }
    }
    throw err;
  }
}

module.exports = { withTx };
