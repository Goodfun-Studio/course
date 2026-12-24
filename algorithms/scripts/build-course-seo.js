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
  `${ORIGIN}/algorithms/updates.html`,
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
    if (fs.existsSync(path.join(enDir, ch, 'transcript.html'))) urls.push(`${ORIGIN}/algorithms/en/${ch}/transcript.html`);
  }
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>
`;

fs.writeFileSync(path.join(SITE, 'robots.txt'), robots);
fs.writeFileSync(path.join(SITE, 'sitemap.xml'), sitemap);


/* ---------- 根站首页正文：AdSense 审核看的是「有没有实质内容」，而首页原本只有 149 个字 ---------- */
function buildLandingProse() {
  const indexFile = path.join(SITE, 'index.html');
  if (!fs.existsSync(indexFile)) return null;
  let html = fs.readFileSync(indexFile, 'utf8');
  if (!/<!--\s*landing:prose:start\s*-->/.test(html)) return null;

  const readTimings = f => {
    if (!fs.existsSync(f)) return null;
    const src = fs.readFileSync(f, 'utf8');
    const i = src.indexOf('{');
    let d = 0, e = -1;
    for (let k = i; k >= 0 && k < src.length; k++) {
      if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) { e = k; break; } }
    }
    if (e < 0) return null;
    try { return new Function('return (' + src.slice(i, e + 1) + ')')(); } catch { return null; }
  };
  const minutes = (dir, lang) => {
    let t = 0;
    for (const ch of fs.existsSync(dir) ? fs.readdirSync(dir).filter(d => /^ch\d+$/.test(d)) : []) {
      const tl = readTimings(path.join(dir, ch, 'audio', lang, 'timings.js'));
      if (tl) for (const v of Object.values(tl)) t += Number(v.dur) || 0;
    }
    return Math.round(t / 60);
  };
  const zhDir = ROOT, enDir2 = path.join(ROOT, 'en');
  const zhN = chapters.length;
  const enN = fs.existsSync(enDir2) ? fs.readdirSync(enDir2).filter(d => /^ch\d+$/.test(d) && fs.existsSync(path.join(enDir2, d, 'index.html'))).length : 0;
  const zhMin = minutes(zhDir, 'zh'), enMin = minutes(enDir2, 'en');
  const zhChars = (() => {
    let n = 0;
    for (const ch of chapters) {
      const f = path.join(ROOT, ch, 'transcript.html');
      if (fs.existsSync(f)) n += (fs.readFileSync(f, 'utf8').replace(/<[^>]+>/g, '').match(/[\u4e00-\u9fff]/g) || []).length;
    }
    return n;
  })();
  // 讲解片段数 = 配音片段数：直接数 timings 的键，和旁白/画面一一对应，
  // 不靠正则数源码里的 ['id', '标题', …]（那会因换行/引号风格漏几个，实测 597 vs 654）
  const beats = (() => {
    let n = 0;
    for (const ch of chapters) {
      const tl = readTimings(path.join(ROOT, ch, 'audio', 'zh', 'timings.js'));
      if (tl) n += Object.keys(tl).length;
    }
    return n;
  })();
  const today = new Date().toISOString().slice(0, 10);

  const block = `<!-- landing:prose:start -->
<section class="prose">
  <h2>这个站在做什么</h2>
  <p>谷放工作室把教材里的知识做成一节一页的静态课：打开网页就能看动画、听讲解、跟着做题，不用注册、不用安装、不用等加载。目前有两门课，一门讲算法，一门讲量化交易里的机器学习。</p>
  <p><strong>算法动画课</strong>基于 Jeff Erickson 的《Algorithms》教材，从最原始的递归——汉诺塔——讲起，一路走到回溯、动态规划、图算法、字符串、几何算法，最后到 NP 完全性、随机化算法、快速傅里叶变换和线性规划。中文版 ${zhN} 章、${beats} 个讲解片段、约 ${zhMin} 分钟配音；英文版已完成 ${enN} 章、约 ${enMin} 分钟，其余章节在陆续补齐。每一章都是同一套结构：先说清楚问题从哪来，再把算法的每一步画出来，最后给出复杂度和常见坑。</p>
  <p><strong>量化交易机器学习</strong>讲数据预处理里最容易被跳过、也最容易出错的两件事：残差化与归一化。含配音、字幕与随堂小测。</p>

  <h2>一节课长什么样</h2>
  <p>每章大约 6 到 15 分钟，由 10 到 14 个动画片段串成。播放时旁白与画面同步：讲到哪一步，对应的格子和箭头就动到哪里。底部工具栏能控制播放/暂停、上一步、重新开始、倍速和字幕；键盘上空格播放、左右方向键走步、<kbd>?</kbd> 看全部快捷键、<kbd>C</kbd> 开关字幕。</p>
  <p>不想听声音的时候，每章都有一份完整的<strong>文字稿</strong>：纯文字、带每节的标题与时间码，可以直接搜索、复制、打印。封面下方和工具栏里都有入口——这也是给搜索引擎和审核员看的正文，因为整节课的画面是浏览器里实时画出来的，不打开 JavaScript 就只能看到文字稿。</p>

  <h2>为什么值得看</h2>
  <p>算法课最容易卡住的地方，往往不是公式，而是「这一步为什么能这么走」。文字和静态插图很难表达指针怎么挪、树怎么旋转、增广路径怎么回溯；动画可以。所以这里的每一章都是先有讲稿、再有画面，画面必须严格跟着讲稿的时间轴走——我们为此写了六道自动门禁（时间轴比值、画面覆盖、元素是否真的显示过、文字对比度、动画参数是否写反、以及真的点一次播放看时钟走不走），任何一章不过门禁就不上线。</p>
  <p>内容以教材为准，数字逐个核对。发现过并改正的错误都记在对应章节的设计文档里，包括一处把「稳定婚配」误写成「匈牙利算法」的实质性错误。</p>

  <h2>适合谁</h2>
  <p>准备算法面试、在补计算机基础课、或者只是想把当年背过的结论重新想明白的人。课程假设你会写代码、知道数组和递归是什么，但不假设你记得任何定理。中文版和英文版内容一一对应，想练英文技术表达也可以直接看英文版。</p>

  <h2>关于制作与更新</h2>
  <p>课程内容由工作室自己制作：讲稿按教材章节重写，配音用语音合成，画面用 SVG 手写动画，全部是静态文件，托管在 GitHub Pages 上。更新日志见 <a href="algorithms/index.html">算法课目录页</a>；文字稿索引也能在每章页找到。站点不含用户系统，不收集个人内容；广告与隐私说明见 <a href="about.html">关于页</a>。</p>
  <p class="stamp">本页数据更新于 ${today} · 中英文共 ${zhN + enN} 章 · 文字稿 ${zhChars.toLocaleString('en-US')} 汉字</p>
</section>
<!-- landing:prose:end -->`;

  const pat = /(<!--\s*landing:prose:start\s*-->)([\s\S]*?)(<!--\s*landing:prose:end\s*-->)/;
  const out = html.replace(pat, block);
  if (out !== html) fs.writeFileSync(indexFile, out);
  return { zhN, enN, zhMin, enMin, zhChars, beats };
}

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

  // 英文版章节（静态目录里也要有入口，否则英文页只有 JS 目录能到）
  const enDirIdx = path.join(ROOT, 'en');
  const enLinks = fs.existsSync(enDirIdx)
    ? fs.readdirSync(enDirIdx).filter(d => /^ch\d+$/.test(d) && fs.existsSync(path.join(enDirIdx, d, 'index.html')))
        .sort((a, b) => +a.slice(2) - +b.slice(2))
        .map(d => {
          const h = fs.readFileSync(path.join(enDirIdx, d, 'index.html'), 'utf8');
          const t = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || d;
          return `          <li><a href="en/${d}/index.html">${t}</a> · <a href="en/${d}/transcript.html">transcript</a></li>\n`;
        })
    : [];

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
  <p class="note">这门课基于 Jeff Erickson 的《Algorithms》教材，中文 ${n} 章、英文 ${enLinks.length} 章，共 ${n * 2 + enLinks.length * 2} 个页面（动画版 + 文字稿）。每章 6–15 分钟，由 10–14 个动画片段串成，配音与画面同步。不想听声音时，每章都有一份完整文字稿，可搜索、可复制。</p>
${body}
${enLinks.length ? `  <section><h3>English edition</h3><ul>\n${enLinks.join('')}  </ul></section>\n` : ''}  <p class="note"><a href="https://goodfun.studio/about.html">关于本站与联系方式</a> · <a href="https://goodfun.studio/privacy.html">隐私政策（含广告说明）</a> · <a href="updates.html">更新日志</a> · <a href="https://course.goodfun.studio/">全部课程</a></p>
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

const land = buildLandingProse();
if (land) console.log(`首页正文   → 中文 ${land.zhN} 章 / 英文 ${land.enN} 章 / ${land.zhChars} 汉字文字稿`);
console.log(`robots.txt  → ${(robots.length / 1024).toFixed(1)} KB`);
console.log(`sitemap.xml → ${urls.length} 条 URL（${chapters.length} 章 × 2 + 3 个入口）`);