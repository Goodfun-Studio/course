#!/usr/bin/env node
/**
 * build-transcripts.js —— 为每章生成可被搜索引擎抓取的静态文字稿页。
 *
 * 为什么需要：章节播放页的整节课都活在 <script> 里（SVG 运行时生成 + mp3），
 * 关掉 JS 后 ch52 只剩 14 个汉字、ch01 只剩 9 个 —— AdSense / 搜索爬虫看到的是空页。
 * 文字稿把同样的内容以纯 HTML 落下来，既不改动播放器一个字节，又给站点留下真实可索引的内容。
 *
 * 用法:
 *   node algorithms/scripts/build-transcripts.js            # 全部章节
 *   node algorithms/scripts/build-transcripts.js ch52 ch51  # 指定章节
 */
const fs = require('fs');
const path = require('path');

const ROOT = '/Users/ivywu/course/algorithms';
const only = process.argv.slice(2);
// en/chNN → 英文版（读 audio/en + narration.en.json，标签与 lang 都换英文）
const isEn = ch => ch.startsWith('en/');
const L10N = {
  zh: { lang: 'zh-Hans', kicker: '文字稿', backAnim: '▶ 看动画版', catalog: '课程目录', all: '全部课程',
        toc: '目录', play: '▶ 播放本章（含配音）',
        meta1: (n, m) => `文字稿 · 共 ${n} 段 · 约 ${m} 分钟`,
        tip: '这是本章的完整旁白。动画版把同样的内容配了图和时间轴，想边看边听就点下面这个按钮。',
        prev: n => `← 第 ${n} 章`, next: n => `第 ${n} 章 →`,
        font: '"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif' },
  en: { lang: 'en', kicker: 'Transcript', backAnim: '▶ Watch the animated version', catalog: 'All chapters', all: 'All courses',
        toc: 'Contents', play: '▶ Play this chapter (with narration)',
        meta1: (n, m) => `Transcript · ${n} sections · about ${m} minutes`,
        tip: 'This is the full narration for the chapter. The animated version pairs the same words with pictures and a timeline — use the button below to watch and listen.',
        prev: n => `← Chapter ${n}`, next: n => `Chapter ${n} →`,
        font: 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif' },
};

/* ---------- 读取：beat 标题 ---------- */
function readBeatTitles(src) {   // 传的是 index.html 的源码文本，不是路径
  const out = [];
  const re = /\[\s*['"]([a-z0-9][a-z0-9-]*)['"]\s*,\s*(['"])((?:[^'"\\]|\\.)*)\2\s*,/g;
  let m;
  while ((m = re.exec(src))) out.push({ id: m[1], title: m[3].replace(/\\'/g, "'").replace(/\\"/g, '"') });
  return out;
}

/* ---------- 读取：timings（只为算每段起始时间码） ---------- */
function readTimings(file) {
  if (!fs.existsSync(file)) return null;
  const src = fs.readFileSync(file, 'utf8');
  // 全库有三种写法：window.TIMINGS = {...} / const TIMINGS = {...} / const marks = {...}
  // 文件末尾可能还有别的 JS（如 ch36 的 window.TIMINGS = marks;），所以按大括号配对截取，不用结尾锚定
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

/* ---------- 读取：旁白正文 ---------- */
const norm = s => String(s).replace(/\[\[[^\]]*\]\]/g, '').replace(/\s+/g, ' ').trim();

function fromNarration(file) {
  if (!fs.existsSync(file)) return null;
  try {
    const d = JSON.parse(fs.readFileSync(file, 'utf8'));
    const out = {};
    for (const [k, v] of Object.entries(d)) {
      if (k.startsWith('__')) continue;   // __title / __minutes 是元数据，不是一段旁白
      const t = Array.isArray(v) ? v.filter(x => typeof x === 'string').join(' ') : String(v);
      out[k] = norm(t);
    }
    return out;
  } catch { return null; }
}

/** 兜底：老章节没有 narration.zh.json，正文就写在 index.html 的 T()/txt() 里，把中文字符串抽出来 */
function fromHtml(src) {
  const hits = [];
  const seen = new Set();
  const re = /'((?:[^'\\]|\\.)*[\u4e00-\u9fff](?:[^'\\]|\\.)*)'/g;
  let m;
  while ((m = re.exec(src))) {
    const s = norm(m[1].replace(/\\'/g, "'"));
    const cn = (s.match(/[\u4e00-\u9fff]/g) || []).length;
    if (cn < 8 || seen.has(s)) continue;
    seen.add(s);
    hits.push(s);
  }
  return hits;
}

/* ---------- 排版：把一段长文本切成自然段 ---------- */
function toParagraphs(text, per = 2) {
  const parts = text.split(/(?<=[。！？；])/).filter(s => s.trim());
  const paras = [];
  for (let i = 0; i < parts.length; i += per) paras.push(parts.slice(i, i + per).join(''));
  return paras.length ? paras : [text];
}

const countUnits = (text, en) => en
  ? (String(text).match(/[A-Za-z0-9’'-]+/g) || []).length
  : (String(text).match(/[\u4e00-\u9fff]/g) || []).length;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const mmss = s => { const t = Math.round(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

/* ---------- 生成一页 ---------- */
function build(ch) {
  const dir = path.join(ROOT, ch);
  const en = isEn(ch);
  const L = en ? L10N.en : L10N.zh;
  const pad2 = n => String(n).padStart(2, '0');
  const idx = path.join(dir, 'index.html');
  if (!fs.existsSync(idx)) return { skip: 'no index.html' };

  const src = fs.readFileSync(idx, 'utf8');
  const h1 = (src.match(/<title>([^<]*)<\/title>/) || [])[1] || ch;
  const chapterNo = (src.match(/number:\s*(\d+)/) || [])[1] || String(+ch.slice(2));
  const found = readBeatTitles(src);
  const titleById = Object.fromEntries(found.map(b => [b.id, b.title]));

  const tl = readTimings(path.join(dir, 'audio', en ? 'en' : 'zh', 'timings.js'));
  const nar = fromNarration(path.join(dir, en ? 'narration.en.json' : 'narration.zh.json'));

  // 旁白 JSON 的 key 顺序就是实际录音顺序，作为 beat 列表的权威来源
  const beats = nar ? Object.keys(nar).map((id, i) => ({ id, title: titleById[id] || (en ? 'Part ' + (i + 1) : '第 ' + (i + 1) + ' 段') }))
                    : found;
  if (!beats.length) return { skip: 'no beats parsed' };

  let totalDur = 0, blocks = [], cnTotal = 0;

  if (nar) {
    let cursor = 0;
    for (const b of beats) {
      const text = nar[b.id] || '';
      const dur = tl && tl[b.id] ? tl[b.id].dur : 0;
      blocks.push({ ...b, text, at: cursor, dur });
      cursor += dur; totalDur += dur;
      cnTotal += countUnits(text, en);
    }
  } else {
    // 兜底：把 index.html 里的中文串按顺序平均分配给各 beat（没有可靠分段，就按顺序铺）
    const lines = fromHtml(src);
    const chunks = [];
    const per = Math.max(1, Math.ceil(lines.length / beats.length));
    for (let i = 0; i < beats.length; i++) chunks.push(lines.slice(i * per, (i + 1) * per).join(''));
    let cursor = 0;
    beats.forEach((b, i) => {
      const dur = tl && tl[b.id] ? tl[b.id].dur : 0;
      blocks.push({ ...b, text: chunks[i] || '', at: cursor, dur });
      cursor += dur; totalDur += dur;
      cnTotal += countUnits(chunks[i], en);
    });
  }

  const prev = +chapterNo - 1, next = +chapterNo + 1;
  const pad = pad2;
  const sib = n => en ? path.join(ROOT, 'en', 'ch' + pad(n), 'index.html') : path.join(ROOT, 'ch' + pad(n), 'index.html');
  const sibUrl = n => (en ? '' : '') + '../ch' + pad(n) + '/transcript.html';
  const hasPrev = fs.existsSync(sib(prev));
  const hasNext = fs.existsSync(sib(next));
  const cnTotal2 = cnTotal;

  const toc = blocks.map((b, i) =>
    `      <li><a href="#b${i + 1}"><span class="no">${i + 1}</span>${esc(b.title)}<span class="tc">${mmss(b.at)}</span></a></li>`
  ).join('\n');

  const body = blocks.map((b, i) => {
    const paras = b.text ? toParagraphs(b.text) : ['（本节为画面演示，旁白文本见上方播放页。）'];
    return `    <section id="b${i + 1}">
      <h2><span class="no">${i + 1}</span>${esc(b.title)}<span class="tc">${mmss(b.at)}</span></h2>
${paras.map(p => `      <p>${esc(p)}</p>`).join('\n')}
    </section>`;
  }).join('\n');

  const html = `<!doctype html>
<html lang="${L.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(h1)} · ${L.kicker}</title>
<meta name="description" content="${esc(h1)} — ${L.meta1(beats.length, Math.round(totalDur / 60))}.">
<link rel="canonical" href="https://course.goodfun.studio/algorithms/${ch}/transcript.html">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5920484041747601" crossorigin="anonymous"></script>
<style>
:root{--page:#1d2b27;--board:#22322d;--chalk:#ece8dc;--dim:#8fa3b0;--link:#4facfe;--gold:#f9c74f}
*{box-sizing:border-box}
body{margin:0;background:var(--page);color:var(--chalk);
  font:17px/1.85 ${L.font};
  -webkit-font-smoothing:antialiased}
.wrap{max-width:760px;margin:0 auto;padding:48px 22px 96px}
.nav{display:flex;gap:14px;flex-wrap:wrap;font-size:14px;margin-bottom:34px}
.nav a{color:var(--link);text-decoration:none;border:1px solid #33474f;border-radius:999px;padding:6px 14px}
.nav a:hover{border-color:var(--link)}
h1{font-size:30px;line-height:1.35;margin:0 0 10px;font-weight:700;letter-spacing:.01em}
.meta{color:var(--dim);font-size:14px;margin:0 0 6px}
.play{display:inline-block;margin:18px 0 30px;background:var(--chalk);color:#1d2b27;
  text-decoration:none;border-radius:999px;padding:11px 22px;font-weight:700;font-size:15px}
hr{border:0;border-top:1px solid #2e423c;margin:34px 0}
h2.toc{font-size:15px;color:var(--dim);font-weight:600;letter-spacing:.08em;margin:0 0 14px}
ol.toc{list-style:none;padding:0;margin:0 0 8px;border-left:2px solid #2e423c}
ol.toc li a{display:flex;gap:12px;align-items:baseline;color:var(--chalk);text-decoration:none;
  padding:7px 0 7px 16px;font-size:16px;border-bottom:1px solid #24352f}
ol.toc li a:hover{color:var(--link)}
ol.toc .no{color:var(--dim);font-size:13px;min-width:18px}
ol.toc .tc{margin-left:auto;color:var(--dim);font-size:13px;font-variant-numeric:tabular-nums}
section{margin:38px 0 0}
section h2{font-size:19px;margin:0 0 12px;display:flex;gap:12px;align-items:baseline;font-weight:700}
section h2 .no{color:var(--gold);font-size:14px;min-width:18px}
section h2 .tc{margin-left:auto;color:var(--dim);font-size:13px;font-weight:400;font-variant-numeric:tabular-nums}
section p{margin:0 0 14px;color:#dfe6e2}
footer{margin-top:56px;padding-top:24px;border-top:1px solid #2e423c;display:flex;gap:16px;flex-wrap:wrap;font-size:14px}
footer a{color:var(--link);text-decoration:none}
@media(max-width:520px){.wrap{padding:28px 16px 72px}h1{font-size:23px}}
</style>
</head>
<body>
<div class="wrap">
  <div class="nav">
    <a href="./index.html">${L.backAnim}</a>
    <a href="../index.html">${L.catalog}</a>
    <a href="../../index.html">${L.all}</a>
  </div>

  <h1>${esc(h1)}</h1>
  <p class="meta">${L.meta1(beats.length, Math.round(totalDur / 60))}${en ? ` · ${cnTotal} words` : ` · ${cnTotal} 字`}</p>
  <p class="meta">${L.tip}</p>
  <a class="play" href="./index.html">${L.play}</a>

  <h2 class="toc">${L.toc}</h2>
  <ol class="toc">
${toc}
  </ol>

  <hr>

${body}

  <footer>
${hasPrev ? `    <a href="${sibUrl(prev)}">${L.prev(prev)}</a>` : ''}
    <a href="../index.html">${L.catalog}</a>
    <a href="../updates.html">${en ? 'Changelog' : '更新日志'}</a>
${hasNext ? `    <a href="${sibUrl(next)}">${L.next(next)}</a>` : ''}
  </footer>
</div>
</body>
</html>
`;

  fs.writeFileSync(path.join(dir, 'transcript.html'), html);
  return { ok: true, beats: beats.length, cn: cnTotal, dur: totalDur, source: nar ? 'narration' : 'html' };
}

/* ---------- 主流程 ---------- */
const chapters = only.length ? only : [
  ...fs.readdirSync(ROOT).filter(d => /^ch\d+$/.test(d) && fs.statSync(path.join(ROOT, d)).isDirectory())
    .sort((a, b) => +a.slice(2) - +b.slice(2)),
  ...(fs.existsSync(path.join(ROOT, 'en')) ? fs.readdirSync(path.join(ROOT, 'en'))
    .filter(d => /^ch\d+$/.test(d) && fs.existsSync(path.join(ROOT, 'en', d, 'index.html')))
    .sort((a, b) => +a.slice(2) - +b.slice(2)).map(d => 'en/' + d) : []),
];

let ok = 0, sumCn = 0;
for (const ch of chapters) {
  const r = build(ch);
  if (r.skip) { console.log(`${ch}  ✗ 跳过：${r.skip}`); continue; }
  ok++; sumCn += r.cn;
  console.log(`${ch}  ✓ ${String(r.beats).padStart(2)} 段  ${String(r.cn).padStart(5)} 字  ${(r.dur / 60).toFixed(1).padStart(4)} 分钟  (源: ${r.source})`);
}
console.log(`\n共 ${ok} 章，${sumCn} 汉字。`);
