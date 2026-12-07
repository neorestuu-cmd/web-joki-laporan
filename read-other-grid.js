const fs = require('fs');
const content = fs.readFileSync('index.html', 'utf8');
const lines = content.split('\n');

const start = lines.findIndex(l => l.includes('<div class="features-other-grid">'));
console.log(lines.slice(start, start + 55).map((l, i) => (start + 1 + i) + ': ' + l).join('\n'));
