import tls from 'node:tls';

const SSL_WARNING_DAYS = 14;

export async function checkSslCertificate(urlString) {
  const parsed = new URL(urlString);
  if (parsed.protocol !== 'https:') {
    return { sslDaysRemaining: null, sslExpiresAt: null, sslWarning: null };
  }

  const port = parsed.port ? Number(parsed.port) : 443;

  return new Promise((resolve) => {
    const socket = tls.connect(
      {
        host: parsed.hostname,
        port,
        servername: parsed.hostname,
        timeout: 5000,
        rejectUnauthorized: false,
      },
      () => {
        try {
          const cert = socket.getPeerCertificate();
          socket.end();

          if (!cert || !cert.valid_to) {
            resolve({ sslDaysRemaining: null, sslExpiresAt: null, sslWarning: null });
            return;
          }

          const expiresAt = new Date(cert.valid_to);
          const daysRemaining = Math.ceil(
            (expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
          );

          let sslWarning = null;
          if (daysRemaining <= 0) {
            sslWarning = 'SSL certificate has expired. Renew it.';
          } else if (daysRemaining <= SSL_WARNING_DAYS) {
            sslWarning = `SSL certificate expires in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}.`;
          }

          resolve({
            sslDaysRemaining: daysRemaining,
            sslExpiresAt: expiresAt,
            sslWarning,
          });
        } catch {
          socket.destroy();
          resolve({ sslDaysRemaining: null, sslExpiresAt: null, sslWarning: null });
        }
      }
    );

    socket.on('error', () => {
      socket.destroy();
      resolve({ sslDaysRemaining: null, sslExpiresAt: null, sslWarning: null });
    });

    socket.on('timeout', () => {
      socket.destroy();
      resolve({ sslDaysRemaining: null, sslExpiresAt: null, sslWarning: null });
    });
  });
}
