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
// SHIP_ROOT 让脚本能指向仓库外的样本目录（ship-check.js 自测/回归用），默认仍是仓库内
const ROOT = process.env.SHIP_ROOT || '/Users/ivywu/course/algorithms';
const THRESHOLD = 2.0;

// 支持 #rgb / #rgba / #rrggbb / #rrggbbaa —— 早先只认 6 位，
// 于是 mk(..., {fill:'#fff'}) 画的白色圆圈背景根本看不见，
// ch24 圈内深墨字母被误报成 1.34（假阳性，它其实是 12.6）。
const parseHex = h => {
  if (typeof h !== 'string') return null;
  let s = h.trim();
  if (!s.startsWith('#')) return null;
  s = s.slice(1);
  if (s.length === 3 || s.length === 4) s = s.split('').map(ch => ch + ch).join('');
  if (s.length === 8) s = s.slice(0, 6);          // 忽略 alpha 通道（对比度只看 RGB）
  if (s.length !== 6 || !/^[0-9a-f]{6}$/i.test(s)) return null;
  return [0, 2, 4].map(i => parseInt(s.substr(i, 2), 16) / 255);
};
const lum = hex => {
  const rgb = parseHex(hex); if (!rgb) return null;
  const c = rgb.map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const blend = (fg, bg, a) => {
  const A = parseHex(fg), B = parseHex(bg);
  if (!A || !B) return null;
  return '#' + A.map((v, i) => Math.round((v * a + B[i] * (1 - a)) * 255)
    .toString(16).padStart(2, '0')).join('');
};
const ratio = (a,b) => { const A=lum(a), B=lum(b); if(A===null||B===null) return null;
  return ((Math.max(A,B)+0.05)/(Math.min(A,B)+0.05)); };

(async () => {
  const browser = await chromium.launch();
  const rows = [];
  const ONLY = process.argv.slice(2).filter(a => /^(?:ch\d+|[a-z0-9-]+\/ch\d+)$/i.test(a));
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
        // 旧面板由引擎按「墙钟」退场（~0.4s 后设 display:none）。固定 260ms 在机器忙时不够，
        // 会把上一 beat 的内容算进本 beat —— ch30/ch31/ch34/ch26/ch39 在批量连跑时因此假失败，
        // 单独重跑又全绿。改成轮询等旧面板真的隐藏，既不慢也不抖。
        await page.waitForFunction(() => {
          const sc = document.getElementById('scene');
          if (!sc) return true;
          const kids = [...sc.children];
          return kids.slice(0, -1).every(k => !k.style || k.style.display === 'none');
        }, null, { timeout: 800 }).catch(() => {});
        await page.waitForTimeout(60);
        const got = await page.evaluate(() => {
          const parseHexIn = h => {
            if (typeof h !== 'string' || !h.trim().startsWith('#')) return null;
            let s = h.trim().slice(1);
            if (s.length === 3 || s.length === 4) s = s.split('').map(x => x + x).join('');
            if (s.length === 8) s = s.slice(0, 6);
            return /^[0-9a-f]{6}$/i.test(s) ? s : null;
          };
          // 读不到就报错，不要静默退回 12s：ch02 的 timings 是 `const TIMINGS`，
          // window.TIMINGS 不存在，静默按 12s 量会把 12s 之后的内容判错。
          const TT = window.TIMINGS || (typeof TIMINGS !== 'undefined' ? TIMINGS : null);
          const dur = TT && TT[BEATS[P.i].id] && TT[BEATS[P.i].id].dur;
          if (!dur) throw new Error('no timings for beat ' + BEATS[P.i].id);
          P.t = dur; evalTo(dur);
          const vis = el => { let o=1,e=el; while(e){const a=e.getAttribute&&e.getAttribute('opacity'); if(a!=null)o*=parseFloat(a); e=e.parentElement;} return o; };
          const out = [];
          document.querySelectorAll('text').forEach(el => {
            if (vis(el) <= 0.4) return;
            const s = (el.textContent||'').trim(); if (!s) return;
            const fill = el.getAttribute('fill'); if (!fill || !/^#[0-9a-f]{6}$/i.test(fill)) return;
            const bb = el.getBoundingClientRect(); if (bb.width < 2) return;
            // 真实背景 = 覆盖文字中心的**最上层**形状（DOM 顺序靠后 = 更上层），
            // 按它的有效 opacity 与板底色混合。早先取“所有候选里最好的那个”，
            // 会漏掉「字色等于块色」这种完全隐形（ch22/ch23 各 7 处，ratio 1.00）。
            const cx = (bb.left + bb.right) / 2, cy = (bb.top + bb.bottom) / 2;
            let bgFill = null, bgOp = 1;
            document.querySelectorAll('rect,circle,ellipse,polygon').forEach(r => {
              const b = r.getBoundingClientRect();
              const tag = r.tagName.toLowerCase();
              if (tag === 'circle' || tag === 'ellipse') {
                // 圆/椭圆要按真实几何判命中：用外接矩形会把角落也算进去，
                // ch21 的一串蓝色边标签明明落在深色板上（截图 600% 放大可证），
                // 却被上方圆的外接方框角括住，误报成 12 条「蓝字压蓝块」。
                const ccx = (b.left + b.right) / 2, ccy = (b.top + b.bottom) / 2;
                const rx = b.width / 2, ry = b.height / 2;
                const dx = (cx - ccx) / (rx || 1), dy = (cy - ccy) / (ry || 1);
                if (dx * dx + dy * dy > 1) return;
              } else if (cx < b.left || cx > b.right || cy < b.top || cy > b.bottom) return;
              const f = r.getAttribute('fill');
              if (!f || f === 'none') return;
              if (parseHexIn(f) === null) return;
              let o = 1, e = r;
              while (e) { const a = e.getAttribute && e.getAttribute('opacity'); if (a != null) o *= parseFloat(a); e = e.parentElement; }
              // 形状自己还可能有 fill-opacity（ch42 的高亮条就是 0.16），
              // 只读 opacity 会把它当成实色块，从而误判压在上面的文字对比度（ch42 假报 14 条）。
              const fo = r.getAttribute('fill-opacity');
              if (fo != null) o *= parseFloat(fo);
              bgFill = f; bgOp = o;                       // 后面的覆盖前面的
            });
            out.push({ s: s.slice(0,14), fill, bgFill, bgOp });
          });
          return out;
        });
        for (const g of got) {
          const board = '#1d2b27';
          const eff = g.bgFill ? (blend(g.bgFill, board, Math.max(0, Math.min(1, g.bgOp))) || g.bgFill) : board;
          const best = ratio(g.fill, eff);
          const bestBg = g.bgFill ? `${g.bgFill}@${(+g.bgOp).toFixed(2)}→${eff}` : board;
          if (best && best > 0 && best < THRESHOLD) {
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
