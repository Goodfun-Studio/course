const { chromium } = require('playwright');
const [root, ch, beat, pct, x, y, w, h, out] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });
  await page.goto(`file://${root}/${ch}/index.html?t=${Date.now()}`);
  await page.waitForTimeout(700);
  await page.click('#coverGo', { timeout: 1500 }).catch(()=>{});
  await page.waitForTimeout(250);
  await page.addStyleTag({ content: '.paused-mark{display:none!important}' });
  await page.evaluate(({beat,pct}) => {
    const i = BEATS.findIndex(b=>b.id===beat);
    P.playing=false; P.i=i; P.t=0; runBeat(i);
    const dur=(window.TIMINGS&&TIMINGS[beat]&&TIMINGS[beat].dur)||12;
    P.t=dur*(+pct/100); evalTo(P.t);
    document.querySelectorAll('.paused-mark').forEach(e=>e.style.display='none');
  }, {beat,pct});
  await page.waitForTimeout(200);
  await page.screenshot({ path: out, clip: { x:+x, y:+y, width:+w, height:+h } });
  await b.close();
  console.log('saved', out);
})();
