#!/usr/bin/env node
/**
 * visual-audit.js —— 视觉体检：抓 verify_ch.js 三项指标抓不到的一类缺陷
 *
 * verify_ch 只量「时间比值 / 内容覆盖 / 颜色变化」，它抓不到：
 *   · 元素画在 (0,0)（ch37 的石子就是这么消失的：<circle> 只认 cx/cy，代码传了 x/y）
 *   · 文字压文字（同一位置叠了两个数，ch20 的 tails 就是这样）
 *   · 元素跑出画布
 *   · 整个 beat 什么都没有
 *
 * 用法：
 *   node algorithms/scripts/visual-audit.js            # 全部章节
 *   node algorithms/scripts/visual-audit.js ch07 ch37  # 指定章节
 *   node algorithms/scripts/visual-audit.js --json     # 机器可读（给 worker 用）
 *
 * 判据（全部可在截图里复核）：
 *   OVERLAP   两个可见文本/图形包围盒相交，且相交面积 > 较小者的 40% 且 > 120px²
 *   OUTSIDE   可见元素包围盒中心落在画布外
 *   ORIGIN    元素既无位置属性也无（任何祖先的）transform，且渲染在画布左上角
 *   EMPTY     beat 结束时可见内容 < EMPTY_MIN 个
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// SHIP_ROOT 让脚本能指向仓库外的样本目录（ship-check.js 自测/回归用），默认仍是仓库内
const ROOT = process.env.SHIP_ROOT || '/Users/ivywu/course/algorithms';
const SAMPLES = 5;          // 每个 beat 采样点
const OVERLAP_RATIO = 0.4;
const OVERLAP_MIN_AREA = 120;
const EMPTY_MIN = 6;
const STRICT = process.argv.includes('--strict');   // 同行为窄条相交也判（定稿后转默认）

const args = process.argv.slice(2);
const JSON_OUT = args.includes('--json');
const only = args.filter(a => /^(?:ch\d+|[a-z0-9-]+\/ch\d+)$/i.test(a));   // 也接受 en/ch49 这类路径

async function auditChapter(browser, ch) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const issues = [];
  try {
    await page.goto(`file://${ROOT}/${ch}/index.html?t=${Date.now()}`);
    await page.waitForTimeout(700);
    await page.click('#coverGo', { timeout: 1200 }).catch(() => {});
    await page.waitForTimeout(250);

    const beats = await page.evaluate(() => {
      // 读不到 timings 就报错，不要静默退回 12s —— ch02 的 timings 写的是
      // `const TIMINGS`（全库唯一），window.TIMINGS 不存在；静默按 12s 量会把
      // 12s 之后才出现的内容判错。
      const durOf = id => {
        const T = (typeof window !== 'undefined' && window.TIMINGS)
               || (typeof TIMINGS !== 'undefined' ? TIMINGS : null);
        const d = T && T[id] && T[id].dur;
        if (!d) throw new Error(`no timings for beat ${id}`);
        return d;
      };
      return (window.BEATS || []).map((b, i) => ({ id: b.id, i, dur: durOf(b.id) }));
    });
    const res = [];
    for (const b of beats) {
      await page.evaluate(i => { P.playing = false; P.i = i; P.t = 0; runBeat(i); }, b.i);
      // panel() 用 retire() 在「墙钟」上淡出旧面板（150ms）。不等它退场就采样，
      // 会把上一个 beat 的文字算成本 beat 的重叠 —— 这是审计脚本自己的坑，不是课程缺陷。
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
      const got = await page.evaluate(({ SAMPLES, OVERLAP_RATIO, OVERLAP_MIN_AREA, EMPTY_MIN, b, STRICT }) => {
      const vis = el => { let o = 1, e = el; while (e) { const a = e.getAttribute && e.getAttribute('opacity'); if (a != null) o *= parseFloat(a); e = e.parentElement; } return o; };
      const hasTransform = el => { let e = el; while (e && e.getAttribute) { if (e.getAttribute('transform')) return true; e = e.parentElement; } return false; };

      const out = [];
      {
        const dur = b.dur;
        let lastCount = 0;
        for (let s = 1; s <= SAMPLES; s++) {
          const t = dur * (s / SAMPLES);
          P.t = t; evalTo(t);
          const svg = document.querySelector('svg');
          const sb = svg.getBoundingClientRect();

          const els = [];
          document.querySelectorAll('text,rect,circle,line,path,polygon,polyline,ellipse').forEach(el => {
            if (vis(el) <= 0.4) return;
            if (el.tagName.toLowerCase() === 'text' && !(el.textContent || '').trim()) return;
            const bb = el.getBoundingClientRect();
            if (bb.width < 2 || bb.height < 2) return;
            const tag = el.tagName.toLowerCase();
            const pos = el.getAttribute('cx') ?? el.getAttribute('x') ?? el.getAttribute('x1') ?? el.getAttribute('d');
            const origin = pos === null && !hasTransform(el) && bb.left < sb.left + 40 && bb.top < sb.top + 40;
            els.push({
              tag,
              txt: tag === 'text' ? (el.textContent || '').trim().slice(0, 18) : '',
              l: bb.left, t: bb.top, r: bb.right, bo: bb.bottom,
              origin,
              outside: bb.right < sb.left - 2 || bb.left > sb.right + 2 || bb.bottom < sb.top - 2 || bb.top > sb.bottom + 2,
            });
          });
          lastCount = els.length;

          const at = `${b.id}@${(s / SAMPLES * 100) | 0}%`;
          els.filter(e => e.outside && e.tag === 'text').slice(0, 3).forEach(e =>
            out.push({ kind: 'OUTSIDE', beat: at, detail: `<${e.tag}>${e.txt ? '「' + e.txt + '」' : ''} 中心在画布外` }));
          els.filter(e => e.origin).slice(0, 3).forEach(e =>
            out.push({ kind: 'ORIGIN', beat: at, detail: `<${e.tag}>${e.txt ? '「' + e.txt + '」' : ''} 无位置属性也无 transform` }));

          // 文字压文字（只查 text，图形的“重叠”往往是设计）
          const texts = els.filter(e => e.tag === 'text');
          for (let a = 0; a < texts.length; a++) {
            for (let c = a + 1; c < texts.length; c++) {
              const A = texts[a], B = texts[c];
              const w = Math.min(A.r, B.r) - Math.max(A.l, B.l);
              const h = Math.min(A.bo, B.bo) - Math.max(A.t, B.t);
              if (w <= 0 || h <= 0) continue;
              const inter = w * h;
              const smaller = Math.min((A.r - A.l) * (A.bo - A.t), (B.r - B.l) * (B.bo - B.t));
              // 同一行且横向相交 ≥3px 必是真糊在一起：正常排版里相邻文字是左右排开、不重叠的。
              // 面积阈值抓不到这种窄条相交（ch24 三个流量标签 2/4 0/3 0/2 只交 92px²，
              // 视觉上糊成「2/10/3/2」，工具当时报 0）。
              const sameLine = Math.abs((A.t + A.bo) / 2 - (B.t + B.bo) / 2) < 0.35 * Math.min(A.bo - A.t, B.bo - B.t);
              if (STRICT && sameLine && w >= 3) {
                out.push({ kind: 'OVERLAP', beat: at, detail: `「${A.txt}」×「${B.txt}」同一行横向交叠 ${Math.round(w)}px` });
                continue;
              }
              if (inter > OVERLAP_RATIO * smaller && inter > OVERLAP_MIN_AREA) {
                out.push({ kind: 'OVERLAP', beat: at, detail: `「${A.txt}」×「${B.txt}」相交 ${Math.round(inter)}px²` });
              }
            }
          }
        }
        if (lastCount < EMPTY_MIN) out.push({ kind: 'EMPTY', beat: b.id, detail: `结束时可见元素仅 ${lastCount} 个` });
      }
      return out;
      }, { SAMPLES, OVERLAP_RATIO, OVERLAP_MIN_AREA, EMPTY_MIN, b, STRICT });
      got.forEach(r => res.push(r));
    }

    res.slice(0, 60).forEach(r => issues.push(r));
  } catch (e) {
    issues.push({ kind: 'ERROR', beat: '-', detail: String(e.message).slice(0, 90) });
  }
  await page.close();
  return issues;
}

(async () => {
  const chapters = only.length ? only : fs.readdirSync(ROOT).filter(d => /^ch\d+$/.test(d)).sort();
  const browser = await chromium.launch();
  const summary = {};
  for (const ch of chapters) {
    const issues = await auditChapter(browser, ch);
    summary[ch] = issues;
    if (!JSON_OUT) {
      const by = k => issues.filter(i => i.kind === k).length;
      const line = `OVERLAP ${by('OVERLAP')} | OUTSIDE ${by('OUTSIDE')} | ORIGIN ${by('ORIGIN')} | EMPTY ${by('EMPTY')} | ERROR ${by('ERROR')}`;
      console.log(`${ch}  ${issues.length ? '⚠︎ ' : '✓ '} ${line}`);
      issues.slice(0, 6).forEach(i => console.log(`      [${i.kind}] ${i.beat}  ${i.detail}`));
    }
  }
  await browser.close();
  if (JSON_OUT) console.log(JSON.stringify(summary, null, 1));
  else {
    const total = Object.values(summary).reduce((n, v) => n + v.length, 0);
    console.log(`\n合计 ${total} 条；有问题章节 ${Object.entries(summary).filter(([, v]) => v.length).length} 个`);
  }
})();
