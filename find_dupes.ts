
import fs from 'fs';

const content = fs.readFileSync('src/App.tsx', 'utf8');
const keyMatches = content.match(/key=\{(`.*`|'.*'|")\}/g) || [];

const keys = keyMatches.map(m => {
    // Extract the content inside key={}
    const match = m.match(/key=\{(.*)\}/);
    return match ? match[1] : m;
});

const counts: { [key: string]: number } = {};
keys.forEach(k => {
    if (k.includes('${')) {
        // If it's a template literal, check if the prefix + suffix are unique
        // This is a bit complex, but let's at least find identical strings
        counts[k] = (counts[k] || 0) + 1;
    } else {
        counts[k] = (counts[k] || 0) + 1;
    }
});

Object.entries(counts).forEach(([k, c]) => {
    if (c > 1) console.log(`${c} times: ${k}`);
});
