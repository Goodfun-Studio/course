#!/usr/bin/env node
/**
 * build-en-chapter.js —— 把中文章节装配成英文版。
 *
 * 用法: node algorithms/scripts/build-en-chapter.js ch49 [ch05 ch06 ...]
 *
 * 输入:
 *   algorithms/chNN/index.html          （中文源，只读，绝不修改）
 *   algorithms/en/chNN/strings.en.json  （中文画面串 → 英文，人工翻译）
 * 输出:
 *   algorithms/en/chNN/index.html
 *
 * 装配时做四件事：
 *   1. 按 strings.en.json 替换画面文字（**按长度倒序**，否则短串先替换会把长串拆碎）
 *   2. 英文里的撇号统一换成 ’，否则会打断 JS 单引号字符串
 *   3. 相对路径 ../lib → ../../lib、audio/zh → audio/en
 *   4. 改 CHAPTER（language:'en'）与 <title>
 *
 * 最后检查：脚本里不允许残留中文字符串（注释不算），有一条就报错退出。
 */
const fs = require('fs');
const path = require('path');

const ROOT = '/Users/ivywu/course/algorithms';
const chapters = process.argv.slice(2);
if (!chapters.length) { console.error('用法: node build-en-chapter.js chNN [...]'); process.exit(2); }

let failed = 0;

for (const ch of chapters) {
  const src = path.join(ROOT, ch, 'index.html');
  const mapFile = path.join(ROOT, 'en', ch, 'strings.en.json');
  if (!fs.existsSync(src)) { console.log(`${ch}  ✗ 缺中文源 ${src}`); failed++; continue; }
  if (!fs.existsSync(mapFile)) { console.log(`${ch}  ✗ 缺翻译表 en/${ch}/strings.en.json`); failed++; continue; }

  let s = fs.readFileSync(src, 'utf8');
  const map = JSON.parse(fs.readFileSync(mapFile, 'utf8'));

  // 1) 按长度倒序替换
  const entries = Object.entries(map).sort((a, b) => b[0].length - a[0].length);
  let hit = 0;
  for (const [zh, enRaw] of entries) {
    if (!s.includes(zh)) continue;
    const en = String(enRaw).replace(/'/g, '’');
    s = s.split(zh).join(en);
    hit++;
  }

  // 2) 路径
  s = s.replace('../lib/engine.css', '../../lib/engine.css')
       .replace('../lib/engine.js', '../../lib/engine.js')
       .replace('../lib/math.js', '../../lib/math.js')
       .replace('audio/zh/timings.js', 'audio/en/timings.js')
       .replace('../analytics-config.js', '../../analytics-config.js')
       .replace('../analytics.js', '../../analytics.js');

  // 2.5) 绝对秒数按比例缩放：老章节（ch05/ch14 等）的画面里混着 `tw(el, {..}, 17.0, .7)` 这种硬编码秒数，
  //      英文旁白比中文短时，那些动画会落在 beat 之外、元素永不出现。钳到 dur-0.8 即可，
  //      中文节奏不变（中文那边本来就够长），英文也不会再有「从没显示过」的元素。
  s = scaleAbsoluteTimes(s, ch);

  // 2.8) 界面语言：引擎用 <html lang> 决定封面/按钮/提示的文案（CHAPTER.language 只管音频目录）
  s = s.replace(/<html\s+lang="[^"]*"/, '<html lang="en"');

  // 3) 章节元信息
  // 封面时长按英文音频实测算，不信任手填的 __minutes（会与 timings 漂）
  const enT = loadTimings(path.join(ROOT, 'en', ch, 'audio/en/timings.js'));
  const realMin = enT ? Math.max(1, Math.round(Object.values(enT).reduce((a, v) => a + v.dur, 0) / 60)) : (map.__minutes || 8);
  const num = +ch.slice(2);
  const zhTitle = (fs.readFileSync(src, 'utf8').match(/<title>([^<]*)</) || [])[1] || ch;
  const enTitle = (map.__title || '').toString().replace(/'/g, '’');
  s = s.replace(/const CHAPTER = \{[^}]*\};/,
    `const CHAPTER = { number: ${num}, title: '${enTitle || enTitleFallback(zhTitle)}', language: 'en', minutes: ${realMin} };`);
  if (enTitle) s = s.replace(/<title>[^<]*<\/title>/, `<title>Chapter ${num} · ${enTitle.replace(/&/g, '&amp;')}</title>`);

  const outDir = path.join(ROOT, 'en', ch);
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, 'index.html');
  fs.writeFileSync(out, s);

  // 4) 残留中文检查（排除注释）
  let body = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
  // mark 标识符不是画面文字：`m('防溢出')`、`{ mark: '简洁' }` 里的中文是时间轴锚点名，
  // 必须与中文旁白 [[防溢出]] 逐字一致（英文旁白也保留同名锚点），既不能翻译也不算残留。
  // ch11 就踩在这里：不排除就会报「仍残留中文 1 条：简洁」。
  body = body.replace(/\bm\(\s*'(?:[^'\\]|\\.)*'\s*\)/g, 'm()')
             .replace(/\bmark:\s*'(?:[^'\\]|\\.)*'/g, 'mark: ID');
  // 注意：中文也会出现在双引号和模板字面量里（如 `物品${item.id}: w=${...}`），三类都要查
  const left = [...new Set(
    (body.match(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g) || [])
      .map(q => q.slice(1, -1))
      .filter(x => /[\u4e00-\u9fff]/.test(x))
  )];
  const missing = entries.filter(([zh]) => !map.__title || !s.includes(String(map[zh]))).length;

  if (left.length) {
    failed++;
    console.log(`${ch}  ✗ 替换 ${hit}/${entries.length} 条，仍残留中文 ${left.length} 条：`);
    left.slice(0, 6).forEach(x => console.log('      · ' + x));
  } else {
    console.log(`${ch}  ✓ 替换 ${hit} 条，无残留中文 → en/${ch}/index.html`);
  }
}

/**
 * 老章节（ch05/ch14 等）的画面里混着 `tw(el, {..}, 17.0, .7)` 这种硬编码秒数。
 * 英文旁白长度与中文不同，必须按 beat 等比缩放，再钳到 dur-0.8，否则：
 *   · 英文比中文短 → 后面的动画落在 beat 之外，元素「从未显示」
 *   · 英文比中文长 → 动画提前演完，后半段画面静止
 * mark 驱动的 tw（第三个参数是 m('...')）不动 —— 它们已经按英文音频对齐了。
 */
function scaleAbsoluteTimes(src, ch) {
  const zhT = loadTimings(path.join(ROOT, ch, 'audio/zh/timings.js'));
  const enT = loadTimings(path.join(ROOT, 'en', ch, 'audio/en/timings.js'));
  const durOf = (T, id) => (T && T[id] && T[id].dur) || 0;

  const re = /\[\s*'([a-z0-9_-]+)'\s*,\s*'[^']*'\s*,\s*\(/g;
  const idx = [];
  let m;
  while ((m = re.exec(src))) idx.push({ id: m[1], at: m.index });

  const TW_RE = /(\btw\(\s*[A-Za-z_$][\w$.]*\s*,\s*\{[^{}]*\}\s*,\s*)(\d+(?:\.\d+)?)(\s*,)/g;

  let scaled = 0;
  const pieces = idx.length ? [src.slice(0, idx[0].at)] : [src];

  for (let i = 0; i < idx.length; i++) {
    const from = idx[i].at;
    const to = i + 1 < idx.length ? idx[i + 1].at : src.length;
    let block = src.slice(from, to);
    const zhDur = durOf(zhT, idx[i].id), enDur = durOf(enT, idx[i].id);

    // 有些老章节自己声明了 `const factor = 1.462;`，时间写成 `8 * factor`。
    // 这种情况直接按「最晚的 N * factor 落在 0.9×dur」重算 factor 即可。
    const ownFactor = block.match(/const factor = (\d+(?:\.\d+)?);/);
    if (ownFactor && enDur) {
      const mults = [...block.matchAll(/\b(\d+(?:\.\d+)?)\s*\*\s*factor\b/g)].map(x => parseFloat(x[1]));
      // 只有「纯数字 × factor」才谈得上静态重算。一旦出现 `(...) * factor`（循环里
      // `(1.0 + i * 0.2) * factor` 那种表达式），裸数字那项的 max 是假的最大值 ——
      // ch24 的 `0.5 * factor` 就被当成最大乘数，factor 被算成 25.7，5 条要点全跑飞了。
      const hasExprFactor = /\)\s*\*\s*factor\b/.test(block);
      const maxN = (mults.length && !hasExprFactor) ? Math.max(...mults) : 0;
      if (maxN > 0) {
        const nf = +(0.9 * enDur / maxN).toFixed(3);
        block = block.replace(/const factor = \d+(?:\.\d+)?;/, `const factor = ${nf};`);
        scaled++;
        pieces.push(block);
        continue;
      }
      // 用法是 `(1.0 + i * 0.2) * factor` 这类（乘号前不是裸数字），静态算不出系数，
      // 就按「英文与中文时长之比例缩放原系数」，绝不能让下面的通用拉伸去改它的字面量——
      // ch24 就是这么把 6.327 拖成 25.776 的，13 个元素全排在 dur 之外。
      const zhEnRatio = (zhDur && enDur) ? enDur / zhDur : 1;
      if (zhEnRatio > 0.2 && zhEnRatio < 5) {
        const nf = +(parseFloat(ownFactor[1]) * zhEnRatio).toFixed(3);
        block = block.replace(/const factor = \d+(?:\.\d+)?;/, `const factor = ${nf};`);
        scaled++;
        pieces.push(block);
        continue;
      }
    }


    // 先摸清这一节里所有「纯数字」的时间点
    const nums = [...block.matchAll(TW_RE)].map(x => parseFloat(x[2])).filter(v => v > 0.4);
    const maxT = nums.length ? Math.max(...nums) : 0;

    let factor = (zhDur && enDur) ? enDur / zhDur : 1;

    // 如果按比例缩放后，最晚的动画仍然明显早于旁白结束（老章节常见），
    // 就把整节等比拉长，让最晚的动画落在 0.9 × dur —— 否则后半段画面静止，比值不合格。
    // 只有「纯绝对时间」的节才能用拉伸：如果这一节里还有 m('...') 驱动的动画，
    // 字面时间的最大值就不是最后一处动画（ch06 best_case：最大字面 8.0，但 mark 到 97 秒），
    // 拉伸会把整节乘成 11 倍，动画全跑到结尾去。
    const hasMarks = /\b[A-Za-z_]\w*\(\s*'[a-z0-9_-]+'\s*\)/.test(block);
    // 手写时间轴（`let t = 3.3; t += 1.1` 之类）不能整体拉伸：字面量被放大后排到了
    // 那些未被放大的 `t + 0.34` 之后，顺序就反了（ch36 sweep-line-demo 就是这个坑）。
    const hasVarTime = /\bt\s*\+=|\bt\s*\+\s*[0-9]/.test(block);
    if (!hasMarks && !hasVarTime && maxT > 0 && enDur && maxT * factor < 0.85 * enDur) {
      const target = 0.9 * enDur;
      factor = target / maxT;
    }

    // mark 偏移量也要钳位：m('reading') + 3.2 在更短的英文 beat 里会落到 dur 之外，
    // 那一行字就永远不会出现（dead-elements 会报出来）。
    // m('x') + K：不能简单钳到 dur-0.8 —— 那样收尾元素只在最后 0.8 秒闪一下，
    // 比值虽然漂亮（≈0.98）但人看不见。按「落在本 beat 的 88% 处」重算偏移量。
    if (enDur) {
      const marks = (enT && enT[idx[i].id] && enT[idx[i].id].marks) || {};
      block = block.replace(
        /\b([A-Za-z_]\w*)\('([a-z0-9_-]+)'\)\s*\+\s*(\d+(?:\.\d+)?)/g,
        (full, fn, name, num) => {
          const t = marks[name];
          if (t === undefined) return full;
          const want = 0.88 * enDur - t;                 // 想让收尾落在 88% 处需要的偏移
          const k = Math.max(0.2, Math.min(parseFloat(num), want));
          return `${fn}('${name}') + ${k.toFixed(2)}`;   // 保留原函数名（m / mk_ / rec 都支持）
        });
    }

    // 「最后一个 mark 之后还剩多少时间」算出来的时长，英文里可能变成负数或接近零
    // （ch06：m('benchmark') 落在 99%，dur - m - 1.5 = -0.5 → 那个 tween 永不完成、元素永不显示）。
    // 给它一个下限，保住那句画面文字。
    block = block.replace(
      /dur\s*-\s*m\('[a-z0-9_-]+'\)(?:\s*-\s*[\d.]+)?/g,
      expr => `Math.max(0.2, ${expr})`);

    if (Math.abs(factor - 1) > 0.01 || maxT > 0) {
      block = block.replace(TW_RE, (full, pre, num, tail) => {
        const v = parseFloat(num);
        if (!(v > 0.4)) return full;
        scaled++;
        const nv = +(v * factor).toFixed(2);
        // 不依赖 beat 是否声明了 dur 参数：直接写构建期已知的上限
        const cap = enDur ? Math.max(0.5, enDur - 0.8) : null;
        const val = cap ? `Math.min(${nv}, ${cap.toFixed(2)})` : `${nv}`;
        return `${pre}${val}${tail}`;
      });
    }
    pieces.push(block);
  }
  if (scaled) console.log(`      绝对秒数重排 ${scaled} 处（按 beat 比例 + 收尾拉伸）`);
  return pieces.join('');
}

function loadTimings(file) {
  if (!fs.existsSync(file)) return null;
  try {
    const src = fs.readFileSync(file, 'utf8');
    const eq = src.indexOf('{');
    let d = 0, end = -1;
    for (let i = eq; i < src.length; i++) {
      if (src[i] === '{') d++;
      else if (src[i] === '}') { d--; if (!d) { end = i; break; } }
    }
    return JSON.parse(src.slice(eq, end + 1));
  } catch { return null; }
}

function enTitleFallback(zh) { return zh.replace(/^第[^章]*章\s*/, ''); }

process.exit(failed ? 1 : 0);
