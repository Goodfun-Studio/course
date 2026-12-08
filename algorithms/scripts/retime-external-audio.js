#!/usr/bin/env node
/**
 * retime-external-audio.js —— 音频是对的、只有 timings 是错的章节，按实测时长重写 timings.js。
 *
 * 适用场景（「(a) 型」）：mp3 与 narration.zh.json 逐句一致（可用 whisper 转写核对），
 * 但 timings.dur 是当初估出来的（实测比 mp3 长 10~20s），marks 也是按那个假时长手撒的。
 *
 * 做法：
 *   dur   = ffprobe 实测时长 + TAIL(1.0s，与 ch45 口径一致)
 *   marks = 原 mark × (实测时长 / 原 dur)，即把作者撒的 mark 按真实语音长度等比压缩；
 *           末尾夹到 spoken - 0.3，保证最后一个 mark 不落在 dur 上（否则元素永不淡入）。
 * 音频文件一个字节都不动。
 *
 * 用法：node algorithms/scripts/retime-external-audio.js ch16 ch18 [--dry]
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const TAIL = 1.0;
const ROOT = '/Users/ivywu/course/algorithms';
const DRY = process.argv.includes('--dry');
const chapters = process.argv.slice(2).filter(a => /^ch\d+$/.test(a));

const probe = f => parseFloat(execFileSync('ffprobe', [
  '-v', 'quiet', '-show_entries', 'format=duration', '-of', 'csv=p=0', f,
], { encoding: 'utf8' }).trim());

const r2 = n => Math.round(n * 100) / 100;

for (const ch of chapters) {
  const dir = path.join(ROOT, ch);
  const tfile = path.join(dir, 'audio/zh/timings.js');
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(tfile, 'utf8'), ctx);
  const old = ctx.window.TIMINGS;
  const out = {};
  const rows = [];
  for (const [id, t] of Object.entries(old)) {
    const mp3 = path.join(dir, 'audio/zh', `${id}.mp3`);
    if (!fs.existsSync(mp3)) { rows.push([id, '缺 mp3，跳过']); continue; }
    const spoken = r2(probe(mp3));
    const k = spoken / t.dur;
    const marks = {};
    for (const [m, v] of Object.entries(t.marks || {})) {
      marks[m] = Math.min(r2(v * k), r2(spoken - 0.3));
    }
    out[id] = { dur: r2(spoken + TAIL), marks, cues: Array.isArray(t.cues) ? t.cues : [] };
    rows.push([id, `dur ${t.dur} → ${out[id].dur}`, `实测 ${spoken}`, `marks×${k.toFixed(3)} (${Object.keys(marks).length})`]);
  }
  const items = Object.entries(out);
  const lines = ['window.TIMINGS = {'];
  items.forEach(([k, v], i) => {
    lines.push(`  ${JSON.stringify(k)}: { "dur": ${v.dur}, "marks": ${JSON.stringify(v.marks)}, "cues": [] }`
      + (i < items.length - 1 ? ',' : ''));
  });
  lines.push('};');
  console.log(`== ${ch}  ${items.length} beats，总时长 ${items.reduce((n, [, v]) => n + v.dur, 0).toFixed(1)}s`);
  rows.forEach(r => console.log('  ' + r[0].padEnd(18) + r.slice(1).join('  ')));
  if (!DRY) {
    fs.writeFileSync(tfile, lines.join('\n') + '\n');
    console.log('  written ' + tfile);
  }
}
