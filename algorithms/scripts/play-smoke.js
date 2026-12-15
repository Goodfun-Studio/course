#!/usr/bin/env node
/**
 * play-smoke.js —— 真的按一次「播放」，看时钟有没有走。
 *
 * 用法: node algorithms/scripts/play-smoke.js ch52 [ch53 ...]
 *
 * 为什么需要它：verify_ch / visual-audit / dead-elements / contrast 全都是
 * 「自己设 P.t 再 evalTo」，**绕过了播放时钟**。所以只要 rAF 循环一死，
 * 四个门禁照样全绿，而用户点进去是一片空白（t=0 时画面本来就什么都没有）。
 *
 * 已抓获的真实案例：ch52 顶层写了 `function frame(ox, oy, sc)`，
 * 覆盖了引擎的 rAF 回调 `frame` —— boot 里 `requestAnimationFrame(frame)`
 * 排进去的是算坐标那个函数，跑一次就结束，从不重排。
 * 没有任何报错，封面正常，一按播放就冻在 t=0。
 */
const { chromium } = require('playwright');
const path = require('path');

const ROOT = '/Users/ivywu/course/algorithms';
const chapters = process.argv.slice(2);
if (!chapters.length) { console.error('usage: node play-smoke.js chNN [...]'); process.exit(2); }

(async () => {
  const browser = await chromium.launch();
  let bad = 0;

  for (const ch of chapters) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));

    let verdict = 'ok', detail = '';
    try {
      await page.goto(`file://${path.join(ROOT, ch, 'index.html')}`, { waitUntil: 'load', timeout: 20000 });
      await page.waitForTimeout(700);

      // ① 时钟循环是否在跑（未点播放时也应每帧调用 step）
      await page.evaluate(() => {
        window.__stepCalls = 0;
        const orig = step;
        step = (...a) => { window.__stepCalls++; return orig(...a); };
      });
      await page.waitForTimeout(600);
      const calls = await page.evaluate(() => window.__stepCalls);

      if (calls < 10) {
        verdict = 'fail';
        detail = `动画时钟循环没在跑（0.6s 内 step 只被调用 ${calls} 次）——「按了播放画面不动」的前兆`;
      } else {
        // ② 真的点播放，看 P.t 有没有推进
        await page.click('#coverGo', { timeout: 3000 }).catch(() => {});
        await page.waitForTimeout(3500);
        const st = await page.evaluate(() => ({
          t: +P.t.toFixed(2),
          playing: !!P.playing,
          beats: (window.BEATS || []).length,
          visible: [...document.querySelectorAll('#stage *')]
            .filter(e => +getComputedStyle(e).opacity > 0.05).length,
        }));
        // 英文版：界面文案（封面/按钮/提示/进度）也必须是英文。
        // 引擎用 <html lang> 选界面语言，漏改的话画面英文、外壳中文 —— 只有真实播放才看得见。
        if (/^en\//.test(ch) || ch.startsWith('en/')) {
          const ui = await page.evaluate(() => [
            document.getElementById('coverK')?.textContent || '',
            document.getElementById('coverGo')?.textContent || '',
            document.getElementById('coverMeta')?.textContent || '',
            document.querySelector('#cover')?.innerText || '',
          ].join(' '));
          const cn = (ui.match(/[\u4e00-\u9fff]/g) || []).length;
          if (cn > 0) {
            verdict = 'fail';
            detail = `界面文案仍是中文（${cn} 个汉字）—— <html lang> 没改成 en：` + ui.replace(/\s+/g, ' ').slice(0, 80);
          }
        }
        if (!st.playing && verdict === 'ok') { verdict = 'fail'; detail = '点了播放但 P.playing 仍为 false'; }
        else if (st.t < 2.5) { verdict = 'fail'; detail = `播放 3.5s 后 P.t 只有 ${st.t}s —— 时钟没走`; }
        else if (st.visible < 3) { verdict = 'fail'; detail = `播放 ${st.t}s 后舞台上可见元素只有 ${st.visible} 个`; }
        else if (verdict === 'ok') detail = `播放 3.5s → t=${st.t}s，可见元素 ${st.visible} 个`;
      }
    } catch (e) {
      verdict = 'fail';
      detail = '脚本异常: ' + e.message.split('\n')[0];
    }

    if (errs.length && verdict === 'ok') { verdict = 'fail'; detail += `；页面报错: ${errs[0]}`; }
    if (verdict !== 'ok') bad++;
    console.log(`${ch}  ${verdict === 'ok' ? '✓' : '✗'}  ${detail}`);
    await page.close();
  }

  await browser.close();
  console.log(`\n播放冒烟：${chapters.length - bad}/${chapters.length} 通过`);
  process.exit(bad ? 1 : 0);
})();
