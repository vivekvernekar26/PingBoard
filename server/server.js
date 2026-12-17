import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { startScheduler } from './services/scheduler.js';

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB(process.env.MONGODB_URI);
  } catch (err) {
    console.error(`Failed to connect to MongoDB: ${err.message}`);
    console.error('Server stopped. Verify MONGODB_URI in server/.env and ensure MongoDB is running.');
    process.exit(1);
  }

  startScheduler();

  app.listen(PORT, () => {
    console.log(`PingBoard server listening on http://localhost:${PORT}`);
  });
}

start();
