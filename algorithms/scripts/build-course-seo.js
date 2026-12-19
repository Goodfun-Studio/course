#!/usr/bin/env node
/**
 * build-course-seo.js —— 生成课程站根目录的 robots.txt 与 sitemap.xml。
 *
 * 为什么需要：course.goodfun.studio/robots.txt 与 /sitemap.xml 之前都是 404，
 * 52 个章节页 + 52 个文字稿页没有任何一条可被发现的入口（目录页的链接还是 JS 生成的）。
 *
 * 同时把仓库里「会被静态托管、但不该被索引」的开发文件挡掉：
 *   /scripts/ /tests/ /verify_ch.js /fix_*.js /package*.json /README.md
 * 注意只挡根目录那一层（/scripts/ 不会误伤 /algorithms/scripts/），后者单独挡。
 *
 * 用法: node algorithms/scripts/build-course-seo.js
 */
const fs = require('fs');
const path = require('path');

const SITE = '/Users/ivywu/course';
const ORIGIN = 'https://course.goodfun.studio';
const ROOT = path.join(SITE, 'algorithms');

const chapters = fs.readdirSync(ROOT)
  .filter(d => /^ch\d+$/.test(d) && fs.existsSync(path.join(ROOT, d, 'index.html')))
  .sort((a, b) => +a.slice(2) - +b.slice(2));

/* ---------- robots.txt ---------- */
const robots = `# course.goodfun.studio
User-agent: *
Allow: /
# 仓库里会被静态托管、但不属于课程内容的开发文件
Disallow: /scripts/
Disallow: /tests/
Disallow: /test-results/
Disallow: /package.json
Disallow: /package-lock.json
Disallow: /README.md
Disallow: /verify_ch.js
Disallow: /fix_
Disallow: /algorithms/scripts/
Disallow: /algorithms/audit/

# Google 广告检索器需要能抓取全站（上面那条 * 的 Disallow 不作用于它们）
User-agent: Mediapartners-Google
Allow: /

User-agent: AdsBot-Google
Allow: /

Sitemap: ${ORIGIN}/sitemap.xml
`;

/* ---------- sitemap.xml ---------- */
const urls = [
  `${ORIGIN}/`,
  `${ORIGIN}/algorithms/`,
  `${ORIGIN}/quant-ml/`,
];
for (const ch of chapters) {
  urls.push(`${ORIGIN}/algorithms/${ch}/`);
  urls.push(`${ORIGIN}/algorithms/${ch}/transcript.html`);
}
// 英文版（目前只有样板章节；目录页本身也收入）
const enDir = path.join(ROOT, 'en');
if (fs.existsSync(enDir)) {
  if (fs.existsSync(path.join(enDir, 'index.html'))) urls.push(`${ORIGIN}/algorithms/en/`);
  for (const ch of fs.readdirSync(enDir).filter(d => /^ch\d+$/.test(d)).sort()) {
    if (fs.existsSync(path.join(enDir, ch, 'index.html'))) urls.push(`${ORIGIN}/algorithms/en/${ch}/`);
  }
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>
`;

fs.writeFileSync(path.join(SITE, 'robots.txt'), robots);
fs.writeFileSync(path.join(SITE, 'sitemap.xml'), sitemap);

/* ---------- 目录页的静态兜底（<noscript>）：JS 生成链接，爬虫需要一份静态的 ---------- */
function buildStaticIndex() {
  const file = path.join(ROOT, 'index.html');
  let html = fs.readFileSync(file, 'utf8');

  // 解析 units:  ['组名', [ ... ]]  与  ['标题', n, { chapter: N, href: 'chNN/index.html' }],
  const groups = [];
  let cur = null;
  for (const line of html.split('\n')) {
    const g = line.match(/^\s*\['([^']+)',\s*\[\s*$/);
    if (g) { cur = { name: g[1], items: [] }; groups.push(cur); continue; }
    const it = line.match(/\['([^']+)',\s*\d+,\s*\{\s*chapter:\s*(\d+),\s*href:\s*'([^']+)'\s*\}\]/);
    if (it && cur) cur.items.push({ title: it[1], chapter: +it[2], href: it[3] });
  }

  const pad = n => String(n).padStart(2, '0');
  const n = groups.reduce((a, g) => a + g.items.length, 0);

  const body = groups.map(g => `      <section>
        <h3>${g.name}</h3>
        <ul>
${g.items.map(it => `          <li><a href="${it.href}">${it.title}</a> · <a href="ch${pad(it.chapter)}/transcript.html">文字稿</a></li>`).join('\n')}
        </ul>
      </section>`).join('\n');

  const block = `<!-- static-index:start （由 algorithms/scripts/build-course-seo.js 生成，勿手改） -->
<noscript id="static-index">
  <style>
    #static-index{position:fixed;inset:0;z-index:99999;overflow:auto;background:#1d2b27;
      padding:40px 24px 80px;color:#ece8dc;box-sizing:border-box;
      font:16px/1.9 "PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif}
    #static-index > *{max-width:980px;margin-left:auto;margin-right:auto}
    #static-index h2{font-size:22px;margin:0 0 6px}
    #static-index p.note{color:#8fa3b0;font-size:14px;margin:0 0 22px}
    #static-index section{margin:0 0 22px}
    #static-index h3{font-size:15px;color:#8fa3b0;letter-spacing:.06em;margin:0 0 8px;font-weight:600}
    #static-index ul{list-style:none;padding:0;margin:0}
    #static-index li{padding:5px 0;border-bottom:1px solid #24352f;font-size:15px}
    #static-index a{color:#4facfe;text-decoration:none}
  </style>
  <h2>算法动画课 · 全部 ${n} 章</h2>
  <p class="note">当前浏览器禁用了 JavaScript，正在显示静态目录。打开 JavaScript 可以看到动画版。</p>
${body}
</noscript>
<!-- static-index:end -->`;

  const START = '<!-- static-index:start';
  const END = '<!-- static-index:end -->';
  // 先无条件摘掉旧块（它可能被放在 #contents 里 —— 那是 display:none，等于没有）
  // 摘的时候要把块前后多余的空行一起吃掉：只摘块本身的话，每次运行都会留下 2 个空行，
  // 实测跑两遍就多 4 个（这个脚本曾经把目录页空白行撑到 40 多行）。
  if (html.includes(START) && html.includes(END)) {
    let a = html.indexOf(START);
    let b = html.indexOf(END) + END.length;
    while (a > 0 && html[a - 1] === '\n') a--;
    while (b < html.length && html[b] === '\n') b++;
    html = html.slice(0, a) + html.slice(b);
  }
  // 固定插在 </main> 之后：<noscript> 必须落在 #contents 外面，JS 关闭时才有布局
  if (!html.includes('</main>')) throw new Error('algorithms/index.html 里找不到 </main>，插入位置失效');
  html = html.replace('</main>', '</main>\n\n' + block + '\n\n');
  fs.writeFileSync(file, html);
  return n;
}
const nLinks = buildStaticIndex();
console.log(`static-index → ${nLinks} 条章节链接写进目录页的 <noscript>`);

console.log(`robots.txt  → ${(robots.length / 1024).toFixed(1)} KB`);
console.log(`sitemap.xml → ${urls.length} 条 URL（${chapters.length} 章 × 2 + 3 个入口）`);