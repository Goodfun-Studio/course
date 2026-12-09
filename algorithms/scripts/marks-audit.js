const { chromium } = require('playwright');
const fs = require('fs');
const ROOT = '/Users/ivywu/course/algorithms';
(async () => {
  const b = await chromium.launch();
  const rows = [];
  for (const ch of fs.readdirSync(ROOT).filter(d=>/^ch\d+$/.test(d)).sort()) {
    const page = await b.newPage();
    try {
      await page.goto(`file://${ROOT}/${ch}/index.html`);
      await page.waitForTimeout(600);
      const r = await page.evaluate(() => {
        const T = window.TIMINGS || (typeof TIMINGS !== 'undefined' ? TIMINGS : null);
        if (!T) return { err: 'no timings' };
        const out = [];
        (window.BEATS || []).forEach(bt => {
          const tm = T[bt.id];
          if (!tm) return;
          const defined = Object.keys(tm.marks || {});
          if (!defined.length) return;
          const used = new Set();
          const rec = (k, off = 0) => {
            used.add(k);
            const v = tm.marks[k];
            if (v === undefined) throw new Error('missing mark ' + k);
            return v + off;
          };
          let err = null;
          try { bt.run(rec, tm.dur); } catch (e) { err = e.message; }
          const unused = defined.filter(k => !used.has(k));
          if (unused.length) out.push({ beat: bt.id, defined: defined.length, unused });
        });
        return { beats: out };
      });
      if (r.beats && r.beats.length) {
        const n = r.beats.reduce((s, x) => s + x.unused.length, 0);
        rows.push({ ch, n, beats: r.beats });
      }
    } catch (e) {}
    await page.close();
  }
  await b.close();
  rows.sort((a, c) => c.n - a.n);
  let total = 0;
  for (const x of rows) {
    total += x.n;
    console.log(`${x.ch}  ${String(x.n).padStart(3)} 个未接线 mark，涉及 ${x.beats.length} 个 beat`);
    console.log('      ' + x.beats.slice(0, 6).map(b => `${b.beat}(${b.unused.length}/${b.defined}): ${b.unused.slice(0,4).join(',')}`).join('  |  '));
  }
  console.log(`\n合计 ${total} 个，涉及 ${rows.length} 章`);
  fs.writeFileSync('/tmp/marks-audit.json', JSON.stringify(rows, null, 1));
})();
