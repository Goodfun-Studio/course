#!/usr/bin/env node
/**
 * sync_check.js —— 声画同步证据（ch45 用）
 *
 * 判据（PLAYBOOK 第七节第 5 条）：关键内容出现的时刻与 marks 的差 < 1s。
 * 做法：以 50ms 为步长采样「可见元素签名」（文字+opacity+fill+stroke+位置+scale），
 * 记录每次签名变化的时刻；对 timings.js 里每个 mark，量「mark 之后第一次画面变化」的延迟。
 *
 * 用法：node algorithms/ch45/sync_check.js [--json]
 */
const { chromium } = require('playwright');

const ROOT = '/Users/ivywu/course/algorithms';
const STEP = 0.05;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.goto(`file://${ROOT}/ch45/index.html?t=${Date.now()}`);
  await page.waitForTimeout(700);
  await page.click('#coverGo', { timeout: 1500 }).catch(() => {});
  await page.waitForTimeout(250);
  await page.evaluate(() => { P.playing = false; if (P.audio) P.audio.pause(); });

  const out = await page.evaluate(({ STEP }) => {
    const beats = (window.BEATS || []).map((b, i) => ({ id: b.id, i, dur: TIMINGS[b.id].dur, marks: TIMINGS[b.id].marks }));
    const sig = () => {
      const parts = [];
      document.querySelectorAll('text,rect,circle,line,path,polygon').forEach(el => {
        let op = 1, e = el;
        while (e) {
          if (e.style && e.style.display === 'none') { op = 0; break; }
          const a = e.getAttribute && e.getAttribute('opacity');
          if (a != null) op *= parseFloat(a);
          e = e.parentElement;
        }
        const tag = el.tagName.toLowerCase();
        if (tag === 'text' && !(el.textContent || '').trim()) return;
        if (op <= 0.15) return;
        const bb = el.getBoundingClientRect();
        parts.push((el.textContent || '') + Math.round(op * 4)
          + (el.getAttribute('fill') || '') + (el.getAttribute('stroke') || '')
          + '@' + Math.round(bb.left / 3) + ',' + Math.round(bb.top / 3));
      });
      return parts.join('|');
    };
    const res = [];
    for (const b of beats) {
      P.i = b.i; P.t = 0; runBeat(b.i);
      let prev = null;
      const changes = [];
      for (let t = 0; t <= b.dur + 1e-9; t += STEP) {
        P.t = t; evalTo(t);
        const s = sig();
        if (prev !== null && s !== prev) changes.push(+t.toFixed(2));
        prev = s;
      }
      const rows = Object.entries(b.marks).map(([name, mt]) => {
        const hit = changes.find(c => c >= mt - STEP);
        return { name, mark: mt, change: hit ?? null, delta: hit == null ? null : +(hit - mt).toFixed(2) };
      });
      const deltas = rows.filter(r => r.delta !== null).map(r => r.delta);
      const sorted = [...deltas].sort((a, b) => a - b);
      res.push({
        id: b.id, dur: b.dur, marks: rows.length,
        within1s: deltas.filter(d => d <= 1.0).length,
        median: sorted.length ? sorted[(sorted.length / 2) | 0] : null,
        max: sorted.length ? sorted[sorted.length - 1] : null,
        noChange: rows.filter(r => r.delta === null).map(r => r.name),
        rows
      });
    }
    return res;
  }, { STEP });

  const json = process.argv.includes('--json');
  if (json) { console.log(JSON.stringify(out, null, 1)); await browser.close(); return; }

  console.log('beat               | marks | ≤1s | 中位 | 最大 | 无即时变化');
  let totMarks = 0, totOk = 0;
  for (const b of out) {
    totMarks += b.marks; totOk += b.within1s;
    console.log(`  ${b.id.padEnd(17)}| ${String(b.marks).padStart(5)} | ${String(b.within1s).padStart(4)} |`
      + ` ${String(b.median).padStart(4)} | ${String(b.max).padStart(4)} | ${b.noChange.join(' ') || '—'}`);
  }
  console.log(`→ ${totOk}/${totMarks} 个标记在 1s 内出现可见变化`);
  await browser.close();
})();