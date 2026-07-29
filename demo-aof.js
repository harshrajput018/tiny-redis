const fs = require('fs');
const path = require('path');
const KVStore = require('./src/store');

const filePath = path.join(__dirname, 'data.json');
const logPath = `${filePath}.aof`;

const store = new KVStore(10, filePath);

console.log('current keys on startup ->', [...store.data.keys()]);

store.set('a', 1);
store.set('b', 2);
store.set('a', 3); // update
store.del('b');

console.log('\n--- log file contents (one line per change) ---');
console.log(fs.readFileSync(logPath, 'utf-8'));

console.log('--- snapshot file contents (unchanged until compact) ---');
console.log(fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf-8') : '(no snapshot yet)');

console.log('\nrunning compact()...');
store.compact();

console.log('--- log file after compact (should be empty) ---');
console.log(JSON.stringify(fs.readFileSync(logPath, 'utf-8')));

console.log('--- snapshot file after compact ---');
console.log(fs.readFileSync(filePath, 'utf-8'));
