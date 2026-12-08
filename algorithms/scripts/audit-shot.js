#!/usr/bin/env node
/**
 * audit-shot.js —— 给修完的 beat 出「修复后」截图（给 VISUAL_AUDIT.md 引用）
 *
 * 用法:
 *   node algorithms/scripts/audit-shot.js ch33:lcp-computation@100 ch37:nim-demo@100
 *
 * 每张图额外画一层校验标注（只在截图里，不写回 index.html）：
 *   · 画布 1600×900 的红色边界
 *   · 最右 / 最下可见元素的绿色包围盒 + 数值
 * 这样「最右元素仍在画板内」是图里能直接看出来的，不靠口述。
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = process.env.AUDIT_ROOT || '/Users/ivywu/course/algorithms';   // 可用 AUDIT_ROOT 指向一个「修复前」副本
const OUT_SUBDIR = 'audit';

// ch33:lcp-computation@100  ->  { ch, beat, pct }
const specs = process.argv.slice(2).map(a => {
  const mt = /^(ch\d+):([A-Za-z0-9_-]+)(?:@(\d+))?$/.exec(a);
  if (!mt) throw new Error(`bad spec: ${a}  (want chNN:beat@percent)`);
  return { ch: mt[1], beat: mt[2], pct: Number(mt[3] ?? 100) };
});

(async () => {
  const browser = await chromium.launch();
  const done = [];
  for (const sp of specs) {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
    await page.goto(`file://${ROOT}/${sp.ch}/index.html?t=${Date.now()}`);
    await page.waitForTimeout(700);
    await page.click('#coverGo', { timeout: 1500 }).catch(() => {});
    await page.waitForTimeout(250);

    const info = await page.evaluate(({ beat, pct }) => {
      const i = BEATS.findIndex(b => b.id === beat);
      if (i < 0) throw new Error('no such beat: ' + beat);
      P.playing = false; P.i = i; P.t = 0; runBeat(i);
      const dur = (window.TIMINGS && TIMINGS[beat] && TIMINGS[beat].dur) || 12;
      P.t = dur * (pct / 100); evalTo(P.t);
      const svg = document.querySelector('#stage');   // 只量画板本体，排除下方的播放控件
      const sb = svg.getBoundingClientRect();
      const vis = el => { let o = 1, e = el; while (e) { const a = e.getAttribute && e.getAttribute('opacity'); if (a != null) o *= parseFloat(a); e = e.parentElement; } return o; };
      const els = [];
      svg.querySelectorAll('text,rect,circle,line,path,polygon,polyline,ellipse').forEach(el => {
        if (vis(el) <= 0.05) return;   // 连同淡底一起量：人能看见的就算「画面内容」
        if (el.tagName.toLowerCase() === 'text' && !(el.textContent || '').trim()) return;
        const bb = el.getBoundingClientRect();
        if (bb.width < 2 || bb.height < 2) return;
        els.push({ tag: el.tagName.toLowerCase(), txt: el.tagName.toLowerCase() === 'text' ? el.textContent.trim().slice(0, 24) : '',
                   l: bb.left, t: bb.top, r: bb.right, b: bb.bottom });
      });
      const rightMost = els.reduce((a, e) => (!a || e.r > a.r ? e : a), null);
      const bottomMost = els.reduce((a, e) => (!a || e.b > a.b ? e : a), null);
      return { sb: { l: sb.left, t: sb.top, r: sb.right, b: sb.bottom, w: sb.width, h: sb.height }, rightMost, bottomMost, t: P.t, n: els.length };
    }, { beat: sp.beat, pct: sp.pct });

    // 截图前把「已暂停」遮罩和播放控件藏掉：它们不是课程画面的一部分
    await page.addStyleTag({ content: '.paused-mark{display:none !important}' });
    await page.evaluate(() => {
      const pm = document.querySelector('.paused-mark'); if (pm) pm.style.display = 'none';
      document.querySelectorAll('.paused-mark').forEach(e => e.style.display = 'none');
    });

    // 校验层：红=画布边界，绿=最右/最下元素包围盒
    await page.evaluate(({ sb, rightMost, bottomMost }) => {
      const NS = 'http://www.w3.org/2000/svg';
      const host = document.querySelector('#stage');
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('id', 'audit-overlay');
      // 进度条上的坐标是 viewport px，而 #stage 有 viewBox 0 0 1600 900，
      // 直接写进去会被缩放/平移 → 必须换算回用户单位再画。
      const k = sb.w / 1600;
      const ux = v => (v - sb.l) / k;
      const uy = v => (v - sb.t) / k;
      const box = (b, color, w) => {
        const r = document.createElementNS(NS, 'rect');
        r.setAttribute('x', ux(b.l)); r.setAttribute('y', uy(b.t));
        r.setAttribute('width', (b.r - b.l) / k); r.setAttribute('height', (b.b - b.t) / k);
        r.setAttribute('fill', 'none'); r.setAttribute('stroke', color);
        r.setAttribute('stroke-width', w / k); r.setAttribute('stroke-dasharray', '6 4');
        g.appendChild(r);
      };
      box(sb, '#ff0000', 3);
      if (rightMost) box(rightMost, '#00b300', 3);
      if (bottomMost) box(bottomMost, '#0066ff', 3);
      host.appendChild(g);
    }, info);

    const dir = path.join(ROOT, sp.ch, OUT_SUBDIR);
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${sp.beat}-${sp.pct}pct.png`);
    await page.screenshot({ path: file });
    await page.close();

    const gapR = Math.round(info.sb.r - info.rightMost.r);
    const gapB = Math.round(info.sb.b - info.bottomMost.b);
    done.push({ file, ...sp, t: info.t.toFixed(2), n: info.n,
      rightMost: info.rightMost, bottomMost: info.bottomMost,
      insideR: gapR >= 0, insideB: gapB >= 0, gapR, gapB });
    // 换算成画布用户单位（0..1600 / 0..900）再报，比 viewport px 好读
    const k = info.sb.w / 1600;
    const UX = v => Math.round((v - info.sb.l) / k);
    const UY = v => Math.round((v - info.sb.t) / k);
    const ur = UX(info.rightMost.r), ub = UY(info.bottomMost.b);
    console.log(`${sp.ch} ${sp.beat}@${sp.pct}%  t=${info.t.toFixed(2)}s  元素 ${info.n} 个`);
    console.log(`   最右: <${info.rightMost.tag}>「${info.rightMost.txt}」 x右=${ur} / 画布 1600  余量 ${1600 - ur} ${ur <= 1600 ? '✓在画板内' : '✗出界'}`);
    console.log(`   最下: <${info.bottomMost.tag}>「${info.bottomMost.txt}」 y下=${ub} / 画布 900  余量 ${900 - ub} ${ub <= 900 ? '✓在画板内' : '✗出界'}`);
    console.log(`   -> ${file}`);
  }
  await browser.close();
  const bad = done.filter(d => !d.insideR || !d.insideB);
  console.log(`\n共 ${done.length} 张；出界 ${bad.length} 张`);
  if (bad.length) process.exitCode = 1;
})();
