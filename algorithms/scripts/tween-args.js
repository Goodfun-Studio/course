#!/usr/bin/env node
/**
 * tween-args.js —— 第七类缺陷：tw() 的 t0 与 dur 写反
 *
 * 引擎签名 tw(el, to, t0, dur, ease)：第 3 位是「开始时刻」、第 4 位是「持续时长」。
 * 写反之后元素从很早就开始缓慢淡入，而「缓慢」的时长由某个时间表达式决定（可能几十秒），
 * 于是**旁白还没讲到，东西已经提前出现了**；但最后一帧是对的，所以
 * verify_ch / visual-audit / contrast-audit / dead-elements 四道门禁全都不报。
 *
 * 判据：第 3 参数是「小于 3 的字面数字」，第 4 参数是「非字面数字的时间表达式」
 * （m('x') / mark(…) / nodeTime / layerTimes[i] / dur - m('a') …）。
 * 唯一例外：第 4 参数形如 `dur - m(...)`（一直淡到结尾）属合法写法，跳过。
 *
 * ⚠ 历史教训（2026-12，被 worker 抓出来的）：本脚本第一版的括号扫描有两个 bug ——
 *   ① `depth` 从 0 起算，没数 `tw(` 自己那个左括号，于是要等一个多余的 `)` 才归零；
 *   ② 不跳过字符串与注释，ch27 里一段模板字符串直接让扫描跑飞。
 * 结果 ch27 真值 85 处，脚本只报 28 处，漏 59 处，而「脚本报 0」被当成了「真没有」。
 * 现在的扫描器正确处理括号、单/双引号、模板字符串（含 ${}）、// 与 /* *\/ 注释。
 *
 * 用法：node algorithms/scripts/tween-args.js [chNN …]
 */
const fs = require('fs');
const path = require('path');
const ROOT = process.env.TA_ROOT || '/Users/ivywu/course/algorithms';

/** 从 src[open] === '(' 开始，返回配对 ')' 的下标；跳过字符串/注释/模板 */
function matchParen(src, open) {
  let depth = 0, i = open;
  while (i < src.length) {
    const c = src[i], n = src[i + 1];
    if (c === '/' && n === '/') { const e = src.indexOf('\n', i); i = e < 0 ? src.length : e; continue; }
    if (c === '/' && n === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; continue; }
    if (c === "'" || c === '"') {
      i++;
      while (i < src.length && src[i] !== c) { if (src[i] === '\\') i++; i++; }
      i++; continue;
    }
    if (c === '`') {
      i++;
      while (i < src.length && src[i] !== '`') {
        if (src[i] === '\\') { i += 2; continue; }
        if (src[i] === '$' && src[i + 1] === '{') {       // ${ ... } 里可能有括号
          i = matchBrace(src, i + 1) + 1; continue;
        }
        i++;
      }
      i++; continue;
    }
    if (c === '(') depth++;
    else if (c === ')') { depth--; if (depth === 0) return i; }
    i++;
  }
  return -1;
}
function matchBrace(src, open) {
  let depth = 0, i = open;
  while (i < src.length) {
    const c = src[i];
    if (c === "'" || c === '"') { i++; while (i < src.length && src[i] !== c) { if (src[i] === '\\') i++; i++; } i++; continue; }
    if (c === '`') { i = matchParen.call(null, src, i) === -1 ? i + 1 : i + 1; /* 简化：模板里再套模板极罕见 */ i++; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return i; }
    i++;
  }
  return -1;
}

function splitArgs(s) {
  const out = []; let depth = 0, cur = '', i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === "'" || c === '"') { const q = c; cur += c; i++; while (i < s.length && s[i] !== q) { if (s[i] === '\\') { cur += s[i]; i++; } cur += s[i]; i++; } cur += q; i++; continue; }
    if (c === '`') { cur += c; i++; while (i < s.length && s[i] !== '`') { if (s[i] === '\\') { cur += s[i]; i++; } cur += s[i]; i++; } cur += '`'; i++; continue; }
    if ('({['.includes(c)) depth++;
    else if (')}]'.includes(c)) depth--;
    if (c === ',' && depth === 0) { out.push(cur); cur = ''; }
    else cur += c;
    i++;
  }
  out.push(cur);
  return out.map(a => a.trim());
}

/**
 * 把注释与字符串内容替换成空格（保留长度与换行），避免「注释里写的示例代码」
 * 被当成真代码扫出来 —— ch27 L408 的注释里就原样引了 tw(result,{o:1},0.5,m('efficient'))，
 * 第一版脚本把它报成了未修的缺陷。
 */
function mask(src) {
  const out = src.split('');
  let i = 0;
  const blank = (a, b) => { for (let k = a; k < b; k++) if (out[k] !== '\n') out[k] = ' '; };
  while (i < src.length) {
    const c = src[i], n = src[i + 1];
    if (c === '/' && n === '/') { const e = src.indexOf('\n', i); const end = e < 0 ? src.length : e; blank(i, end); i = end; continue; }
    if (c === '/' && n === '*') { const e = src.indexOf('*/', i + 2); const end = e < 0 ? src.length : e + 2; blank(i, end); i = end; continue; }
    if (c === "'" || c === '"' ) {
      let j = i + 1;
      while (j < src.length && src[j] !== c) { if (src[j] === '\\') j++; j++; }
      blank(i + 1, j); i = j + 1; continue;
    }
    if (c === '`') {
      let j = i + 1;
      while (j < src.length && src[j] !== '`') { if (src[j] === '\\') j++; j++; }
      blank(i + 1, j); i = j + 1; continue;
    }
    i++;
  }
  return out.join('');
}

function scan(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const src = mask(raw);
  const hits = [];
  const re = /\btw\s*\(/g;
  let m;
  while ((m = re.exec(src))) {
    const prev = src[m.index - 1];
    if (prev && /[\w$.]/.test(prev)) continue;         // 跳过 foo.tw(
    const open = src.indexOf('(', m.index);
    const close = matchParen(src, open);
    if (close < 0) continue;
    const args = splitArgs(raw.slice(open + 1, close));
    const line = raw.slice(0, m.index).split('\n').length;
    if (args.length !== 4) continue;
    const [el, to, t0, dur] = args;
    if (!/^[\d.]+$/.test(t0) || parseFloat(t0) >= 3) continue;
    if (/^[\d.]+$/.test(dur)) continue;                // 字面时长，没写反
    if (/^dur\s*-\s*m\(/.test(dur)) continue;          // 合法的「一直淡到结尾」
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
  hits.slice(0, 4).forEach(h => console.log(`      L${h.line}  tw(${h.el.slice(0, 20)}, …, ${h.t0}, ${h.dur.slice(0, 36)})`));
}
console.log(total ? `\n合计 ${total} 处` : '\n✓ 未发现 t0/dur 写反');
