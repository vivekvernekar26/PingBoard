import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { checkUrl } from '../services/checker.js';
import { validateWebsiteInput } from '../utils/validateUrl.js';

describe('checkUrl', () => {
  let server;
  let baseUrl;

  before(async () => {
    server = http.createServer((req, res) => {
      if (req.url === '/ok') {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end('OK');
        return;
      }
      if (req.url === '/not-found') {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
        return;
      }
      if (req.url === '/server-error') {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Internal Server Error');
        return;
      }
      if (req.url === '/slow') {
        setTimeout(() => {
          res.writeHead(200, { 'Content-Type': 'text/plain' });
          res.end('Slow OK');
        }, 2100);
        return;
      }
      res.writeHead(200);
      res.end();
    });

    await new Promise((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('returns Up for a fast 200 response', async () => {
    const result = await checkUrl(`${baseUrl}/ok`);
    assert.equal(result.status, 'Up');
    assert.equal(result.statusCode, 200);
    assert.equal(result.reason, null);
    assert.equal(typeof result.responseTime, 'number');
  });

  it('returns Down with plain-language reason for 404', async () => {
    const result = await checkUrl(`${baseUrl}/not-found`);
    assert.equal(result.status, 'Down');
    assert.equal(result.statusCode, 404);
    assert.equal(result.reason, 'Page not found. Check the link.');
  });

  it('returns Down with plain-language reason for 500', async () => {
    const result = await checkUrl(`${baseUrl}/server-error`);
    assert.equal(result.status, 'Down');
    assert.equal(result.statusCode, 500);
    assert.equal(result.reason, 'Server error. Check the application logs.');
  });

  it('returns Slow for a delayed 200 response (> 2000ms)', async () => {
    const result = await checkUrl(`${baseUrl}/slow`);
    assert.equal(result.status, 'Slow');
    assert.equal(result.statusCode, 200);
    assert.equal(result.reason, null);
    assert.ok(result.responseTime > 2000);
  });

  it('returns Down with connection refused reason for closed port', async () => {
    const closedServer = http.createServer();
    await new Promise((resolve) => closedServer.listen(0, '127.0.0.1', resolve));
    const { port } = closedServer.address();
    await new Promise((resolve) => closedServer.close(resolve));

    const result = await checkUrl(`http://127.0.0.1:${port}`);
    assert.equal(result.status, 'Down');
    assert.equal(result.statusCode, null);
    assert.equal(result.reason, 'Connection refused. Check that the server is running.');
  });
});

describe('validateWebsiteInput', () => {
  it('accepts valid name and http/https URLs', () => {
    const res = validateWebsiteInput({ name: '  Example  ', url: 'https://example.com' });
    assert.equal(res.valid, true);
    assert.equal(res.name, 'Example');
    assert.equal(res.url, 'https://example.com/');
  });

  it('rejects empty name or non-http(s) URL', () => {
    assert.equal(validateWebsiteInput({ name: '   ', url: 'https://example.com' }).valid, false);
    assert.equal(validateWebsiteInput({ name: 'FTP', url: 'ftp://example.com' }).valid, false);
    assert.equal(validateWebsiteInput({ name: 'Bad', url: 'abc' }).valid, false);
  });
});
