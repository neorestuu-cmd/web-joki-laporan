const fs = require('fs');
const content = fs.readFileSync('index.html', 'utf8');
const lines = content.split('\n');

lines.forEach((l, i) => {
  if (l.includes('.testi-card') || l.includes('.testi-quote') || l.includes('.testi-profile') || l.includes('.testi-grid')) {
    console.log((i + 1) + ': ' + l.trim());
  }
});
