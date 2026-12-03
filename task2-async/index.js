'use strict';

/**
 * Task 2 — flow-control library (async.js).
 *
 * async.map runs the iteratee for every address in parallel and collects
 * results in input order. Per-address failures are turned into a
 * "NO RESPONSE" result rather than an error, so one bad address never aborts
 * the whole batch.
 */

const async = require('async');
const { fetchTitle } = require('../lib/fetchTitle');
const { start } = require('../lib/server');

function getTitles(addresses, callback) {
  async.map(
    addresses,
    (address, next) => {
      fetchTitle(address, (err, title) => next(null, { address, title: err ? null : title }));
    },
    callback
  );
}

module.exports = { getTitles };

if (require.main === module) start('async.js', getTitles);
