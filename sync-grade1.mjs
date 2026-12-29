// 把 Grade1.md 中的词表和对话嵌入网页，方便离线直接打开 index.html。
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const markdown = readFileSync(new URL('Grade1.md', import.meta.url), 'utf8');
const page = new URL('index.html', import.meta.url);
const html = readFileSync(page, 'utf8');
const books = { '1A': [], '1B': [] };

for (const section of markdown.split(/^## /m).slice(1)) {
  const heading = section.match(/^[上下]册（(1[AB])）｜Unit (\d+) (.+?) [\u4e00-\u9fff]/);
  assert(heading, '请检查单元标题：' + section.split('\n')[0]);
  const [, book, number, name] = heading;
  const label = `Unit ${number} · ${name}`;
  assert.equal(Number(number), books[book].length + 1, book + ' ' + label);
  const dialogueTitle = section.match(/^### (.+对话.*)$/m)?.[1];
  const word = [], dialogue = [];
  for (const table of section.matchAll(/^\| --- \|.*\r?\n((?:\|.*\|\r?\n?)+)/gm)) {
    for (const line of table[1].trim().split(/\r?\n/)) {
      const cells = line.slice(1, -1).split('|').map(cell => cell.trim());
      assert([2, 4].includes(cells.length) && cells.slice(-2).every(Boolean), line);
      if (cells.length === 2) word.push(cells);
      else {
        assert(cells[1] && (cells[0] || dialogue.length), line);
        assert.equal(cells[2].split(/(?<=[.!?])\s+/).length, cells[3].split(/(?<=[。！？])/).length, line);
        dialogue.push(cells);
      }
    }
  }
  assert(word.length && dialogueTitle && dialogue.length, book + ' ' + label);
  books[book].push({ label, word, dialogueTitle, dialogue });
}

const lines = ['    const gradeOne = {'];
for (const [book, units] of Object.entries(books)) {
  assert.equal(units.length, 10, book + ' 应有 10 个单元');
  lines.push(`      '${book}': [`);
  for (const { label, word, dialogueTitle, dialogue } of units) {
    lines.push('        {', '          label: ' + JSON.stringify(label) + ',',
      '          word: ' + JSON.stringify(word) + ',',
      '          dialogueTitle: ' + JSON.stringify(dialogueTitle) + ',',
      '          dialogue: [', ...dialogue.map(row => '            ' + JSON.stringify(row) + ','),
      '          ]', '        },');
  }
  lines.push('      ],');
}
lines.push('    };');
const block = /^    const gradeOne = [\s\S]*?;(?=\r?\n    \/\/ end Grade1\.md)/m;
assert(block.test(html), '找不到一年级数据区');
const updated = html.replace(block, () => lines.join('\n').replaceAll('<', '\\u003c'));
if (updated !== html) writeFileSync(page, updated);
