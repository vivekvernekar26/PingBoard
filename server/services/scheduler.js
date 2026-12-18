import cron from 'node-cron';
import Website from '../models/Website.js';
import { runCheck } from './checker.js';

let isRunning = false;

function isWebsiteDue(website, nowMs) {
  if (!website.lastCheckedAt) return true;
  const intervalMs = (website.checkIntervalMinutes || 5) * 60_000;
  return nowMs - new Date(website.lastCheckedAt).getTime() >= intervalMs;
}

export async function runScheduledChecks() {
  if (isRunning) {
    return;
  }

  isRunning = true;
  try {
    const websites = await Website.find();
    const nowMs = Date.now();
    const dueWebsites = websites.filter((site) => isWebsiteDue(site, nowMs));
    await Promise.allSettled(dueWebsites.map((website) => runCheck(website)));
  } catch (err) {
    console.error('Scheduled check run failed:', err.message);
  } finally {
    isRunning = false;
  }
}

export function startScheduler() {
  return cron.schedule('* * * * *', runScheduledChecks);
}
