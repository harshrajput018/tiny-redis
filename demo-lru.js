const KVStore = require('./src/store');

const store = new KVStore(3); // only room for 3 items

store.set('a', 1);
store.set('b', 2);
store.set('c', 3);
console.log('after filling a,b,c ->', [...store.data.keys()]);

store.get('a'); // touch "a" so it becomes most-recently-used
console.log('after touching a ->', [...store.data.keys()]);

store.set('d', 4); // store is full, should evict least-recently-used
console.log('after adding d ->', [...store.data.keys()]);

console.log('get b (should be evicted) ->', store.get('b'));
console.log('get a (should still exist) ->', store.get('a'));
