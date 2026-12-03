'use strict';

/**
 * Shared test suite. Each implementation's test file calls
 * describeImplementation(name, getTitles) to run the same checks against it,
 * using a local fixture site so tests don't depend on the internet.
 */

const { describe, test, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');

const { createServer } = require('../lib/server');

function startFixture() {
  const fixture = http.createServer((req, res) => {
    if (req.url === '/redirect') {
      res.writeHead(302, { Location: '/events/' });
      return res.end();
    }
    if (req.url === '/events/') {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      return res.end('<html><head><title>Events - DAWN.COM</title></head></html>');
    }
    if (req.url === '/slow') {
      // Responds after the others, to prove output order follows input order.
      return setTimeout(() => res.end('<title>Slow &amp; Steady</title>'), 150);
    }
    if (req.url === '/notitle') return res.end('<html><body>nothing</body></html>');
    if (req.url === '/') return res.end('<html><head><title>\n  Google\n</title></head></html>');
    res.writeHead(404);
    res.end();
  });
  return new Promise((resolve) => fixture.listen(0, '127.0.0.1', () => resolve(fixture)));
}

function get(server, path) {
  return new Promise((resolve, reject) => {
    const { port } = server.address();
    http
      .get({ host: '127.0.0.1', port, path }, (res) => {
        let body = '';
        res.on('data', (c) => (body += c));
        res.on('end', () => resolve({ status: res.statusCode, body }));
      })
      .on('error', reject);
  });
}

function query(addresses) {
  return addresses.map((a) => `address=${encodeURIComponent(a)}`).join('&');
}

function describeImplementation(name, getTitles) {
  describe(name, () => {
    let fixture;
    let fixtureHost;
    let server;

    before(async () => {
      fixture = await startFixture();
      fixtureHost = `127.0.0.1:${fixture.address().port}`;
      server = createServer(getTitles);
      await new Promise((r) => server.listen(0, '127.0.0.1', r));
    });

    after(() => {
      server.close();
      fixture.close();
    });

    test('returns titles in input order', async () => {
      const q = query([`${fixtureHost}/slow`, `http://${fixtureHost}/`, `${fixtureHost}/redirect`]);
      const { status, body } = await get(server, `/I/want/title/?${q}`);
      assert.strictEqual(status, 200);
      assert.match(body, /<h1> Following are the titles of given websites: <\/h1>/);
      const items = [...body.matchAll(/<li>(.*?)<\/li>/g)].map((m) => m[1].trim());
      assert.deepStrictEqual(items, [
        `${fixtureHost}/slow - "Slow &amp; Steady"`,
        `http://${fixtureHost}/ - "Google"`,
        `${fixtureHost}/redirect - "Events - DAWN.COM"`,
      ]);
    });

    test('invalid / failing addresses render NO RESPONSE', async () => {
      const q = query(['asdasdasd', `${fixtureHost}/missing`, `${fixtureHost}/notitle`, '127.0.0.1:1']);
      const { status, body } = await get(server, `/I/want/title?${q}`);
      assert.strictEqual(status, 200);
      assert.match(body, /<li> asdasdasd - NO RESPONSE <\/li>/);
      assert.strictEqual((body.match(/NO RESPONSE/g) || []).length, 4);
    });

    test('no addresses renders an empty list', async () => {
      const { status, body } = await get(server, '/I/want/title');
      assert.strictEqual(status, 200);
      assert.doesNotMatch(body, /<li>/);
    });

    test('every other route is 404', async () => {
      for (const path of ['/', '/I/want', '/I/want/title/extra', '/foo?address=google.com']) {
        const { status } = await get(server, path);
        assert.strictEqual(status, 404, path);
      }
    });
  });
}

module.exports = { describeImplementation };
