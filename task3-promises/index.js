'use strict';

/**
 * Task 3 — Promises (native ES Promises, no extra library needed).
 *
 * The callback-based fetcher is wrapped in a Promise, each address becomes a
 * promise that always resolves (errors map to a null title), and Promise.all
 * waits for every one while preserving input order.
 */

const { fetchTitle } = require('../lib/fetchTitle');
const { start } = require('../lib/server');

function fetchTitleAsync(address) {
  return new Promise((resolve, reject) => {
    fetchTitle(address, (err, title) => (err ? reject(err) : resolve(title)));
  });
}

function getTitles(addresses) {
  return Promise.all(
    addresses.map((address) =>
      fetchTitleAsync(address)
        .then((title) => ({ address, title }))
        .catch(() => ({ address, title: null }))
    )
  );
}

module.exports = { getTitles };

// The shared server awaits the returned Promise directly.
if (require.main === module) start('promises', getTitles);
