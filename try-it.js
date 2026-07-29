const path = require('path');
const KVStore = require('./src/store');

const store = new KVStore(10, path.join(__dirname, 'data.json'));

store.set('username', 'harsh');
store.set('theme', 'dark');
store.set('temp-code', '99881', 5000); // this one disappears after 5 seconds

console.log('username ->', store.get('username'));
console.log('theme ->', store.get('theme'));
console.log('temp-code ->', store.get('temp-code'));
