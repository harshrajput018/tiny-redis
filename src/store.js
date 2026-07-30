const fs = require('fs');

class KVStore {
  constructor(capacity = Infinity, filePath = null) {
    this.capacity = capacity;
    this.filePath = filePath;
    this.logPath = filePath ? `${filePath}.aof` : null;
    this.data = new Map();

    if (this.filePath) {
      this.loadFromDisk();
    }
  }

  appendLog(record) {
    if (!this.logPath) return;
    fs.appendFileSync(this.logPath, JSON.stringify(record) + '\n');
  }

  saveSnapshot() {
    if (!this.filePath) return;
    const entries = [...this.data.entries()];
    fs.writeFileSync(this.filePath, JSON.stringify(entries));
  }

  compact() {
    this.saveSnapshot();
    if (this.logPath) {
      fs.writeFileSync(this.logPath, '');
    }
  }

  loadFromDisk() {
    if (!this.filePath) return;

    if (fs.existsSync(this.filePath)) {
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      if (raw) {
        const entries = JSON.parse(raw);
        const now = Date.now();
        for (const [key, entry] of entries) {
          if (entry.expiresAt !== null && now > entry.expiresAt) continue;
          this.data.set(key, entry);
        }
      }
    }

    if (this.logPath && fs.existsSync(this.logPath)) {
      const lines = fs.readFileSync(this.logPath, 'utf-8').split('\n').filter(Boolean);
      for (const line of lines) {
        const record = JSON.parse(line);
        if (record.op === 'set') {
          this._applySet(record.key, record.value, record.expiresAt);
        } else if (record.op === 'del') {
          this.data.delete(record.key);
        }
      }
    }
  }

  _applySet(key, value, expiresAt) {
    if (this.data.has(key)) {
      this.data.delete(key);
    }
    this.data.set(key, { value, expiresAt });

    if (this.data.size > this.capacity) {
      const oldestKey = this.data.keys().next().value;
      this.data.delete(oldestKey);
    }
  }

  set(key, value, ttlMs = null) {
    const expiresAt = ttlMs ? Date.now() + ttlMs : null;
    this._applySet(key, value, expiresAt);
    this.appendLog({ op: 'set', key, value, expiresAt });
  }

  get(key) {
    const entry = this.data.get(key);
    if (!entry) return undefined;

    if (entry.expiresAt !== null && Date.now() > entry.expiresAt) {
      this.data.delete(key);
      return undefined;
    }

    this.data.delete(key);
    this.data.set(key, entry);

    return entry.value;
  }

  has(key) {
    return this.get(key) !== undefined;
  }

  del(key) {
    const existed = this.data.delete(key);
    this.appendLog({ op: 'del', key });
    return existed;
  }

  size() {
    return this.data.size;
  }

  entries() {
    const now = Date.now();
    const result = [];

    for (const [key, entry] of this.data) {
      if (entry.expiresAt !== null && now > entry.expiresAt) continue;
      result.push({ key, value: entry.value, expiresAt: entry.expiresAt });
    }

    return result;
  }

  sweepExpired() {
    const now = Date.now();
    let removed = 0;

    for (const [key, entry] of this.data) {
      if (entry.expiresAt !== null && now > entry.expiresAt) {
        this.data.delete(key);
        this.appendLog({ op: 'del', key });
        removed++;
      }
    }

    return removed;
  }
}

module.exports = KVStore;
