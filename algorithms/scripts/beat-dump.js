#!/usr/bin/env node
/**
 * beat-dump.js —— 把某一章的某一 beat 在指定时间点的「画面」读成文字。
 *
 * 为什么要有它：门禁脚本只看几何（重叠/对比度/死元素），不看内容。
 * 想知道屏幕上到了 t 秒到底写着什么数字，只能把可见的 <text> 读出来。
 * 演示类 beat 的正确性（ch05 的 D=7、ch07 的假最小生成树、ch11 少一次比较）
 * 全靠它逐项对账。
 *
 * 用法：
 *   node algorithms/scripts/beat-dump.js ch07 kruskal-demo 9.5
 *   node algorithms/scripts/beat-dump.js ch05 demo_end 3,6,10,15
 *   node algorithms/scripts/beat-dump.js ch07 kruskal-demo 9.5 --edges    # 附带边线颜色
 *
 * 输出：每个可见文本一行 `y  x  text`，按 y 再 x 排序，方便对版面。
 */
'use strict';
const { chromium } = require('playwright');
const path = require('path');

const ROOT = process.env.SHIP_ROOT || path.join(__dirname, '..');
const [ch, beatId, timesArg] = process.argv.slice(2);
const WITH_EDGES = process.argv.includes('--edges');
if (!ch || !beatId) {
  console.error('usage: node algorithms/scripts/beat-dump.js ch07 kruskal-demo 9.5[,2] [--edges]');
  process.exit(2);
}
const times = (timesArg || '0').split(',').map(Number);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`file://${path.resolve(ROOT, ch, 'index.html')}?t=` + Date.now());
  await page.waitForTimeout(900);
  await page.click('#coverGo', { timeout: 1500 }).catch(() => {});
  await page.waitForTimeout(200);

  const idx = await page.evaluate(id => {
    P.playing = false;
    try { if (P.audio) P.audio.pause(); } catch (e) {}
    return (window.BEATS || []).findIndex(b => b.id === id);
  }, beatId);
  if (idx < 0) {
    console.error(`${ch}: 找不到 beat ${beatId}`);
    process.exit(2);
  }

  // 先把 beat 装好，再按时间递增采样。evalTo 是单调的（只往前走），
  // 每采一个点重跑一次 runBeat 会在舞台上留下上一个 panel（叠字），读数就不准了。
  const sorted = [...times].sort((a, b) => a - b);
  if (sorted.join() !== times.join()) console.log('（时间参数未递增，已按递增顺序采样）');
  await page.evaluate(idx => {
    P.playing = false;
    P.i = idx; P.t = 0;
    runBeat(idx);
  }, idx);

  for (const t of sorted) {
    const out = await page.evaluate(({ idx, t, withEdges }) => {
      P.playing = false;
      P.t = t;
      evalTo(t);
      const vis = el => {
        let op = 1, e = el;
        while (e) {
          if (e.style && e.style.display === 'none') return 0;
          const o = e.getAttribute && e.getAttribute('opacity');
          if (o != null) op *= parseFloat(o);
          e = e.parentElement;
        }
        return op;
      };
      const rows = [];
      document.querySelectorAll('#stage text').forEach(el => {
        const txt = (el.textContent || '').trim();
        if (!txt) return;
        if (vis(el) < 0.5) return;
        const b = el.getBBox();
        const m = el.getCTM();
        rows.push({
          y: Math.round((m ? m.f : b.y) + 0),
          x: Math.round((m ? m.e : b.x) + 0),
          txt
        });
      });
      rows.sort((a, b) => a.y - b.y || a.x - b.x);
      const edges = [];
      if (withEdges) {
        document.querySelectorAll('#stage line').forEach(el => {
          if (vis(el) < 0.5) return;
          edges.push({ stroke: el.getAttribute('stroke'), w: el.getAttribute('stroke-width') });
        });
      }
      return { rows, edges };
    }, { idx, t, withEdges: WITH_EDGES });

    console.log(`\n── ${ch} ${beatId} @ ${t}s ──`);
    out.rows.forEach(r => console.log(`y${String(r.y).padStart(4)}  x${String(r.x).padStart(5)}  ${r.txt}`));
    if (WITH_EDGES) {
      const by = {};
      out.edges.forEach(e => { const k = `${e.stroke}/${e.w}`; by[k] = (by[k] || 0) + 1; });
      console.log('edge colours: ' + Object.entries(by).map(([k, n]) => `${k}×${n}`).join('  '));
    }
  }
  if (errors.length) console.log('\nJS errors: ' + errors.join(' | '));
  await browser.close();
})();
