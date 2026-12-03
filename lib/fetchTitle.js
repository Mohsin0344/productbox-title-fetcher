'use strict';

/**
 * Low-level, callback-based title fetcher built only on Node's http/https
 * modules. It does NOT abstract control flow — every implementation (callbacks,
 * async.js, Promises, RxJS) composes this same primitive in its own style.
 *
 * fetchTitle(address, callback) → callback(err, title)
 */

const http = require('http');
const https = require('https');

const MAX_REDIRECTS = 5;
const TIMEOUT_MS = 8000;
const MAX_BODY_BYTES = 1024 * 1024; // stop reading after 1 MB

function normalizeUrl(address) {
  const trimmed = String(address).trim();
  if (!trimmed) throw new Error('Empty address');
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  // Throws on malformed input. Hosts that don't exist (e.g. "asdasdasd") are
  // left to fail at DNS lookup, so valid dotless hosts still work.
  return new URL(withProtocol);
}

function decodeEntities(text) {
  const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === '#') {
      const num = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(num) ? String.fromCodePoint(num) : match;
    }
    const value = named[code.toLowerCase()];
    return value !== undefined ? value : match;
  });
}

function extractTitle(html) {
  const match = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  if (!match) return null;
  return decodeEntities(match[1]).replace(/\s+/g, ' ').trim();
}

function request(url, redirectsLeft, callback) {
  const client = url.protocol === 'https:' ? https : http;
  let finished = false;
  const done = (err, title) => {
    if (finished) return;
    finished = true;
    callback(err, title);
  };

  const req = client.get(
    url,
    { headers: { 'User-Agent': 'Mozilla/5.0 (title-fetcher)', Accept: 'text/html' } },
    (res) => {
      const { statusCode, headers } = res;

      if (statusCode >= 300 && statusCode < 400 && headers.location) {
        res.resume();
        if (redirectsLeft <= 0) return done(new Error('Too many redirects'));
        let next;
        try {
          next = new URL(headers.location, url);
        } catch (e) {
          return done(e);
        }
        return request(next, redirectsLeft - 1, done);
      }

      if (statusCode >= 400) {
        res.resume();
        return done(new Error(`HTTP ${statusCode}`));
      }

      res.setEncoding('utf8');
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
        // Title is near the top: stop early once we have it or hit the cap.
        if (/<\/title>/i.test(body) || body.length > MAX_BODY_BYTES) {
          res.destroy();
          const title = extractTitle(body);
          done(title === null ? new Error('No <title> found') : null, title);
        }
      });
      res.on('end', () => {
        const title = extractTitle(body);
        done(title === null ? new Error('No <title> found') : null, title);
      });
      res.on('error', done);
    }
  );

  req.setTimeout(TIMEOUT_MS, () => req.destroy(new Error('Request timed out')));
  req.on('error', done);
}

function fetchTitle(address, callback) {
  let url;
  try {
    url = normalizeUrl(address);
  } catch (err) {
    // Keep the callback contract asynchronous even on immediate failure.
    return process.nextTick(callback, err);
  }
  request(url, MAX_REDIRECTS, callback);
}

module.exports = { fetchTitle, extractTitle, normalizeUrl };
