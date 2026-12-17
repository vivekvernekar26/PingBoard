import Check from '../models/Check.js';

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

export async function checkUrl(url, { timeoutMs = TIMEOUT_MS, slowMs = SLOW_MS } = {}) {
  const start = Date.now();
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    const responseTime = Date.now() - start;
    await res.body?.cancel();

    if (res.status >= 400) {
      return {
        status: 'Down',
        statusCode: res.status,
        responseTime,
        reason: httpReason(res.status),
      };
    }

    const status = responseTime > slowMs ? 'Slow' : 'Up';
    return { status, statusCode: res.status, responseTime, reason: null };
  } catch (err) {
    const reason =
      err.name === 'TimeoutError'
        ? 'No response within 10 seconds.'
        : NETWORK_REASONS[err.cause?.code] ?? 'Could not reach the website.';
    return {
      status: 'Down',
      statusCode: null,
      responseTime: Date.now() - start,
      reason,
    };
  }
}

export async function runCheck(website) {
  const result = await checkUrl(website.url);
  const checkedAt = new Date();

  await Check.create({
    websiteId: website._id,
    status: result.status,
    statusCode: result.statusCode,
    responseTime: result.responseTime,
    reason: result.reason,
    checkedAt,
  });

  website.lastStatus = result.status;
  website.lastStatusCode = result.statusCode;
  website.lastResponseTime = result.responseTime;
  website.lastReason = result.reason;
  website.lastCheckedAt = checkedAt;
  await website.save();

  return website;
}
