import Check from '../models/Check.js';
import { assertSafeUrl } from '../utils/ssrfGuard.js';
import { checkSslCertificate } from '../utils/sslCheck.js';
import { sendStatusAlert } from './notifier.js';

const TIMEOUT_MS = 10_000;
const SLOW_MS = 2_000;

const HTTP_REASONS = {
  401: 'Login required. Check whether this page is public.',
  403: 'Access refused. The server may be blocking the request.',
  404: 'Page not found. Check the link.',
};

const NETWORK_REASONS = {
  ENOTFOUND: 'Domain not found. Check the spelling or DNS settings.',
  ECONNREFUSED: 'Connection refused. Check that the server is running.',
  CERT_HAS_EXPIRED: 'SSL certificate has expired. Renew it.',
};

function httpReason(code) {
  if (HTTP_REASONS[code]) return HTTP_REASONS[code];
  if (code >= 500) return 'Server error. Check the application logs.';
  return `Request failed with status ${code}.`;
}

export async function checkUrl(
  url,
  {
    timeoutMs = TIMEOUT_MS,
    slowMs = SLOW_MS,
    expectedKeyword = '',
    allowPrivateNetwork = false,
  } = {}
) {
  const start = Date.now();
  try {
    if (!allowPrivateNetwork) {
      await assertSafeUrl(url);
    }

    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    const responseTime = Date.now() - start;

    if (res.status >= 400) {
      await res.body?.cancel();
      return {
        status: 'Down',
        statusCode: res.status,
        responseTime,
        reason: httpReason(res.status),
        keywordMatched: null,
      };
    }

    let keywordMatched = null;
    if (expectedKeyword) {
      const bodyText = await res.text();
      keywordMatched = bodyText.toLowerCase().includes(expectedKeyword.toLowerCase());
      if (!keywordMatched) {
        return {
          status: 'Down',
          statusCode: res.status,
          responseTime,
          reason: `Expected keyword "${expectedKeyword}" was not found on the page.`,
          keywordMatched: false,
        };
      }
    } else {
      await res.body?.cancel();
    }

    const status = responseTime > slowMs ? 'Slow' : 'Up';
    return { status, statusCode: res.status, responseTime, reason: null, keywordMatched };
  } catch (err) {
    if (err.code === 'SSRF_BLOCKED') {
      return {
        status: 'Down',
        statusCode: null,
        responseTime: Date.now() - start,
        reason: err.message,
        keywordMatched: null,
      };
    }

    const timeoutSeconds = Math.round(timeoutMs / 1000);
    const reason =
      err.name === 'TimeoutError'
        ? `No response within ${timeoutSeconds} seconds.`
        : NETWORK_REASONS[err.cause?.code] ?? 'Could not reach the website.';
    return {
      status: 'Down',
      statusCode: null,
      responseTime: Date.now() - start,
      reason,
      keywordMatched: null,
    };
  }
}

export async function runCheck(website) {
  const previousStatus = website.lastStatus;
  const timeoutMs = (website.timeoutSeconds || 10) * 1000;

  const [result, sslInfo] = await Promise.all([
    checkUrl(website.url, {
      timeoutMs,
      expectedKeyword: website.expectedKeyword || '',
    }),
    checkSslCertificate(website.url),
  ]);

  const checkedAt = new Date();

  await Check.create({
    websiteId: website._id,
    status: result.status,
    statusCode: result.statusCode,
    responseTime: result.responseTime,
    reason: result.reason,
    keywordMatched: result.keywordMatched,
    checkedAt,
  });

  website.lastStatus = result.status;
  website.lastStatusCode = result.statusCode;
  website.lastResponseTime = result.responseTime;
  website.lastReason = result.reason;
  website.lastCheckedAt = checkedAt;
  website.sslDaysRemaining = sslInfo.sslDaysRemaining;
  website.sslExpiresAt = sslInfo.sslExpiresAt;
  website.sslWarning = sslInfo.sslWarning;
  await website.save();

  await sendStatusAlert(website, previousStatus, result);

  return website;
}
