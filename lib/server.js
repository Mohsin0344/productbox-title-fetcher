'use strict';

/**
 * Shared HTTP plumbing: routing, query parsing, 404s and responses.
 * Each task only supplies `getTitles` — the part whose control flow differs
 * between implementations. It may be callback style,
 * `getTitles(addresses, callback)`, or return a Promise of the results, so the
 * Promise-based versions need no callback adapter.
 */

const http = require('http');
const { renderTitles } = require('./render');

const ROUTE = /^\/I\/want\/title\/?$/;

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(body);
}

function createServer(getTitles) {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');

    if (req.method !== 'GET' || !ROUTE.test(url.pathname)) {
      return send(res, 404, '<html><body><h1>404 Not Found</h1></body></html>');
    }

    const addresses = url.searchParams.getAll('address').filter((a) => a.trim() !== '');

    let replied = false;
    const reply = (err, results) => {
      if (replied) return;
      replied = true;
      if (err) return send(res, 500, '<html><body><h1>500 Internal Server Error</h1></body></html>');
      send(res, 200, renderTitles(results));
    };

    // Handlers either call `reply` (callback style) or return a Promise.
    let returned;
    try {
      returned = getTitles(addresses, reply);
    } catch (err) {
      return reply(err);
    }
    if (returned && typeof returned.then === 'function') {
      returned.then((results) => reply(null, results), reply);
    }
  });
}

function start(name, getTitles) {
  const port = Number(process.env.PORT) || 3000;
  const server = createServer(getTitles);
  server.listen(port, () => {
    console.log(`[${name}] listening on http://localhost:${port}/I/want/title?address=google.com`);
  });
  return server;
}

module.exports = { createServer, start };
