const path = require('path');
const KVStore = require('./src/store');

const filePath = path.join(__dirname, 'data.json');
const store = new KVStore(10, filePath);

console.log('current keys on startup ->', [...store.data.keys()]);

if (!store.has('visits')) {
  store.set('visits', 1);
} else {
  store.set('visits', store.get('visits') + 1);
}

console.log('visits ->', store.get('visits'));
