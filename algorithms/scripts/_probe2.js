const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1600, height: 900 } });
  await page.goto('file:///Users/ivywu/course/algorithms/ch38/index.html?t='+Date.now());
  await page.waitForTimeout(700);
  await page.click('#coverGo',{timeout:1500}).catch(()=>{});
  await page.waitForTimeout(250);
  const out = await page.evaluate(() => {
    const i = BEATS.findIndex(x=>x.id==='insert_demo');
    P.playing=false; P.i=i; P.t=0; runBeat(i);
    const dur = TIMINGS['insert_demo'].dur;
    P.t = dur*0.99; evalTo(P.t);
    // find the bit array group: the <g> containing 16 rects
    const gs=[...document.querySelectorAll('#stage g')];
    let bitG=null;
    for(const g of gs){ const n=g.querySelectorAll(':scope > rect').length; if(n>=16){bitG=g;break;} }
    const res={};
    [3,7,12].forEach(idx=>{
      const cell=bitG._cells[idx];
      const tRect=cell.rect.getBoundingClientRect();
      // all elements whose bbox covers the cell center
      const cx=tRect.left+tRect.width/2, cy=tRect.top+tRect.height/2;
      const stack=[];
      document.querySelectorAll('#stage rect, #stage text').forEach(el=>{
        const bb=el.getBoundingClientRect();
        if(cx>=bb.left&&cx<=bb.right&&cy>=bb.top&&cy<=bb.bottom){
          let o=1,e=el;while(e){const a=e.getAttribute&&e.getAttribute('opacity');if(a!=null)o*=parseFloat(a);e=e.parentElement;}
          stack.push({tag:el.tagName, txt:el.textContent&&el.textContent.trim(), fill:el.getAttribute('fill'), op:+o.toFixed(2)});
        }
      });
      res[idx]={ cellTextFill:cell.text.getAttribute('fill'), cellRectFill:cell.rect.getAttribute('fill'), stack };
    });
    return res;
  });
  console.log(JSON.stringify(out,null,1));
  await b.close();
})();
