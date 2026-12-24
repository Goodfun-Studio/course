#!/usr/bin/env node
/**
 * build-chapter-noscript.js —— 给每个章节页塞一段 <noscript> 正文。
 *
 * 为什么需要：章节页整节课活在 <script> 里（SVG 运行时生成 + mp3），关掉 JS 后
 * ch10 只剩 14 个汉字、ch52 只剩 14 个 —— AdSense 审核员/搜索爬虫看到的是一个空页，
 * 而 AdSense 明确把「以图片、视频或动画为主的网站」列为不予批准的原因之一。
 *
 * 做法：把本章的 beat 标题 + 每段旁白首句 + 通往完整文字稿/目录的链接，以纯 HTML 落进
 * <noscript>。JS 开着时 <noscript> 里的内容不会被渲染，动画一个像素都不变；
 * JS 关着时访客读到的是一页有实质内容的静态文章，而不是空白。
 *
 * 用法:
 *   node algorithms/scripts/build-chapter-noscript.js              # 中文 52 章 + 英文各章
 *   node algorithms/scripts/build-chapter-noscript.js ch10 en/ch45 # 指定
 */
const fs = require('fs');
const path = require('path');

const ROOT = '/Users/ivywu/course/algorithms';
const only = process.argv.slice(2);
const START = '<!-- chapter-noscript:start -->';
const END = '<!-- chapter-noscript:end -->';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const norm = s => String(s).replace(/\[\[[^\]]*\]\]/g, '').replace(/\s+/g, ' ').trim();
const firstSentence = s => {
  const t = norm(s);
  // 首句太短（「看实际运行。」）就再带一句，否则每节只剩 6 个字，静态页看起来仍然很薄
  const parts = t.split(/(?<=[.。！？!?])\s*/).filter(Boolean);
  let one = parts[0] || t;
  if (one.length < 40 && parts[1]) one += ' ' + parts[1];
  return one.length > 150 ? one.slice(0, 148).replace(/[,，;；:：]$/, '') + ' …' : one;
};

function readBeatTitles(src) {
  const out = [];
  const re = /\[\s*['"]([a-z0-9][a-z0-9-]*)['"]\s*,\s*(['"])((?:[^'"\\]|\\.)*)\2\s*,/g;
  let m;
  while ((m = re.exec(src))) out.push({ id: m[1], title: m[3].replace(/\\'/g, "'").replace(/\\"/g, '"') });
  return out;
}

function readTimings(file) {
  if (!fs.existsSync(file)) return null;
  const src = fs.readFileSync(file, 'utf8');
  const eq = src.indexOf('{');
  if (eq < 0) return null;
  let depth = 0, end = -1;
  for (let i = eq; i < src.length; i++) {
    const c = src[i];
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) { end = i; break; } }
  }
  if (end < 0) return null;
  try { return new Function('return (' + src.slice(eq, end + 1) + ')')(); } catch { return null; }
}

function readNarration(file) {
  if (!fs.existsSync(file)) return null;
  try {
    const d = JSON.parse(fs.readFileSync(file, 'utf8'));
    const out = {};
    for (const [k, v] of Object.entries(d)) {
      if (k.startsWith('__')) continue;   // __title / __minutes 是元数据，不是一层旁白
      out[k] = norm(Array.isArray(v) ? v.join(' ') : v);
    }
    return out;
  } catch { return null; }
}

/** 没有旁白 JSON 的老章（ch01–ch03）：从 index.html 里抽中文串当正文 */
function fromHtml(src, lang) {
  const seen = new Set();
  const out = [];
  const re = lang === 'zh'
    ? /'((?:[^'\\]|\\.)*[\u4e00-\u9fff](?:[^'\\]|\\.)*)'/g
    : /'((?:[^'\\]|\\.)*)'/g;
  let m;
  while ((m = re.exec(src))) {
    const s = norm(m[1].replace(/\\'/g, "'"));
    if (lang === 'zh' ? (s.match(/[\u4e00-\u9fff]/g) || []).length < 8 : s.length < 25) continue;
    if (/^[a-z0-9-]+$|^\.\.?\//.test(s) || seen.has(s)) continue;
    seen.add(s);
    out.push(s);
  }
  return out;
}

const T = {
  zh: {
    kicker: n => `第 ${n} 章`,
    minutes: m => `约 ${m} 分钟，有配音`,
    covers: '本章内容',
    full: '完整文字稿（纯文字，可搜索、可复制）',
    play: '看动画版（含配音与字幕）',
    catalog: '返回课程目录',
    note: '当前浏览器禁用了 JavaScript，所以显示这段静态文字。开启 JavaScript 后，这一章是一段带配音的动画课，同样的内容会一帧一帧画出来。',
  },
  en: {
    kicker: n => `Chapter ${n}`,
    minutes: m => `about ${m} minutes, with narration`,
    covers: 'In this chapter',
    full: 'Full transcript (plain text, searchable, copyable)',
    play: 'Watch the animated version (with narration and captions)',
    catalog: 'Back to all chapters',
    note: 'JavaScript is disabled in this browser, so this static text is shown instead. With JavaScript on, this chapter is an animated lesson with narration that draws the same ideas step by step.',
  },
};

function buildChapter(ch) {
  const isEn = ch.startsWith('en/');
  const dir = path.join(ROOT, ch);
  const idx = path.join(dir, 'index.html');
  if (!fs.existsSync(idx)) return { skip: 'no index.html' };

  let src = fs.readFileSync(idx, 'utf8');
  // 先摘掉上一次生成的块，保证可重复运行
  const a = src.indexOf(START), b = src.indexOf(END);
  if (a >= 0 && b > a) src = src.slice(0, a) + src.slice(b + END.length);

  const lang = isEn ? 'en' : 'zh';
  const L = T[lang];
  const rawTitle = (src.match(/<title>([^<]*)<\/title>/) || [])[1] || ch;
  const number = (src.match(/number:\s*(\d+)/) || [])[1] || String(+ch.replace(/\D/g, ''));
  const minutes = (src.match(/minutes:\s*([\d.]+)/) || [])[1];
  const found = readBeatTitles(src);
  const titleById = Object.fromEntries(found.map(x => [x.id, x.title]));
  const nar = readNarration(path.join(dir, isEn ? 'narration.en.json' : 'narration.zh.json'));
  const tl = readTimings(path.join(dir, 'audio', isEn ? 'en' : 'zh', 'timings.js'));

  // 每节标题 + 首句
  let items = [];
  if (nar) {
    items = Object.keys(nar).map((id, i) => ({
      title: titleById[id] || `${i + 1}`,
      lead: firstSentence(nar[id] || ''),
    })).filter(x => x.lead);
  } else {
    const lines = fromHtml(src, lang);
    items = found.map((bt, i) => ({ title: bt.title, lead: lines[i * 2] || lines[i] || '' })).filter(x => x.lead);
    if (!items.length) items = lines.slice(0, 12).map((l, i) => ({ title: `${i + 1}`, lead: l }));
  }
  if (!items.length) return { skip: 'no text extracted' };

  const durs = tl ? Object.values(tl).map(v => Number(v.dur) || 0) : [];
  const total = durs.reduce((s, x) => s + x, 0);
  const mins = minutes || (total ? String(Math.round(total / 60)) : '');

  // 章标题：<title> 里常带「第十章 」，正文 h1 用 CHAPTER.title 更好
  const cleanTitle = (src.match(/title:\s*(['"])((?:[^'"\\]|\\.)*)\1\s*,/) || [])[2] || rawTitle;
  const lead = lang === 'zh'
    ? `这一章分 ${items.length} 节动画来讲，${mins ? `约 ${mins} 分钟、带配音` : '带配音'}，下面是每节的内容。`
    : `This chapter walks through the idea in ${items.length} animated sections${mins ? `, about ${mins} minutes in all` : ''}. Here is what each section covers.`;

  const body = items.map((x, i) =>
    `      <li><strong>${i + 1}. ${esc(x.title)}</strong> — ${esc(x.lead)}</li>`
  ).join('\n');

  const block = `${START}
<noscript id="static-chapter">
  <style>
    #static-chapter{position:fixed;inset:0;z-index:99999;overflow:auto;background:#1d2b27;color:#ece8dc;
      box-sizing:border-box;padding:44px 22px 90px;
      font:${lang === 'zh' ? '17px/1.85 "PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif' : '17px/1.8 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'}}
    #static-chapter .w{max-width:780px;margin:0 auto}
    #static-chapter .k{color:#f9c74f;font-size:14px;font-weight:600;letter-spacing:.12em;margin:0 0 8px}
    #static-chapter h1{font-size:28px;line-height:1.35;margin:0 0 10px;font-weight:700}
    #static-chapter .lead{color:#c9d5cf;margin:0 0 8px}
    #static-chapter h2{font-size:15px;color:#8fa3b0;letter-spacing:.06em;margin:28px 0 10px;font-weight:600}
    #static-chapter ul{list-style:none;padding:0;margin:0}
    #static-chapter li{padding:9px 0;border-bottom:1px solid #2a3b35;color:#dfe6e2}
    #static-chapter li strong{color:#ece8dc}
    #static-chapter .nav{margin:30px 0 0;display:flex;flex-direction:column;gap:12px}
    #static-chapter .nav a{color:#4facfe;text-decoration:none;font-weight:600}
    #static-chapter .note{color:#8fa3b0;font-size:15px;margin:26px 0 0;padding-top:18px;border-top:1px solid #2e423c}
    html:has(#static-chapter),body:has(#static-chapter){overflow:auto}
  </style>
  <div class="w">
    <p class="k">${esc(L.kicker(number))}${mins ? ` · ${esc(L.minutes(mins))}` : ''}</p>
    <h1>${esc(cleanTitle)}</h1>
    <p class="lead">${esc(lead)}</p>
    <h2>${esc(L.covers)}</h2>
    <ul>
${body}
    </ul>
    <div class="nav">
      <a href="transcript.html">${esc(L.full)}</a>
      <a href="index.html">${esc(L.play)}</a>
      <a href="../index.html">${esc(L.catalog)}</a>
    </div>
    <p class="note">${esc(L.note)}</p>
  </div>
</noscript>
${END}`;

  // 注意：文件末尾通常是 `</body>\n</html>`，不能用 `</body>$` 锚定 —— 那样一次都匹配不上，
  // 脚本照样打印「✓ 章节数 + 字符数」，但页面里一个字都没进去（本轮实测踩过）。
  const at = src.lastIndexOf('</body>');
  if (at < 0) return { skip: 'no </body>' };
  src = src.slice(0, at) + block + '\n' + src.slice(at);
  fs.writeFileSync(idx, src);
  const chars = (lead + items.map(x => x.title + x.lead).join(' ')).length;
  return { ok: true, items: items.length, chars };
}

const chapters = only.length ? only : [
  ...fs.readdirSync(ROOT).filter(d => /^ch\d+$/.test(d) && fs.statSync(path.join(ROOT, d)).isDirectory())
    .sort((a, b) => +a.slice(2) - +b.slice(2)),
  ...(fs.existsSync(path.join(ROOT, 'en')) ? fs.readdirSync(path.join(ROOT, 'en'))
    .filter(d => /^ch\d+$/.test(d) && fs.statSync(path.join(ROOT, 'en', d)).isDirectory())
    .sort((a, b) => +a.slice(2) - +b.slice(2)).map(d => 'en/' + d) : []),
];

let ok = 0, chars = 0;
for (const ch of chapters) {
  const r = buildChapter(ch);
  if (r.skip) { console.log(`${ch.padEnd(10)} ✗ 跳过：${r.skip}`); continue; }
  ok++; chars += r.chars;
  console.log(`${ch.padEnd(10)} ✓ ${String(r.items).padStart(2)} 节  ${String(r.chars).padStart(5)} 字符`);
}
console.log(`\n共 ${ok} 章，正文合计 ${chars} 字符。`);