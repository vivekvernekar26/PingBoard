const ALLOWED_INTERVALS = new Set([1, 5, 15]);

export function validateUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { valid: false, error: 'URL is required.' };
  }

  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, error: 'URL must start with http:// or https://.' };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, error: 'Please enter a valid URL (e.g., https://example.com).' };
  }
}

export function validateWebsiteInput({
  name,
  url,
  checkIntervalMinutes = 5,
  timeoutSeconds = 10,
  expectedKeyword = '',
  alertWebhookUrl = '',
}) {
  if (typeof name !== 'string' || !name.trim()) {
    return { valid: false, error: 'Website name is required.' };
  }
  const trimmedName = name.trim();
  if (trimmedName.length > 60) {
    return { valid: false, error: 'Website name must be 60 characters or fewer.' };
  }

  const urlCheck = validateUrl(url);
  if (!urlCheck.valid) {
    return urlCheck;
  }

  const intervalNum = Number(checkIntervalMinutes);
  if (!ALLOWED_INTERVALS.has(intervalNum)) {
    return { valid: false, error: 'Check interval must be 1, 5, or 15 minutes.' };
  }

  const timeoutNum = Number(timeoutSeconds);
  if (!Number.isFinite(timeoutNum) || timeoutNum < 2 || timeoutNum > 30) {
    return { valid: false, error: 'Timeout must be between 2 and 30 seconds.' };
  }

  const trimmedKeyword = typeof expectedKeyword === 'string' ? expectedKeyword.trim() : '';
  if (trimmedKeyword.length > 100) {
    return { valid: false, error: 'Expected keyword must be 100 characters or fewer.' };
  }

  const trimmedWebhook = typeof alertWebhookUrl === 'string' ? alertWebhookUrl.trim() : '';
  let normalizedWebhook = '';
  if (trimmedWebhook) {
    const webhookCheck = validateUrl(trimmedWebhook);
    if (!webhookCheck.valid) {
      return { valid: false, error: 'Alert webhook must be a valid http:// or https:// URL.' };
    }
    normalizedWebhook = webhookCheck.url;
  }

  return {
    valid: true,
    name: trimmedName,
    url: urlCheck.url,
    checkIntervalMinutes: intervalNum,
    timeoutSeconds: Math.round(timeoutNum),
    expectedKeyword: trimmedKeyword,
    alertWebhookUrl: normalizedWebhook,
  };
}
