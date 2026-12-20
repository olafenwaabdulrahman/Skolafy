import fs from 'fs';

const content = fs.readFileSync('src/App.tsx', 'utf8');
const keys = content.match(/key={`[^`]*`}/g) || [];

const counts: { [key: string]: number } = {};
keys.forEach(k => counts[k] = (counts[k] || 0) + 1);

Object.entries(counts).forEach(([k, c]) => {
  if (c > 1) console.log(`${c} times: ${k}`);
});
