import { connectDB } from '../server/config/db.js';
import app from '../server/app.js';

let dbPromise = null;

async function ensureDB() {
  if (!dbPromise) {
    dbPromise = connectDB(process.env.MONGODB_URI).catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

export default async function handler(req, res) {
  await ensureDB();
  return app(req, res);
}
