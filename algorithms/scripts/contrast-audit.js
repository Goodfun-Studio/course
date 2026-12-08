#!/usr/bin/env node
/**
 * contrast-audit.js —— 文字对比度体检（"字看不见"这一类）
 *
 * 背景：verify_ch 与 visual-audit 都不看颜色对比度。实测 ch12 底部那行代码
 * `fill=#2c3e50` 写在 `#1d2b27` 的深色板子上，WCAG 对比度 1.34 —— 肉眼几乎不可见，
 * 24/44 章都有这个问题，最差的两章是 1.09（字色与板底色几乎相同）。
 *
 * 判据：对每个可见 <text>，取它自身 fill，与「板底色 + 任何覆盖它中心的 rect 填充」
 * 逐个算 WCAG 对比度，取**最好的那个**（因为背景可能是一张卡片）。
 * 最好值仍 < 2.0 记一条。WCAG AA 对大字号要 3.0，这里放宽到 2.0 只抓"真的看不见"。
 *
 * 用法：node algorithms/scripts/contrast-audit.js [chNN …] [--json]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const ROOT = '/Users/ivywu/course/algorithms';
const THRESHOLD = 2.0;

const lum = hex => {
  const m = /^#([0-9a-f]{6})$/i.exec(hex); if (!m) return null;
  const c = [0,2,4].map(i => parseInt(m[1].substr(i,2),16)/255)
    .map(v => v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4));
  return 0.2126*c[0] + 0.7152*c[1] + 0.0722*c[2];
};
const ratio = (a,b) => { const A=lum(a), B=lum(b); if(A===null||B===null) return null;
  return ((Math.max(A,B)+0.05)/(Math.min(A,B)+0.05)); };

(async () => {
  const browser = await chromium.launch();
  const rows = [];
  const ONLY = process.argv.slice(2).filter(a => /^ch\d+$/.test(a));
  const chapters = ONLY.length ? ONLY : fs.readdirSync(ROOT).filter(d=>/^ch\d+$/.test(d)).sort();
  for (const ch of chapters) {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
    try {
      await page.goto(`file://${ROOT}/${ch}/index.html?t=${Date.now()}`);
      await page.waitForTimeout(650);
      await page.click('#coverGo', {timeout:1200}).catch(()=>{});
      await page.waitForTimeout(200);
      const beats = await page.evaluate(() => (window.BEATS||[]).map((b,i)=>({id:b.id,i})));
      let worst = null; const all = [];
      for (const b of beats) {
        await page.evaluate(i => { P.playing=false; P.i=i; P.t=0; runBeat(i); }, b.i);
        await page.waitForTimeout(200);
        const got = await page.evaluate(() => {
          const dur = (window.TIMINGS && TIMINGS[BEATS[P.i].id] && TIMINGS[BEATS[P.i].id].dur) || 12;
          P.t = dur; evalTo(dur);
          const vis = el => { let o=1,e=el; while(e){const a=e.getAttribute&&e.getAttribute('opacity'); if(a!=null)o*=parseFloat(a); e=e.parentElement;} return o; };
          const out = [];
          document.querySelectorAll('text').forEach(el => {
            if (vis(el) <= 0.4) return;
            const s = (el.textContent||'').trim(); if (!s) return;
            const fill = el.getAttribute('fill'); if (!fill || !/^#[0-9a-f]{6}$/i.test(fill)) return;
            const bb = el.getBoundingClientRect(); if (bb.width < 2) return;
            // 候选背景：板底色 + 任何覆盖文字中心的 rect
            const bgs = ['#1d2b27', '#22322d'];
            document.querySelectorAll('rect,circle,ellipse,polygon').forEach(r => {
              const b = r.getBoundingClientRect();
              const cx = (bb.left+bb.right)/2, cy = (bb.top+bb.bottom)/2;
              if (cx>=b.left && cx<=b.right && cy>=b.top && cy<=b.bottom) {
                const f = r.getAttribute('fill');
                if (f && /^#[0-9a-f]{6}$/i.test(f)) bgs.push(f);
              }
            });
            out.push({ s: s.slice(0,14), fill, bgs });
          });
          return out;
        });
        for (const g of got) {
          let best = 0, bestBg = null;
          for (const bg of g.bgs) { const r = ratio(g.fill, bg); if (r && r > best) { best = r; bestBg = bg; } }
          if (best > 0 && best < THRESHOLD) {
            const rec = { ratio: +best.toFixed(2), text: g.s, fill: g.fill, bg: bestBg, beat: b.id };
            all.push(rec);
            if (!worst || best < worst.ratio) worst = rec;
          }
        }
      }
      rows.push({ ch, worst, count: all.length });
    } catch(e) {}
    await page.close();
  }
  await browser.close();
  const withIssues = rows.filter(r => r.count > 0).sort((a,b) => a.worst.ratio - b.worst.ratio);
  if (process.argv.includes('--json')) {
    const o = {};
    withIssues.forEach(r => o[r.ch] = { count: r.count, worst: r.worst });
    fs.writeFileSync('/Users/ivywu/course/algorithms/contrast-findings.json', JSON.stringify(o, null, 1));
    console.log(JSON.stringify(o, null, 1));
  } else {
    withIssues.forEach(r => console.log(`${r.ch}  ${String(r.count).padStart(3)} 条  最差 ${r.worst.ratio}  ${r.worst.fill} on ${r.worst.bg}  「${r.worst.text}」 @${r.worst.beat}`));
    console.log(`\n对比度 <${THRESHOLD} 的章节: ${withIssues.length}/${rows.length}`);
  }
})();
