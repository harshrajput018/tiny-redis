const KVStore = require('./src/store');

const store = new KVStore();

store.set('name', 'harsh');
console.log('get name ->', store.get('name'));

store.set('session', 'abc123', 2000); // expires in 2 seconds
console.log('get session (immediately) ->', store.get('session'));

setTimeout(() => {
  console.log('get session (after 2.5s) ->', store.get('session'));
}, 2500);

console.log('size ->', store.size());
store.del('name');
console.log('after del, get name ->', store.get('name'));
