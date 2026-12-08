#!/usr/bin/env node
/**
 * tween-args.js —— 第七类缺陷：tw() 的 t0 与 dur 写反
 *
 * 引擎签名是 tw(el, to, t0, dur, ease)，第 3 位是「开始时刻」、第 4 位是「持续时长」。
 * 写反之后：元素从 0.3 秒起就开始慢慢淡入，而「慢慢」的时长由某个 mark 决定（可能 24 秒），
 * 于是**旁白还没讲到，东西已经慢慢出现了**；但最后一帧是对的，所以：
 *   verify_ch（比值/覆盖/变色）、visual-audit、contrast-audit、dead-elements 全都不报。
 * 这是「声画同步」这条核心承诺上唯一一类四道门禁都抓不到的错。
 *
 * 判据（只认无歧义的那种）：tw(el, {...}, <3 以内的小字面数字>, <含 m( / mark( 的表达式>)
 * 即「开始时刻是字面 0.2/0.3/0.4，持续时长却是个 mark」——意图必然是反过来。
 *
 * 合法不算：tw(x, {...}, m('a'), dur - m('a')) 这类「一直淡到结尾」的写法，
 * 第 3 参数是 mark、不在判据内。
 *
 * 用法：node algorithms/scripts/tween-args.js [chNN …]
 */
const fs = require('fs');
const path = require('path');

const ROOT = '/Users/ivywu/course/algorithms';

function splitArgs(s) {
  const out = [];
  let depth = 0, cur = '';
  for (const ch of s) {
    if ('({['.includes(ch)) depth++;
    else if (')}]'.includes(ch)) depth--;
    if (ch === ',' && depth === 0) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map(a => a.trim());
}

function scan(file) {
  const src = fs.readFileSync(file, 'utf8');
  const hits = [];
  let i = 0;
  while (true) {
    i = src.indexOf('tw(', i);
    if (i < 0) break;
    if (i > 0 && /[\w$.]/.test(src[i - 1])) { i += 3; continue; }   // 跳过 foo.tw(
    let j = i + 3, depth = 0;
    while (j < src.length) {
      if (src[j] === '(') depth++;
      else if (src[j] === ')') { depth--; if (depth === 0) break; }
      j++;
    }
    const args = splitArgs(src.slice(i + 3, j));
    const line = src.slice(0, i).split('\n').length;
    i = j;
    if (args.length !== 4) continue;
    const [el, to, t0, dur] = args;
    if (!/^[\d.]+$/.test(t0)) continue;
    if (parseFloat(t0) >= 3) continue;
    if (!/\bm\(|\bmark\(/.test(dur)) continue;
    hits.push({ line, t0, dur, el, to });
  }
  return hits;
}

const only = process.argv.slice(2).filter(a => /^ch\d+$/.test(a));
const chapters = only.length ? only : fs.readdirSync(ROOT).filter(d => /^ch\d+$/.test(d)).sort();
let total = 0;
for (const ch of chapters) {
  const f = path.join(ROOT, ch, 'index.html');
  if (!fs.existsSync(f)) continue;
  const hits = scan(f);
  if (!hits.length) continue;
  total += hits.length;
  console.log(`${ch}  ⚠︎  ${hits.length} 处 t0/dur 写反`);
  hits.slice(0, 4).forEach(h => console.log(`      L${h.line}  tw(${h.el.slice(0, 22)}, …, ${h.t0}, ${h.dur.slice(0, 34)})`));
}
console.log(total ? `\n合计 ${total} 处（第 3 参数是小字面数、第 4 参数却是 mark —— 意图应是 t0=mark, dur=小字面数）`
                  : '\n✓ 未发现 t0/dur 写反');