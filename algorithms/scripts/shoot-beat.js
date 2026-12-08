#!/usr/bin/env node
/**
 * shoot-beat.js —— 给某个 beat 的某个时刻截一张舞台（stage）图，用于审计留证
 * 用法: node algorithms/scripts/shoot-beat.js ch16 dfs-demo 60 out.png
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = '/Users/ivywu/course/algorithms';
const [ch, beatId, pctArg, out] = process.argv.slice(2);
const pct = Number(pctArg || 100);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.goto(`file://${ROOT}/${ch}/index.html?t=${Date.now()}`);
  await page.waitForTimeout(700);
  await page.click('#coverGo', { timeout: 1200 }).catch(() => {});
  await page.waitForTimeout(250);
  const ok = await page.evaluate(({ beatId, pct }) => {
    const idx = (window.BEATS || []).findIndex(b => b.id === beatId);
    if (idx < 0) return false;
    const dur = (window.TIMINGS && TIMINGS[beatId] && TIMINGS[beatId].dur) || 12;
    P.playing = false; P.i = idx; P.t = 0; runBeat(idx);
    return new Promise(res => setTimeout(() => {
      P.t = dur * pct / 100; evalTo(P.t);
      setTimeout(() => res(true), 120);
    }, 300));
  }, { beatId, pct });
  if (!ok) { console.error('beat not found: ' + beatId); await browser.close(); process.exit(1); }
  await page.evaluate(() => {
    document.querySelectorAll('.paused-mark, #ui').forEach(e => { e.style.display = 'none'; });
  });
  await page.waitForTimeout(120);
  await page.evaluate(() => {
    document.querySelectorAll('.paused-mark, #ui').forEach(e => { e.style.display = 'none'; });
  });
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await page.locator('#stage').screenshot({ path: out });
  await browser.close();
  console.log('saved ' + out);
})();
