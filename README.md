# tiny redis

A small in-memory key-value store built from scratch in Node.js — TTL expiry, LRU eviction, crash-safe persistence, and a live dashboard.

**[Live demo →](https://tiny-redis.onrender.com)** *(free hosting — may take ~30s to wake up on first visit)* &nbsp;·&nbsp; Run locally: `node server.js` then open `http://localhost:4000`

![dashboard demo](docs/dashboard-demo.gif)

## Architecture

```mermaid
flowchart LR
    Client -->|GET / PUT / DELETE| Server[server.js]
    Server --> Store[(KVStore)]
    Store -->|expired?| TTL[TTL check]
    Store -->|full?| LRU[LRU eviction]
    Store -->|every write| AOF[Append-only log]
    AOF -->|every 30s| Snapshot[(data.json)]
    Server -->|every 5s| Sweep[Background sweep]
    Sweep --> Store
```

## How it was built

```mermaid
flowchart LR
    A[1. Core store + TTL] --> B[2. LRU eviction] --> C[3. Persistence] --> D[4. HTTP server] --> E[5. AOF + auto-compaction]
```

Each stage is runnable on its own — see `demo.js`, `demo-lru.js`, `demo-persist.js`, `server.js`, `demo-aof.js`.

## API

| Method | Path | Body | Description |
|---|---|---|---|
| GET | `/:key` | — | Fetch a value |
| PUT | `/:key` | `{ value, ttlMs? }` | Set a value, optional TTL |
| DELETE | `/:key` | — | Delete a value |

```bash
curl -X PUT localhost:4000/session -d '{"value":"abc123","ttlMs":5000}'
curl localhost:4000/session
```

## Design notes

- LRU order piggybacks on `Map`'s insertion order — touching a key re-inserts it at the "most recent" end.
- Expiry is both lazy (checked on read) and active (`sweepExpired()` runs every 5s), same as real caches.
- Writes append to a log instead of rewriting the full dataset; `compact()` runs every 30s to snapshot + clear the log, bounding its growth (same idea as Redis's AOF).

## Possible extensions

- A binary wire protocol instead of JSON-over-HTTP
- Replication across nodes
