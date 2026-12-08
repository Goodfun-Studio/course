const { chromium } = require('playwright');
const ROOT='/Users/ivywu/course/algorithms';
(async()=>{
const b=await chromium.launch();
for (const [ch,beat,marks] of [['ch22','tree-to-code',null],['ch23','tarjan-demo',null]]) {
const page=await b.newPage({viewport:{width:1600,height:900}});
await page.goto(`file://${ROOT}/${ch}/index.html?t=${Date.now()}`);
await page.waitForTimeout(700);
await page.click('#coverGo',{timeout:1200}).catch(()=>{});
await page.waitForTimeout(200);
const r=await page.evaluate((bid)=>{
  const i=(window.BEATS||[]).findIndex(x=>x.id===bid);
  P.playing=false; P.i=i; P.t=0; runBeat(i);
  const T0=(window.TIMINGS&&TIMINGS[bid])||null;
  const dur=T0?T0.dur:20;
  P.t=dur; evalTo(dur);
  const op=el=>{let o=1,e=el;while(e){const a=e.getAttribute&&e.getAttribute('opacity');if(a!=null)o*=parseFloat(a);e=e.parentElement;}return o;};
  const out=[];
  document.querySelectorAll('rect').forEach(el=>{const o=op(el);const bb=el.getBoundingClientRect();out.push({o:+o.toFixed(3),w:Math.round(bb.width),h:Math.round(bb.height),attr:el.getAttribute('opacity')});});
  return {dur, rects:out.slice(0,12), n:out.length};
},beat);
console.log(ch,beat,JSON.stringify(r));
await page.close();
}
await b.close();
})();
