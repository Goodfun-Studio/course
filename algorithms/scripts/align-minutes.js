#!/usr/bin/env node
/**
 * align-minutes.js —— 把「声明的时长」对齐到「配音实测时长」。
 *
 * 背景：CHAPTER.minutes 与目录页里的分钟数是手写的，实测有 16 章对不上
 * （ch10 声明 11 分钟、配音实际 2.8 分钟）。以前只影响封面那一行字，人不容易发现；
 * 加了文字稿页之后，同一章的两个页面会并排写出「约 11 分钟」和「约 3 分钟」，
 * 互相打脸 —— 这类自相矛盾的数字正是 AdSense「内容质量」会看的东西。
 *
 * 做法：按 audio/<lang>/timings.js 的 dur 求和，四舍五入到分钟，写成唯一真值。
 * 只改两类位置：章节页的 `minutes: N`、目录页 `['标题', N, { chapter: … }]`。
 *
 * 用法: node algorithms/scripts/align-minutes.js [--dry]
 */
const fs = require('fs');
const path = require('path');

const ROOT = '/Users/ivywu/course/algorithms';
const DRY = process.argv.includes('--dry');

function readTimings(file) {
  if (!fs.existsSync(file)) return null;
  const src = fs.readFileSync(file, 'utf8');
  const i = src.indexOf('{');
  if (i < 0) return null;
  let d = 0, e = -1;
  for (let k = i; k < src.length; k++) {
    if (src[k] === '{') d++;
    else if (src[k] === '}') { d--; if (!d) { e = k; break; } }
  }
  if (e < 0) return null;
  try { return new Function('return (' + src.slice(i, e + 1) + ')')(); } catch { return null; }
}

const minutesOf = (file) => {
  const t = readTimings(file);
  if (!t) return 0;
  const s = Object.values(t).reduce((a, v) => a + (Number(v.dur) || 0), 0);
  return s ? Math.round(s / 60) : 0;
};

const chapters = fs.readdirSync(ROOT)
  .filter(d => /^ch\d+$/.test(d) && fs.existsSync(path.join(ROOT, d, 'index.html')))
  .sort((a, b) => +a.slice(2) - +b.slice(2));

const actual = {};
for (const ch of chapters) {
  const m = minutesOf(path.join(ROOT, ch, 'audio', 'zh', 'timings.js'));
  if (m) actual[+ch.slice(2)] = m;
}

let changed = 0, drift = 0;
const report = [];

/* ---------- 1. 章节页 CHAPTER.minutes ---------- */
for (const ch of chapters) {
  const n = +ch.slice(2);
  if (!actual[n]) continue;
  const file = path.join(ROOT, ch, 'index.html');
  const src = fs.readFileSync(file, 'utf8');
  const m = src.match(/const CHAPTER = \{[^}]*?minutes:\s*([\d.]+)/);
  if (!m) continue;
  const old = parseFloat(m[1]);
  const want = actual[n];
  if (Math.abs(old - want) >= 1) {
    drift++;
    report.push(`${ch}  封面 ${old} → ${want} 分钟`);
    if (!DRY) {
      const out = src.replace(/(const CHAPTER = \{[^}]*?minutes:\s*)([\d.]+)/, `$1${want}`);
      if (out !== src) { fs.writeFileSync(file, out); changed++; }
    }
  }
}

/* ---------- 2. 目录页 ['标题', N, { chapter: N, href: 'chNN/index.html' }] ---------- */
{
  const file = path.join(ROOT, 'index.html');
  let src = fs.readFileSync(file, 'utf8');
  const before = src;
  let hits = 0;
  src = src.replace(/(\['[^']*',\s*)(\d+)(,\s*\{\s*chapter:\s*(\d+),\s*href:\s*'ch)(\d+)(\/index\.html'\s*\}\])/g,
    (all, head, num, mid, chapterNo, dirNo, tail) => {
      const n = +dirNo;
      if (!actual[n]) return all;
      if (+num === actual[n]) return all;
      hits++;
      return `${head}${actual[n]}${mid}${chapterNo}${tail}`;
    });
  if (src !== before) {
    report.push(`目录页  ${hits} 条分钟数对齐`);
    if (!DRY) { fs.writeFileSync(file, src); changed++; }
  }
}

console.log(report.length ? report.join('\n') : '全部一致');
console.log(`\n${DRY ? '[dry] ' : ''}章节页改写 ${changed} 个文件，时长漂移 ${drift} 章。`);