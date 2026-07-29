const http = require('http');
const path = require('path');
const KVStore = require('./src/store');

const store = new KVStore(100, path.join(__dirname, 'data.json'));

function readBody(req) {
  return new Promise((resolve, reject) => {
    let chunks = '';
    req.on('data', (chunk) => {
      chunks += chunk;
    });
    req.on('end', () => resolve(chunks));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const key = decodeURIComponent(req.url.slice(1)); // strip leading "/"

  if (!key) {
    res.writeHead(400).end(JSON.stringify({ error: 'missing key in URL' }));
    return;
  }

  if (req.method === 'GET') {
    const value = store.get(key);
    if (value === undefined) {
      res.writeHead(404).end(JSON.stringify({ error: 'not found' }));
    } else {
      res.writeHead(200).end(JSON.stringify({ key, value }));
    }
    return;
  }

  if (req.method === 'PUT') {
    const body = await readBody(req);
    const { value, ttlMs } = JSON.parse(body);
    store.set(key, value, ttlMs ?? null);
    res.writeHead(200).end(JSON.stringify({ key, value }));
    return;
  }

  if (req.method === 'DELETE') {
    const existed = store.del(key);
    res.writeHead(200).end(JSON.stringify({ key, deleted: existed }));
    return;
  }

  res.writeHead(405).end(JSON.stringify({ error: 'method not allowed' }));
});

const PORT = 4000;
server.listen(PORT, () => {
  console.log(`kv-store server listening on http://localhost:${PORT}`);
});

const COMPACT_INTERVAL_MS = 30_000;
setInterval(() => {
  store.compact();
  console.log(`[compaction] snapshot saved, log cleared at ${new Date().toISOString()}`);
}, COMPACT_INTERVAL_MS);

const SWEEP_INTERVAL_MS = 5_000;
setInterval(() => {
  const removed = store.sweepExpired();
  if (removed > 0) {
    console.log(`[sweep] removed ${removed} expired key(s) at ${new Date().toISOString()}`);
  }
}, SWEEP_INTERVAL_MS);
