// 抽取 window.BEATS / window.TIMINGS 实测数据（beat/时长/marks/cues/tw 调用数）
// 用法: node scripts/design-extract.js ch01 ch02 ...
const { chromium } = require('/Users/ivywu/course/node_modules/playwright');
const fs = require('fs');

(async () => {
  const chapters = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const out = {};
  for (const ch of chapters) {
    const errs = [];
    page.removeAllListeners('pageerror');
    page.on('pageerror', e => errs.push(String(e)));
    await page.goto('file:///Users/ivywu/course/algorithms/' + ch + '/index.html', { waitUntil: 'load' });
    const d = await page.evaluate(() => {
      const T = window.TIMINGS || {};
      const B = window.BEATS || [];
      const tws = [];
      for (let i = 0; i < B.length; i++) {
        P.i = i;
        let rec = { n: -1, end: null };
        try {
          runBeat(i);
          const tl = TW || [];
          const end = Math.max(0, ...tl.map(w => w.t0 + (typeof w.dur === 'number' ? w.dur : 0)));
          const noTail = tl.filter(w => w.tail !== true);
          const endNoTail = Math.max(0, ...noTail.map(w => w.t0 + (typeof w.dur === 'number' ? w.dur : 0)));
          rec = { n: tl.length, end: +end.toFixed(2), nTail: tl.filter(w => w.tail === true).length,
                  endNoTail: +endNoTail.toFixed(2), t0s: [...new Set(tl.map(w => +w.t0.toFixed(2)))].sort((a,b)=>a-b) };
        } catch (e) { rec = { n: -1, end: null, err: String(e) }; }
        tws.push(rec);
      }
      return {
        chapter: (typeof CHAPTER !== 'undefined' ? CHAPTER : null),
        beats: B.map((b, i) => {
          const t = T[b.id] || {};
          const marks = t.marks || {};
          return {
            idx: i, id: b.id, title: b.title || '',
            dur: typeof t.dur === 'number' ? t.dur : null,
            markList: Object.keys(marks).map(k => k).sort((x, y) => marks[x] - marks[y]).map(k => ({ name: k, t: marks[k] })),
            cues: (t.cues || []).map(c => ({ t: c[0], text: c[1] })),
            tw: tws[i],
          };
        }),
      };
    });
    d.errors = errs;
    out[ch] = d;
    const tot = d.beats.reduce((s, b) => s + (b.dur || 0), 0);
    const nm = d.beats.reduce((s, b) => s + b.markList.length, 0);
    console.error(`${ch}: beats=${d.beats.length} total=${tot.toFixed(1)}s marks=${nm} errs=${errs.length}`);
  }
  fs.writeFileSync('/Users/ivywu/course/algorithms/audit/design-extract.json', JSON.stringify(out, null, 1));
  await browser.close();
})();
