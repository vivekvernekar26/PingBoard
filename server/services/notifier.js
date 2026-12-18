import { assertSafeUrl } from '../utils/ssrfGuard.js';

export async function sendStatusAlert(website, previousStatus, result) {
  if (!website.alertWebhookUrl) return;

  const wentDown = previousStatus !== 'Down' && result.status === 'Down';
  const recovered = previousStatus === 'Down' && (result.status === 'Up' || result.status === 'Slow');

  if (!wentDown && !recovered) return;

  try {
    await assertSafeUrl(website.alertWebhookUrl);
  } catch {
    return;
  }

  const event = wentDown ? 'website.down' : 'website.recovered';
  const text = wentDown
    ? `[PingBoard] ${website.name} (${website.url}) is DOWN: ${result.reason || 'Check failed.'}`
    : `[PingBoard] ${website.name} (${website.url}) RECOVERED (${result.status}, ${result.responseTime} ms).`;

  try {
    await fetch(website.alertWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event,
        text,
        content: text,
        website: {
          name: website.name,
          url: website.url,
          status: result.status,
          statusCode: result.statusCode,
          responseTime: result.responseTime,
          reason: result.reason,
        },
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (err) {
    console.error(`Webhook alert failed for ${website.url}:`, err.message);
  }
}
