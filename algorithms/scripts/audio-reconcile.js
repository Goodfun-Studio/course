#!/usr/bin/env node
// 对账表：每 beat 一行 —— 改前 timings.dur / 改前 mp3 实测 / 改后 timings.dur / 改后 mp3 实测 / 偏差
// 改前的 timings 取自 git HEAD，改前的 mp3 长度取当前文件（ch16/ch18 的音频本来就没动）
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = '/Users/ivywu/course/algorithms';
const chapters = process.argv.slice(2).filter(a => /^ch\d+$/.test(a));

const loadSrc = src => { const c = { window: {} }; vm.runInNewContext(src, c); return c.window.TIMINGS; };
const gitShow = p => {
  try { return execFileSync('git', ['show', 'HEAD:' + p], { cwd: '/Users/ivywu/course', encoding: 'utf8' }); }
  catch (e) { return ''; }
};
const probe = f => {
  try {
    return parseFloat(execFileSync('ffprobe', ['-v', 'quiet', '-show_entries', 'format=duration',
      '-of', 'csv=p=0', f], { encoding: 'utf8' }).trim());
  } catch (e) { return NaN; }
};
// HEAD 里 audio/zh/*.mp3 的文件大小（0 = 空占位文件，不存在 = 当时根本没建）
const headSizes = ch => {
  const out = execFileSync('git', ['ls-tree', '-r', '-l', 'HEAD', `algorithms/${ch}/audio/zh/`],
    { cwd: '/Users/ivywu/course', encoding: 'utf8' });
  const map = {};
  out.split('\n').forEach(line => {
    const f = line.trim().split(/\s+/);          // mode type sha size path
    if (f.length >= 5 && f[4].endsWith('.mp3')) map[path.basename(f[4], '.mp3')] = Number(f[3]);
  });
  return map;
};

for (const ch of chapters) {
  const dir = path.join(ROOT, ch);
  const rel = `algorithms/${ch}/audio/zh/timings.js`;
  const old = loadSrc(gitShow(rel));
  const now = loadSrc(fs.readFileSync(path.join(dir, 'audio/zh/timings.js'), 'utf8'));
  const hsz = headSizes(ch);
  console.log(`\n### ${ch}\n`);
  console.log('| beat | 改前 dur | 改前 mp3 实测 | 改后 mp3 实测 | 改后 dur | 改后偏差 dur−mp3 | 改前偏差 dur−mp3 |');
  console.log('|---|---|---|---|---|---|---|');
  const rows = [];
  for (const [id, t] of Object.entries(now)) {
    const mp3 = path.join(dir, 'audio/zh', `${id}.mp3`);
    const aNow = probe(mp3);
    const o = old[id] || {};
    const oDur = typeof o.dur === 'number' ? o.dur : NaN;
    const oSize = hsz[id];
    // ch16/ch18 的音频本来就没动 → 改前实测 = 当前文件；ch17 是 0 字节占位；ch20/ch25 没有 mp3
    const oMp3 = oSize === undefined ? NaN : (oSize === 0 ? 0 : aNow);
    rows.push({ id, oDur, oMp3, oSize, aNow, nDur: t.dur });
  }
  for (const r of rows) {
    const oMp3Txt = r.oSize === undefined ? '无 mp3'
      : r.oSize === 0 ? '0 字节（空占位）' : r.oMp3.toFixed(2);
    const oDiff = Number.isFinite(r.oDur) && r.oMp3 > 0 ? (r.oDur - r.oMp3).toFixed(2) : '—';
    console.log(`| ${r.id} | ${Number.isFinite(r.oDur) ? r.oDur.toFixed(2) : '—'} | ${oMp3Txt} | ${r.aNow.toFixed(2)} | ${r.nDur.toFixed(2)} | ${(r.nDur - r.aNow).toFixed(2)} | ${oDiff} |`);
  }
  const sum = (f) => rows.reduce((n, r) => n + (Number.isFinite(f(r)) ? f(r) : 0), 0);
  console.log(`\n合计：改前 timings ${sum(r => r.oDur).toFixed(1)}s / 改后 timings ${sum(r => r.nDur).toFixed(1)}s`
    + ` / 改后 mp3 ${sum(r => r.aNow).toFixed(1)}s = ${(sum(r => r.aNow) / 60).toFixed(2)} 分钟`);
}
