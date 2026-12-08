const { chromium } = require('playwright');

const ch = process.argv[2];
// SHIP_ROOT 让脚本能指向仓库外的样本目录（ship-check.js 自测/回归用），默认仍是仓库内
const root = process.env.SHIP_ROOT || '/Users/ivywu/course/algorithms';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`file://${root}/${ch}/index.html?t=` + Date.now());
  await page.waitForTimeout(1000);
  await page.click('#coverGo').catch(()=>{});
  await page.waitForTimeout(500);

  // 暂停播放器：页面的 requestAnimationFrame 循环也在调 evalTo(P.t)，
  // 会与我们的采样互相干扰，导致结果不确定。
  await page.evaluate(() => {
    try { P.playing = false; if (P.audio) P.audio.pause(); } catch (e) {}
  });

  const beats = await page.evaluate(() => (window.BEATS||[]).map((b,i)=>({i,id:b.id,dur:TIMINGS[b.id]?.dur||0,ask:!!b.ask})));
  if (!beats.length) { console.log(`${ch}: ❌ window.BEATS 为空`); await browser.close(); return; }

  console.log(`${ch} (标准B)  ${beats.length} beats`);
  console.log('beat                       | ratio | 覆盖  | 变色 | 判定');
  let badR=0, badC=0, badK=0;

  for (const b of beats) {
    await page.evaluate((i)=>{ P.playing = false; P.i=i; P.t=0; runBeat(i); }, b.i);
    const animEnd = await page.evaluate(() => Math.max(0, ...TW.map(w=>w.t0+(typeof w.dur==='number'?w.dur:0))));
    const r = b.dur ? animEnd / b.dur : NaN;

    // 采样：按「补间事件时刻」采，而不是等步长。
    // 旧版用 max(0.4, dur/80) 做步长，10 秒的 beat 就是 0.4 秒一格，
    // 0.3 秒的高亮/变色会被整段跳过（ch07 kruskal-demo 就是这么被判成
    // 覆盖 0.115，而 0.13 秒粒度实测是 1.0）。事件时刻覆盖每条补间的
    // 起点、中点、终点，既精确又快；再兜一层均匀点防 prog 回调。
    // 整段跑在单次 evaluate 里，避免每采一点一次往返。
    const sampled = await page.evaluate(({ dur }) => {
      const sigOf = () => {
        const parts = [];
        document.querySelectorAll('text, rect, circle, line').forEach(el => {
          let op = 1, e = el;
          while (e) { if (e.style && e.style.display === 'none') { op = 0; break; } const o = e.getAttribute && e.getAttribute('opacity'); if (o != null) op *= parseFloat(o); e = e.parentElement; }
          const tag = el.tagName.toLowerCase();
          if (tag === 'text' && !(el.textContent || '').trim()) return;
          if (tag === 'g' && el.querySelector('text,rect,circle,line,path,polygon,ellipse') === null) return;
          if (op > 0.4) {
            const tr = el.getAttribute('transform') || '';
            const sm = tr.match(/scale\(([\d.]+)\)/);
            const sc = sm ? Math.round(parseFloat(sm[1]) * 20) / 20 : 1;
            // 以前签名只看 文本/不透明度/fill/scale，于是「边在变色」和「元素在移动」
            // 这两类最典型的动画完全不入账：ch07 的 kruskal-demo 整段就是边在变色，
            // 覆盖率被算成 0.075（实测最后一处可见变化在 10.4s，dur 10.46）。
            const bb = el.getBoundingClientRect();
            const pos = Math.round(bb.left / 4) + ',' + Math.round(bb.top / 4);
            parts.push((el.textContent || '') + Math.round(op * 3)
              + (el.getAttribute('fill') || '') + (el.getAttribute('stroke') || '')
              + '@' + pos + 's' + sc);
          }
        });
        return parts.join('|');
      };
      const cSigOf = () => Array.from(document.querySelectorAll('text,rect,circle,line,path,polygon'))
        .map(e => (e.getAttribute('fill') || '') + '/' + (e.getAttribute('stroke') || '')).join(',');

      const times = new Set([0, dur]);
      for (const w of TW) {
        const t0 = typeof w.t0 === 'number' ? w.t0 : 0;
        const d = typeof w.dur === 'number' ? w.dur : 0;
        for (const t of [t0, t0 + d / 2, t0 + d]) if (t >= 0 && t <= dur) times.add(Math.round(t * 1000) / 1000);
      }
      for (let s = 1; s <= 40; s++) times.add(Math.round(dur * (s / 40) * 1000) / 1000);
      const ordered = [...times].sort((a, b) => a - b).slice(0, 800);

      let lastChange = 0, prev = null, colorChanges = 0, prevColor = null;
      for (const t of ordered) {
        P.t = t; evalTo(t);
        const s = sigOf();
        if (prev !== null && s !== prev) lastChange = t;
        prev = s;
        const cs = cSigOf();
        if (prevColor !== null && cs !== prevColor) colorChanges++;
        prevColor = cs;
      }
      return { lastChange, colorChanges, samples: ordered.length };
    }, { dur: b.dur });
    const { lastChange, colorChanges } = sampled;
    const cov = b.dur ? lastChange / b.dur : 0;
    const EPS = 1e-9;
    const isDemo = /demo|演示/i.test(b.id);
    const okR = r >= 0.8 - EPS && r <= 1.2 + EPS, okC = cov >= 0.7 - EPS;
    // 第三项：demo beat 必须有颜色状态变化（防“裸 fill/stroke 导致动画空转”）
    const okK = !isDemo || colorChanges > 0;
    if (b.ask) {
      console.log(`  ${b.id.padEnd(25)} |  —    |  —    | 随堂题(不适用, 引擎渲染)`);
      continue;
    }
    if (!okR) badR++;
    if (!okC) badC++;
    if (!okK) badK++;
    console.log(`  ${b.id.padEnd(25)} | ${r.toFixed(2)} ${okR?'✓':'✗'} | ${cov.toFixed(3)} ${okC?'✓':'✗'} | ${isDemo?String(colorChanges).padStart(3)+' ':'  - '} ${okK?'✓':'✗'} | ${okR&&okC&&okK?'合格':'不合格'}`);
  }
  console.log(`→ 比值不达标 ${badR}, 覆盖不达标 ${badC}, demo无变色 ${badK} | JS错误: ${errors[0]||'无'}`);
  await browser.close();
})();
