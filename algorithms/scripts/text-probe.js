#!/usr/bin/env node
/**
 * text-probe.js —— 调试用：打印某章某 beat 某时刻所有可见 text 的包围盒
 * 用法: node algorithms/scripts/text-probe.js ch16 dfs-demo 40
 */
const { chromium } = require('playwright');

const ROOT = '/Users/ivywu/course/algorithms';
const [ch, beatId, pctArg] = process.argv.slice(2);
const pct = Number(pctArg || 100);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.goto(`file://${ROOT}/${ch}/index.html?t=${Date.now()}`);
  await page.waitForTimeout(700);
  await page.click('#coverGo', { timeout: 1200 }).catch(() => {});
  await page.waitForTimeout(250);
  const out = await page.evaluate(({ beatId, pct }) => {
    const idx = (window.BEATS || []).findIndex(b => b.id === beatId);
    if (idx < 0) return { err: 'no beat ' + beatId };
    const dur = (window.TIMINGS && TIMINGS[beatId] && TIMINGS[beatId].dur) || 12;
    P.playing = false; P.i = idx; P.t = 0; runBeat(idx);
    return new Promise(res => setTimeout(() => {
      P.t = dur * pct / 100; evalTo(P.t);
      const vis = el => { let o = 1, e = el; while (e) { const a = e.getAttribute && e.getAttribute('opacity'); if (a != null) o *= parseFloat(a); e = e.parentElement; } return o; };
      const rows = [];
      document.querySelectorAll('text').forEach(el => {
        const op = vis(el);
        if (op <= 0.4) return;
        const s = (el.textContent || '').trim();
        if (!s) return;
        const b = el.getBoundingClientRect();
        rows.push({ txt: s.slice(0, 40), op: +op.toFixed(2), l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), bo: Math.round(b.bottom) });
      });
      res({ dur, rows });
    }, 260));
  }, { beatId, pct });
  await browser.close();
  if (out.err) { console.log(out.err); return; }
  console.log(`dur=${out.dur}  ${ch}/${beatId}@${pct}%`);
  out.rows.forEach(r => console.log(`  op=${r.op}  [${r.l},${r.t} → ${r.r},${r.bo}]  ${r.txt}`));
})();
