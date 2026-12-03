'use strict';

/**
 * Task 1 — plain Node.js callbacks.
 *
 * All requests are fired in parallel. A shared counter tracks how many have
 * completed; results are stored by index so output order matches input order.
 * When the counter reaches the total, the final callback is invoked once.
 */

const { fetchTitle } = require('../lib/fetchTitle');
const { start } = require('../lib/server');

function getTitles(addresses, callback) {
  const results = new Array(addresses.length);
  let pending = addresses.length;

  if (pending === 0) return process.nextTick(callback, null, results);

  addresses.forEach((address, index) => {
    fetchTitle(address, (err, title) => {
      results[index] = { address, title: err ? null : title };
      pending -= 1;
      if (pending === 0) callback(null, results);
    });
  });
}

module.exports = { getTitles };

if (require.main === module) start('callbacks', getTitles);
