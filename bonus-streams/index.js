'use strict';

/**
 * Bonus — reactive streams (RxJS).
 *
 * Each address becomes an Observable (via bindNodeCallback) that emits one
 * { address, title } value; errors are caught and mapped to a null title.
 * forkJoin subscribes to all of them in parallel and emits a single array, in
 * input order, once every stream completes.
 */

const { bindNodeCallback, forkJoin, of, firstValueFrom } = require('rxjs');
const { map, catchError } = require('rxjs/operators');
const { fetchTitle } = require('../lib/fetchTitle');
const { start } = require('../lib/server');

const fetchTitle$ = bindNodeCallback(fetchTitle);

function getTitles$(addresses) {
  if (addresses.length === 0) return of([]); // forkJoin([]) would complete without emitting

  return forkJoin(
    addresses.map((address) =>
      fetchTitle$(address).pipe(
        map((title) => ({ address, title })),
        catchError(() => of({ address, title: null }))
      )
    )
  );
}

// Bridge the stream to the shared server: firstValueFrom subscribes and
// resolves with forkJoin's single emitted array.
function getTitles(addresses) {
  return firstValueFrom(getTitles$(addresses));
}

module.exports = { getTitles$, getTitles };

if (require.main === module) start('rxjs', getTitles);
