import fs from 'fs';

const content = fs.readFileSync('src/App.tsx', 'utf8');
const lines = content.split('\n');

const regex = /key\s*=\s*\{([^}]+)\}/g;
const keysList: { lineNum: number, value: string, text: string }[] = [];

lines.forEach((line, index) => {
  let match;
  while ((match = regex.exec(line)) !== null) {
    keysList.push({
      lineNum: index + 1,
      value: match[1].trim(),
      text: line.trim()
    });
  }
});

keysList.forEach(k => {
  console.log(`Line ${k.lineNum}: ${k.value}  ===>  ${k.text}`);
});
