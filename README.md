# tiny redis

A small in-memory key-value store, built from scratch in Node.js, inspired by Redis. I built it to understand how systems like Redis actually work under the hood — eviction policies, write-ahead logging, background maintenance — rather than just using them as black boxes.

It supports TTL-based expiry, LRU eviction, crash-safe persistence via an append-only log, and is exposed over a simple HTTP API.

## Live dashboard

![dashboard demo](docs/dashboard-demo.gif)

Run `node server.js` and open `http://localhost:4000` — a browser dashboard where you can set keys with a TTL and watch them count down and expire in real time, see LRU eviction happen when the store is full, and delete keys manually. No code reading required to understand what the store actually does.

## Quick start

```bash
node server.js
curl -X PUT localhost:4000/session -d '{"value":"abc123","ttlMs":5000}'
curl localhost:4000/session
```

## How this was built

The store was grown in five deliberate stages, each one runnable and demoable on its own (see `demo*.js`):

1. **Core store + TTL** (`demo.js`) — basic `set`/`get`/`del` on top of a `Map`, plus optional per-key expiry, checked lazily on read.
2. **LRU eviction** (`demo-lru.js`) — a capacity limit; once full, the least-recently-used key is evicted to make room, using `Map`'s insertion-order guarantee to track recency.
3. **Persistence** (`demo-persist.js`) — the full store is saved to disk on every change and reloaded on startup, so data survives a process restart.
4. **HTTP server** (`server.js`) — the store is exposed over the network (GET/PUT/DELETE) instead of only being usable from in-process code.
5. **Append-only log + compaction** (`demo-aof.js`) — replaced "rewrite everything on every write" with an append-only log (O(1) writes) plus periodic compaction into a snapshot, mirroring how Redis's AOF works. Two background timers in `server.js` (`compact()` every 30s, `sweepExpired()` every 5s) handle log cleanup and proactive expiry independently of whether the store is being actively used.

## Features

- **In-memory storage** — fast `set` / `get` / `delete` operations backed by a JS `Map`.
- **TTL expiry** — keys can be given a time-to-live; expired keys are removed lazily on access and proactively by a periodic background sweep.
- **LRU eviction** — a configurable capacity; when full, the least-recently-used key is evicted to make room for new writes.
- **Durability via append-only log (AOF)** — every write is appended as a single log line instead of rewriting the full dataset, keeping writes fast even as data grows.
- **Automatic snapshot + compaction** — the server periodically compacts the append-only log into a full snapshot and clears it, bounding log growth without manual intervention (the same strategy Redis uses).
- **Crash recovery** — on startup, the store loads the last snapshot and replays the log to reconstruct the exact pre-crash state.
- **HTTP API** — the store is reachable over the network, not just from in-process code.

## Architecture

```
src/store.js   Core KVStore class: TTL, LRU, snapshotting, AOF logging, replay
server.js      HTTP layer exposing the store as a network service
demo*.js       Scripts demonstrating each stage in isolation
```

### How persistence works

1. Every `set` / `del` appends a single JSON record (e.g. `{"op":"set","key":"a","value":1}`) to `data.json.aof`. This is an O(1) write regardless of dataset size.
2. `compact()` writes the current full state to `data.json` (the snapshot) and truncates the log.
3. On startup, the store loads `data.json` (if present) and replays any log entries written after that snapshot, so no data is lost even if the process crashed mid-run.

## Running it

```bash
npm install         # no external deps currently, but keeps this future-proof
node server.js       # starts the HTTP server on http://localhost:4000
```

### API

| Method | Path       | Body                          | Description                          |
|--------|-----------|--------------------------------|---------------------------------------|
| GET    | `/:key`   | —                               | Fetch a value by key                  |
| PUT    | `/:key`   | `{ "value": ..., "ttlMs": N }`  | Set a value, optionally with a TTL    |
| DELETE | `/:key`   | —                               | Delete a key                          |

Example:

```bash
curl -X PUT localhost:4000/session -d '{"value":"abc123","ttlMs":5000}'
curl localhost:4000/session
curl -X DELETE localhost:4000/session
```

## Design notes / tradeoffs

- LRU order is maintained by relying on `Map`'s insertion-order guarantee: touching a key deletes and re-inserts it, moving it to the "most recently used" end.
- Expiry uses both strategies real caches use: lazy checks on read (catches anything immediately) plus a periodic background sweep (`sweepExpired()`, every 5s in `server.js`) that reclaims memory even for keys nobody reads again.
- The AOF is replayed in full on startup; periodic automatic compaction (every 30s in `server.js`) keeps it from growing unbounded.

## Possible extensions

- A proper wire protocol (like Redis's RESP) instead of JSON-over-HTTP
- Replication across multiple nodes
