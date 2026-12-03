# Productbox Test — Website Title Fetcher

A raw Node.js (`http` module, no Express) server that responds to exactly one route:

```
GET /I/want/title?address=google.com&address=www.dawn.com/events/
```

It requests every `address` in parallel, extracts each page's `<title>`, and returns:

```html
<html>
<head></head>
<body>

    <h1> Following are the titles of given websites: </h1>

    <ul>
       <li> google.com - "Google" </li>
       <li> www.dawn.com/events/ - "Events - DAWN.COM" </li>
    </ul>
</body>
</html>
```

Every other route (or non-GET method) returns **404**. Unreachable, invalid, non-2xx, timed-out, or title-less addresses render as `<li> asdasdasd - NO RESPONSE </li>`.

## Implementations

The same task, four control-flow strategies. Only the "fetch many titles and gather results" step differs; HTTP plumbing and the single-URL fetcher are shared.

| Task | Strategy | File | How it gathers results |
| --- | --- | --- | --- |
| 1 | Plain callbacks | [task1-callbacks/index.js](task1-callbacks/index.js) | Parallel requests, a pending counter, results stored by index |
| 2 | Flow library (async.js) | [task2-async/index.js](task2-async/index.js) | `async.map` |
| 3 | Promises (native) | [task3-promises/index.js](task3-promises/index.js) | Promisified fetch + `Promise.all`, returned straight to the server |
| Bonus | Streams (RxJS) | [bonus-streams/index.js](bonus-streams/index.js) | `bindNodeCallback` + `forkJoin`, bridged with `firstValueFrom` |

Shared code in [lib/](lib):

- `fetchTitle.js`: callback-based fetcher on `http`/`https`. It adds `http://` when no protocol is given, follows up to 5 redirects, times out after 8 s, stops reading once `</title>` arrives (1 MB cap), and decodes HTML entities.
- `render.js`: builds the HTML response and escapes all output.
- `server.js`: routing, query parsing (`?address=` can repeat), and 404s. A task's `getTitles` can either take a callback or return a Promise, so the Promise and RxJS versions never drop back to callbacks.

## Design choices

- **Fetching goes beyond the minimum:** redirects, a timeout, stopping early and entity decoding make real sites like google.com and dawn.com work reliably.
- **No addresses:** `/I/want/title` with no `address` returns 200 with an empty list. The brief doesn't say what to do here, and an empty answer seemed most natural.
- **Invalid hosts:** addresses aren't screened by shape. A host that doesn't exist (like `asdasdasd`) fails at DNS lookup and shows `NO RESPONSE`, while real dotless hosts (intranet names, `localhost`) still work.

## Running

Requires Node 18+.

```bash
npm install
```

```bash
npm run start:callbacks   # or start:async, start:promises, start:streams
```

Each server listens on `PORT` (default 3000):

```bash
curl "http://localhost:3000/I/want/title/?address=google.com&address=www.dawn.com/events/&address=asdasdasd"
```

## Tests

```bash
npm test
```

The tests run all four implementations against a local fixture server, so they need no internet. They cover order preservation (a slow first response still comes first), redirects, entity decoding, `NO RESPONSE` for invalid, 404, title-less and refused addresses, an empty query, and 404 routes.
