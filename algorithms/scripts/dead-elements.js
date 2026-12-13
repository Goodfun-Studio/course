#!/usr/bin/env node
/**
 * dead-elements.js —— 第六类缺陷：建了但从来没显示过的元素
 *
 * verify_ch / visual-audit / contrast-audit 全部只看「可见元素」，
 * 于是 `T(p, '标题', { ..., o: 0 })` 之后忘了 tw(..., {o:1}) 这类错误，
 * 三个门禁都不会报——元素就在那里，只是永远不显示。
 * 实测 ch17 14 个 beat 里 13 个、ch18 13 个里 12 个的**标题**是这么丢的。
 *
 * 判据：在每个 beat 的采样过程中记录「是否曾经可见（有效 opacity > 0.5）」；
 * 采样结束时仍在 DOM 里、但从未可见过、且有可见内容的元素 → DEAD。
 *
 * 用法：node algorithms/scripts/dead-elements.js [chNN …] [--json]
 */
const { chromium } = require('playwright');
const fs = require('fs');
// SHIP_ROOT 让脚本能指向仓库外的样本目录（ship-check.js 自测/回归用），默认仍是仓库内
const ROOT = process.env.SHIP_ROOT || '/Users/ivywu/course/algorithms';
const SAMPLES = 10;
const EVER_VISIBLE = 0.5;   // 曾超过这个值才算“露过面”
const DEAD_MAX = 0.05;      // 结束时仍低于这个值才可能是“死的”

const only = process.argv.slice(2).filter(a => /^(?:ch\d+|[a-z0-9-]+\/ch\d+)$/i.test(a));
const JSON_OUT = process.argv.includes('--json');

async function run(browser, ch) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const dead = [];
  try {
    await page.goto(`file://${ROOT}/${ch}/index.html?t=${Date.now()}`);
    await page.waitForTimeout(650);
    await page.click('#coverGo', { timeout: 1200 }).catch(() => {});
    await page.waitForTimeout(200);
    const beats = await page.evaluate(() => {
      // 读不到 timings 就报错，不要静默退回 12s —— ch02 的 timings 写的是
      // `const TIMINGS`（全库唯一），window.TIMINGS 不存在；早先这里静默按 12s
      // 量，把 12s 之后才出现的内容全判成「从未显示」（32 条里 24 条是假的）。
      const durOf = id => {
        const T = (typeof window !== 'undefined' && window.TIMINGS)
               || (typeof TIMINGS !== 'undefined' ? TIMINGS : null);
        const d = T && T[id] && T[id].dur;
        if (!d) throw new Error(`no timings for beat ${id}`);
        return d;
      };
      return (window.BEATS || []).map((b, i) => ({ id: b.id, i, dur: durOf(b.id) }));
    });

    for (const b of beats) {
      await page.evaluate(i => { P.playing = false; P.i = i; P.t = 0; runBeat(i); }, b.i);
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
      const got = await page.evaluate(({ dur, SAMPLES, EVER_VISIBLE, DEAD_MAX }) => {
        const op = el => { let o = 1, e = el; while (e) { const a = e.getAttribute && e.getAttribute('opacity'); if (a != null) o *= parseFloat(a); e = e.parentElement; } return o; };
        const SEL = 'text,rect,circle,line,path,polygon,polyline,ellipse';
        const seen = new WeakSet();
        // 均匀采样会漏掉短闪光：ch15 的 flashEdge() 只亮 1 秒，而 bfs-demo 82 秒按
        // 10 点采就是 8.2 秒一格，6 条闪光线全被跳过（它们确实亮到 opacity 1.00）。
        // 改成在**补间事件时刻**采样：不透明度只在这些时刻起变化，端点与中点覆盖了
        // 每条补间的峰值，既精确又不需要把采样数拉到几百。
        const times = new Set([0, dur]);
        for (const w of TW) {
          const t0 = typeof w.t0 === 'number' ? w.t0 : 0;
          const d = typeof w.dur === 'number' ? w.dur : 0;
          for (const t of [t0, t0 + d / 2, t0 + d]) {
            if (t >= 0 && t <= dur) times.add(Math.round(t * 1000) / 1000);
          }
        }
        // 兜一层均匀点，防止某些状态由 prog 回调在事件之间改动
        for (let s = 1; s <= SAMPLES; s++) times.add(Math.round(dur * (s / SAMPLES) * 1000) / 1000);
        const ordered = [...times].sort((a, b) => a - b).slice(0, 600);
        for (const t of ordered) {
          P.t = t; evalTo(t);
          document.querySelectorAll(SEL).forEach(el => { if (op(el) > EVER_VISIBLE) seen.add(el); });
        }
        // 若同一 beat 里存在「内容相同、位置相近」的可见元素，说明这份内容其实露过面，
        // 只是当前这个副本被取代了 —— 那是重复代码，不是「内容缺失」，不算 DEAD。
        const visibleTexts = [];
        document.querySelectorAll('text').forEach(el => {
          if (op(el) <= EVER_VISIBLE) return;
          const s = (el.textContent || '').trim(); if (!s) return;
          const bb = el.getBoundingClientRect();
          visibleTexts.push({ s, y: (bb.top + bb.bottom) / 2 });
        });
        // 最后一帧之后再判：仍不可见且从未可见过
        const out = [];
        document.querySelectorAll(SEL).forEach(el => {
          if (seen.has(el)) return;
          if (op(el) > DEAD_MAX) return;
          const tag = el.tagName.toLowerCase();
          const txt = tag === 'text' ? (el.textContent || '').trim() : '';
          if (tag === 'text' && !txt) return;
          const bb = el.getBoundingClientRect();
          if (bb.width < 2 || bb.height < 2) return;
          if (tag === 'text') {
            const cy = (bb.top + bb.bottom) / 2;
            if (visibleTexts.some(v => v.s === txt && Math.abs(v.y - cy) < 22)) return;   // 内容已被别处显示
          }
          // 被丢弃的旧面板子元素不算（retire 会把整块 display:none）
          let e = el, hidden = false;
          while (e) { if (e.style && e.style.display === 'none') { hidden = true; break; } e = e.parentElement; }
          if (hidden) return;
          out.push({ tag, txt: txt.slice(0, 20), w: Math.round(bb.width), h: Math.round(bb.height) });
        });
        return out;
      }, { dur: b.dur, SAMPLES, EVER_VISIBLE, DEAD_MAX });
      got.forEach(g => dead.push({ beat: b.id, ...g }));
    }
  } catch (e) {
    dead.push({ beat: '-', tag: 'ERROR', txt: String(e.message).slice(0, 70) });
  }
  await page.close();
  return dead;
}

(async () => {
  const chapters = only.length ? only : fs.readdirSync(ROOT).filter(d => /^ch\d+$/.test(d)).sort();
  const browser = await chromium.launch();
  const summary = {};
  for (const ch of chapters) {
    const dead = await run(browser, ch);
    summary[ch] = dead;
    if (!JSON_OUT) {
      const byBeat = {};
      dead.forEach(d => { byBeat[d.beat] = (byBeat[d.beat] || 0) + 1; });
      const beatsHit = Object.keys(byBeat).length;
      console.log(`${ch}  ${dead.length ? '⚠︎' : '✓'}  从未显示的元素 ${String(dead.length).padStart(3)}  涉及 beat ${beatsHit}`);
      dead.slice(0, 4).forEach(d => console.log(`      ${d.beat}  <${d.tag}>${d.txt ? '「' + d.txt + '」' : ` ${d.w}×${d.h}`}`));
    }
  }
  await browser.close();
  if (JSON_OUT) fs.writeFileSync(`${ROOT}/dead-findings.json`, JSON.stringify(summary, null, 1));
  else {
    const t = Object.values(summary).reduce((n, v) => n + v.length, 0);
    console.log(`\n合计 ${t} 个从未显示的元素；有问题章节 ${Object.entries(summary).filter(([, v]) => v.length).length} 个`);
  }
})();
