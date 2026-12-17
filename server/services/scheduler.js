import cron from 'node-cron';
import Website from '../models/Website.js';
import { runCheck } from './checker.js';

let isRunning = false;

export async function runScheduledChecks() {
  if (isRunning) {
    return;
  }

  isRunning = true;
  try {
    const websites = await Website.find();
    await Promise.allSettled(websites.map((website) => runCheck(website)));
  } catch (err) {
    console.error('Scheduled check run failed:', err.message);
  } finally {
    isRunning = false;
  }
}

export function startScheduler() {
  return cron.schedule('*/5 * * * *', runScheduledChecks);
}
