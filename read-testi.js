const fs = require('fs');
const content = fs.readFileSync('index.html', 'utf8');
const lines = content.split('\n');
const start = lines.findIndex(l => l.includes('id="pengalaman-siswa"'));
console.log('start line:', start + 1);
console.log(lines.slice(start, start + 75).map((l, i) => (start + 1 + i) + ': ' + l).join('\n'));
