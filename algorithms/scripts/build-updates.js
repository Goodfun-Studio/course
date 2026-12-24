#!/usr/bin/env node
/**
 * build-updates.js —— 生成「更新日志」页 algorithms/updates.html。
 *
 * 为什么需要：AdSense 审核会判断站点是不是「还在建设中」。一个把每章上线日期
 * 按时间倒序列出来的页面，比任何自我描述都直接：它证明这门课是一年多里一章一章做出来的。
 * 日期全部来自 git 提交记录（首次提交 / 最近修改），不手写、不会漂。
 *
 * 用法: node algorithms/scripts/build-updates.js
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = '/Users/ivywu/course/algorithms';
const SITE = '/Users/ivywu/course';
const ORIGIN = 'https://course.goodfun.studio';

const git = (args) => {
  try { return execFileSync('git', args, { cwd: SITE, encoding: 'utf8' }).trim(); } catch { return ''; }
};

const titleOf = (file) => {
  if (!fs.existsSync(file)) return '';
  const s = fs.readFileSync(file, 'utf8');
  return (s.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
};

const chaptersOf = (dir, prefix) => (fs.existsSync(dir) ? fs.readdirSync(dir) : [])
  .filter(d => /^ch\d+$/.test(d) && fs.existsSync(path.join(dir, d, 'index.html')))
  .sort((a, b) => +a.slice(2) - +b.slice(2))
  .map(d => {
    const rel = path.posix.join(prefix, d);              // 页面里的相对链接
    const gitPath = 'algorithms/' + rel;                  // git 里的路径
    const dates = git(['log', '--format=%ad', '--date=short', '--', gitPath + '/index.html'])
      .split('\n').map(s => s.trim()).filter(Boolean);
    const all = git(['log', '--format=%ad', '--date=short', '--', gitPath]).split('\n').map(s => s.trim()).filter(Boolean);
    return {
      no: +d.slice(2),
      rel,
      title: titleOf(path.join(ROOT, prefix === '.' ? '' : 'en', d, 'index.html')).replace(/ · 文字稿$/, ''),
      first: dates.length ? dates[dates.length - 1] : (all.length ? all[all.length - 1] : ''),
      last: all.length ? all[0] : '',
    };
  });

const zh = chaptersOf(ROOT, '.');
const enDir = path.join(ROOT, 'en');
const en = chaptersOf(enDir, 'en');

// 中日两边合并成一条时间线
const rows = [
  ...zh.map(c => ({ date: c.first, lang: '中文', ...c })),
  ...en.map(c => ({ date: c.first, lang: 'English', ...c })),
].filter(r => r.date).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

const months = new Map();
for (const r of rows) {
  const m = r.date.slice(0, 7);
  if (!months.has(m)) months.set(m, []);
  months.get(m).push(r);
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const zhCount = zh.length, enCount = en.length;
const firstDate = rows.length ? rows[rows.length - 1].date : '';
const lastDate = rows.length ? rows[0].date : '';

const body = [...months.entries()].map(([m, list]) => `    <section>
      <h2>${m}</h2>
      <ul>
${list.map(r => `        <li><time>${r.date}</time>
          <a href="${r.rel}/index.html">${esc(r.title)}</a>
          <span class="tag">${r.lang}</span>
          <a class="tr" href="${r.rel}/transcript.html">文字稿${r.lang === 'English' ? ' / transcript' : ''}</a></li>`).join('\n')}
      </ul>
    </section>`).join('\n');

const html = `<!doctype html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>更新日志 · 算法动画课</title>
<meta name="description" content="算法动画课的更新日志：中文 ${zhCount} 章、英文 ${enCount} 章，从 ${firstDate} 到 ${lastDate}，逐章列出上线日期与对应文字稿。">
<link rel="canonical" href="${ORIGIN}/algorithms/updates.html">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5920484041747601" crossorigin="anonymous"></script>
<style>
:root{--page:#1d2b27;--chalk:#ece8dc;--dim:#8fa3b0;--link:#4facfe;--gold:#f9c74f}
*{box-sizing:border-box}
body{margin:0;background:var(--page);color:var(--chalk);font:17px/1.8 "PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif}
.wrap{max-width:800px;margin:0 auto;padding:48px 22px 96px}
.nav{display:flex;gap:12px;flex-wrap:wrap;font-size:14px;margin-bottom:30px}
.nav a{color:var(--link);text-decoration:none;border:1px solid #33474f;border-radius:999px;padding:6px 14px}
h1{font-size:28px;margin:0 0 10px}
.lede{color:#c9d5cf;margin:0 0 26px}
h2{font-size:15px;color:var(--gold);letter-spacing:.1em;margin:34px 0 10px;font-weight:600}
ul{list-style:none;padding:0;margin:0}
li{display:flex;gap:12px;align-items:baseline;flex-wrap:wrap;padding:9px 0;border-bottom:1px solid #2a3b35;font-size:16px}
time{color:var(--dim);font-variant-numeric:tabular-nums;font-size:14px;min-width:88px}
li a{color:var(--chalk);text-decoration:none}
li a:hover{color:var(--link)}
.tag{color:var(--dim);font-size:12px;border:1px solid #33474f;border-radius:4px;padding:0 6px}
li a.tr{margin-left:auto;color:var(--link);font-size:14px}
footer{margin-top:50px;padding-top:20px;border-top:1px solid #2e423c;font-size:14px;color:var(--dim)}
footer a{color:var(--link);text-decoration:none}
</style>
</head>
<body>
<div class="wrap">
  <div class="nav">
    <a href="index.html">课程目录</a>
    <a href="en/index.html">English edition</a>
    <a href="https://course.goodfun.studio/">全部课程</a>
  </div>
  <h1>更新日志</h1>
  <p class="lede">中文 ${zhCount} 章、英文 ${enCount} 章，从 ${firstDate} 到 ${lastDate}。每章下面都附了文字稿——不想听配音的时候读那份。日期取自仓库提交记录，不是手写的。</p>
${body}
  <footer>
    <a href="index.html">课程目录</a> · <a href="https://goodfun.studio/about.html">关于本站</a> · <a href="https://goodfun.studio/privacy.html">隐私政策</a>
  </footer>
</div>
</body>
</html>
`;

fs.writeFileSync(path.join(ROOT, 'updates.html'), html);
console.log(`updates.html → ${rows.length} 条（中 ${zhCount} / 英 ${enCount}），${firstDate} … ${lastDate}`);