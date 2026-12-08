#!/usr/bin/env node
// ch25 的 beat 用的是固定「时间槽」：tl(el, 17.38 / 14.48 / 11.59 / 8.69, …)——这 4 个数是
// 为假的 20s dur 铺的占位槽（所有 beat 都一样）。真实旁白 19.8~31.8s，所以收尾动画提前一半就停了。
// 这里按 beat 把 4 个槽按 k = target / 17.38 等比拉伸（相对链 '>' / '<' 的间隔不动），
// target = max(最后 mark + 0.6, 0.86 × dur)，且不超过 dur - 0.8（收尾 tween 0.6s 之后仍在 dur 内）。
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const CH = process.argv[2] || 'ch25';
const DRY = process.argv.includes('--dry');
const ROOT = path.join(__dirname, '..');
const DIR = path.join('/Users/ivywu/course/algorithms', CH);
const htmlFile = path.join(DIR, 'index.html');
let html = fs.readFileSync(htmlFile, 'utf8');

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(DIR, 'audio/zh/timings.js'), 'utf8'), ctx);
const T = ctx.window.TIMINGS;

// beat id → 函数名（BEATS 数组里 ['id', '标题', fn, …]）
const beats = [...html.matchAll(/\[\x27([a-zA-Z0-9_-]+)\x27, \x27[^\x27]*\x27, ([a-zA-Z0-9_]+),/g)]
  .map(m => [m[1], m[2]]);

const report = [];
for (const [id, fn] of beats) {
  const t = T[id];
  if (!t) { report.push([id, 'no timings', '', '', '']); continue; }
  const markVals = Object.values(t.marks);
  const lastMark = markVals.length ? Math.max(...markVals) : 0;
  const start = html.indexOf('function ' + fn + '(');
  if (start < 0) { report.push([id, 'fn not found', '', '', '']); continue; }
  const nextFn = html.indexOf('\nfunction ', start + 10);
  const body = html.slice(start, nextFn > 0 ? nextFn : html.length);

  // 只用「同一个字面量出现在 ≥3 处」的时间槽，避免误伤 x/y/半径之类的偶合数字
  const lit = [...body.matchAll(/\btl\(\s*[^,]+,\s*(\d+(?:\.\d+)?)\s*[,)]/g)].map(m => parseFloat(m[1]));
  const counts = {};
  lit.forEach(v => { counts[v] = (counts[v] || 0) + 1; });
  const slots = Object.keys(counts).map(Number).filter(v => v >= 1).sort((a, b) => b - a);
  if (!slots.length) { report.push([id, 'no absolute tl slot', t.dur, '', '']); continue; }
  const maxSlot = slots[0];

  const target = Math.min(Math.max(lastMark + 0.6, 0.86 * t.dur), t.dur - 0.8);
  const k = target / maxSlot;
  const map = new Map(slots.map(v => [v, Math.round(v * k * 100) / 100]));

  // 从后往前替换，避免位移影响
  let newBody = body;
  const used = [];
  for (const v of [...slots].sort((a, b) => a - b)) {
    const nv = map.get(v);
    const re = new RegExp('(\\btl\\(\\s*[^,]+,\\s*)' + v.toFixed(2).replace('.', '\\.') + '(\\s*[,)])', 'g');
    const hits = (newBody.match(re) || []).length;
    if (hits) used.push(v + '→' + nv + '(' + hits + ')');
    newBody = newBody.replace(re, '$1' + nv.toFixed(2) + '$2');
  }
  // 整数写法（如 tl(x, 8, …)）单独处理
  for (const v of slots) {
    if (Number.isInteger(v)) {
      const nv = map.get(v);
      const re = new RegExp('(\\btl\\(\\s*[^,]+,\\s*)' + v + '(\\s*[,)])', 'g');
      const hits = (newBody.match(re) || []).length;
      if (hits) used.push(v + '→' + nv + '+' + hits);
      newBody = newBody.replace(re, '$1' + nv.toFixed(2) + '$2');
    }
  }
  html = html.slice(0, start) + newBody + html.slice(start + body.length);
  report.push([id, 'k=' + k.toFixed(3), 'dur=' + t.dur, 'lastMark=' + lastMark, 'target=' + target.toFixed(2)]);
  report.push(['   ', 'slots', slots.join(','), '→', used.join(' ')]);
}

report.forEach(r => console.log(r.join('  ')));
if (DRY) { console.log('(dry run, 未写回)'); process.exit(0); }
fs.writeFileSync(htmlFile, html);
console.log('written ' + htmlFile);
