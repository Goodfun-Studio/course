#!/usr/bin/env node
/**
 * demo-screen-check.js —— 把「屏幕上真正显示的数字」与算法真值逐项对账。
 *
 * 为什么要有它：demo-truth.js 只能读源码里的数据结构，读不到「这一刻屏上写着什么」。
 * 而本轮修的六个问题（ch05 的 D=7、ch07 的假最小生成树、ch08 的「3 个节点更新」、
 * ch09 的无向矩阵、ch11 少一次比较、ch12 只改颜色不改值）全都是「屏上数字错」——
 * 必须真的把画面渲染出来、按时间点读回来，才能证明改对了、且以后不会退回去。
 *
 * 用法：
 *   node algorithms/scripts/demo-screen-check.js             # 六章全部
 *   node algorithms/scripts/demo-screen-check.js ch05 ch12   # 指定章节
 *   node algorithms/scripts/demo-screen-check.js --verbose   # 打印每项实际读数
 *
 * 退出码：0 = 每一处屏上读数都与真值一致；1 = 有不一致。
 */
'use strict';
const { chromium } = require('playwright');
const path = require('path');

const ROOT = process.env.SHIP_ROOT || path.join(__dirname, '..');
const args = process.argv.slice(2);
const VERBOSE = args.includes('--verbose');
const only = args.filter(a => /^ch\d+$/.test(a));

/* ── 与各章 index.html 相同的真值计算（独立实现，不引用章节代码）───── */
function literal(src, name, nth = 0) {
  let i = src.indexOf(`const ${name} = `);
  for (let k = 0; k < nth && i >= 0; k++) i = src.indexOf(`const ${name} = `, i + 1);
  let j = src.indexOf('=', i) + 1;
  while (' \n\t'.includes(src[j])) j++;
  const open = src[j], close = open === '[' ? ']' : '}';
  let depth = 0, k = j;
  for (; k < src.length; k++) {
    if (src[k] === open) depth++;
    else if (src[k] === close) { depth--; if (depth === 0) { k++; break; } }
  }
  return new Function(`return ${src.slice(j, k)};`)();
}
const F = n => (n === Infinity ? '∞' : String(n));

function dijkstra(nodes, edges, src) {
  const adj = {}, dist = {};
  nodes.forEach(n => { adj[n] = []; dist[n] = Infinity; });
  edges.forEach(e => { adj[e.from].push([e.to, e.weight]); adj[e.to].push([e.from, e.weight]); });
  dist[src] = 0;
  const done = {};
  for (let i = 0; i < nodes.length; i++) {
    let u = null;
    nodes.forEach(n => { if (!done[n] && (u === null || dist[n] < dist[u])) u = n; });
    if (u === null) break;
    done[u] = 1;
    adj[u].forEach(([v, w]) => { if (dist[u] + w < dist[v]) dist[v] = dist[u] + w; });
  }
  return dist;
}
function floyd(nodes, edges) {
  const d = {};
  nodes.forEach(i => { d[i] = {}; nodes.forEach(j => { d[i][j] = i === j ? 0 : Infinity; }); });
  edges.forEach(e => { d[e.from][e.to] = Math.min(d[e.from][e.to], e.weight); });
  nodes.forEach(k => nodes.forEach(i => nodes.forEach(j => {
    const c = d[i][k] + d[k][j];
    if (c < d[i][j]) d[i][j] = c;
  })));
  return d;
}
function bsearch(arr, target) {
  const log = []; let l = 0, r = arr.length - 1;
  while (l <= r) {
    const mid = l + Math.floor((r - l) / 2);
    const rec = { round: log.length + 1, mid, v: arr[mid] };
    if (arr[mid] === target) { rec.cmp = '='; log.push(rec); break; }
    if (arr[mid] < target) { rec.cmp = '<'; l = mid + 1; } else { rec.cmp = '>'; r = mid - 1; }
    log.push(rec);
  }
  return log;
}
function heapRun(arr0) {
  const a = [...arr0];
  const sift = (start, h) => {
    let i = start;
    for (;;) {
      const l = 2 * i + 1, r = 2 * i + 2;
      let big = i;
      if (l < h && a[l] > a[big]) big = l;
      if (r < h && a[r] > a[big]) big = r;
      if (big === i) break;
      [a[i], a[big]] = [a[big], a[i]];
      i = big;
    }
  };
  for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) sift(i, a.length);
  const heaped = [...a];
  for (let end = a.length - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];
    sift(0, end);
  }
  return { heaped, final: a };
}

/* ── 每章的断言 ──────────────────────────────────────────────────── */
const fs = require('fs');
const read = ch => fs.readFileSync(path.join(ROOT, ch, 'index.html'), 'utf8');

function cases() {
  const out = [];

  // ch05：Dijkstra 距离标签（A=0 B=3 C=2 D=8 E=10 F=13）
  {
    const NODES = Object.keys(literal(read('ch05'), 'NODES'));
    const EDGES = literal(read('ch05'), 'EDGES');
    const dist = dijkstra(NODES, EDGES, 'A');
    out.push({
      ch: 'ch05', beat: 'demo_middle', mark: 'update_b', off: 1.2,
      name: '处理完 C 的距离标签',
      want: { A: '0', B: '3', C: '2', D: '10', E: '∞', F: '∞' },
      kind: 'labels'
    });
    out.push({
      ch: 'ch05', beat: 'demo_end', endOff: 1.0,
      name: '最终最短距离',
      want: Object.fromEntries(NODES.map(n => [n, F(dist[n])])),
      kind: 'labels'
    });
  }

  // ch07：真最小生成树 = 6 条边 / 总权 38 / B-C 成环被弃 / G 点被接上
  out.push({
    ch: 'ch07', beat: 'kruskal-demo', endOff: 0.6,
    name: 'Kruskal 最终画面',
    kind: 'texts',
    want: {
      '结论': '最小生成树：6 条边，总权重 38',
      '✓ 加入 ×': 6,
      '✗ 成环 ×': 1,
      '绿色边 ×': 6
    }
  });

  // ch08：Bellman-Ford 第 1 轮真值 + 更新计数
  {
    const NODES = Object.keys(literal(read('ch08'), 'NODES'));
    const EDGES = literal(read('ch08'), 'EDGES');
    const dist = {}; NODES.forEach(n => { dist[n] = Infinity; }); dist.A = 0;
    EDGES.forEach(e => { if (dist[e.from] + e.weight < dist[e.to]) dist[e.to] = dist[e.from] + e.weight; });
    out.push({
      ch: 'ch08', beat: 'demo_iteration', endOff: 1.0,
      name: '第 1 轮结束的距离标签',
      kind: 'labels',
      want: Object.fromEntries(NODES.map(n => [n, F(dist[n])]))
    });
    out.push({
      ch: 'ch08', beat: 'demo_iteration', endOff: 1.0,
      name: '第 1 轮更新计数',
      kind: 'texts',
      want: { '结论': '第 1 轮结束：B、C、D、E、F 五个节点被更新' }
    });
    // B→D 那一步：D 必须是 7（不是「B 还是无穷」跳过）
    out.push({
      ch: 'ch08', beat: 'demo_iteration', mark: 'update_bd', off: 1.0,
      name: 'B→D 松弛后 D 的值',
      kind: 'labels', want: { D: '7' }
    });
  }

  // ch09：有向图。k=0（中转 A）整张矩阵不动；最终矩阵用真值
  {
    const NODES = Object.keys(literal(read('ch09'), 'NODES'));
    const EDGES = literal(read('ch09'), 'EDGES');
    const init = {};
    NODES.forEach(i => { init[i] = {}; NODES.forEach(j => { init[i][j] = i === j ? 0 : Infinity; }); });
    EDGES.forEach(e => { init[e.from][e.to] = e.weight; });
    const fin = floyd(NODES, EDGES);
    out.push({
      ch: 'ch09', beat: 'demo_k0', endOff: 1.0,
      name: 'k=0 之后矩阵应仍是初始矩阵',
      kind: 'matrix', nodes: NODES, want: init
    });
    out.push({
      ch: 'ch09', beat: 'demo_final', endOff: 1.0,
      name: '最终全源距离矩阵',
      kind: 'matrix', nodes: NODES, want: fin
    });
  }

  // ch11：查 20 必须 4 次比较，mid 依次 5 → 2 → 3 → 4
  {
    const arr = literal(read('ch11'), 'arrValues', 2);
    const rounds = bsearch(arr, 20);
    const wants = rounds.map(r => ({
      mark: `s${r.round}`, off: 1.2,
      want: `第${r.round}轮：mid=${r.mid}, arr[${r.mid}]=${r.v} ${r.cmp} 20 → 去${r.cmp === '>' ? '左' : '右'}半边`
    }));
    out.push({
      ch: 'ch11', beat: 'demo', name: '查 20 的逐轮状态栏', kind: 'statusSeq', steps: wants,
      final: 'left=5 > right=4 → 20 不存在（共 4 次比较）'
    });
  }

  // ch12：建堆结果 + 最终升序
  {
    const arr = literal(read('ch12'), 'initialArray');
    const r = heapRun(arr);
    out.push({
      ch: 'ch12', beat: 'heap-sort-demo', mark: 'heap-done', off: 1.0,
      name: '最大堆构建完成', kind: 'tree', want: r.heaped.map(String)
    });
    out.push({
      ch: 'ch12', beat: 'heap-sort-demo', endOff: 1.0,
      name: '最终升序', kind: 'tree', want: r.final.map(String)
    });
  }
  return out;
}

/* ── 读取画面的工具（注入页面）─────────────────────────────────── */
const PAGE_FNS = `
window.__vis = el => { let op = 1, e = el; while (e) { if (e.style && e.style.display === 'none') return 0;
  const o = e.getAttribute && e.getAttribute('opacity'); if (o != null) op *= parseFloat(o); e = e.parentElement; } return op; };
window.__texts = () => Array.from(document.querySelectorAll('#stage text')).filter(el => (el.textContent || '').trim() && window.__vis(el) > 0.5)
  .map(el => { const m = el.getCTM(); const b = el.getBBox();
    return { t: el.textContent.trim(), x: Math.round(m ? m.e : b.x), y: Math.round(m ? m.f : b.y) }; });
window.__label = k => { const gs = Array.from(document.querySelectorAll('#stage [data-node="' + k + '"]'));
  // 同一个节点有两个 dataset.node="X" 的组：圆圈（组里是字母）和距离标签（组里是数字/∞）。
  // 取“组里有 rect（标签底板）”的那个。
  const box = gs.find(g => g.querySelector('rect') && window.__vis(g) > 0.5);
  const t = (box || gs[gs.length - 1] || {}).querySelector && (box || gs[gs.length - 1]).querySelector('text');
  return t ? t.textContent.trim() : null; };
window.__lines = () => Array.from(document.querySelectorAll('#stage line')).filter(el => window.__vis(el) > 0.5)
  .map(el => ({ s: el.getAttribute('stroke'), w: el.getAttribute('stroke-width') }));
`;

async function run(page, c) {
  await page.evaluate(ch => {}, c.ch);
  const idx = await page.evaluate(id => (window.BEATS || []).findIndex(b => b.id === id), c.beat);
  if (idx < 0) return [{ what: 'beat 存在', want: c.beat, got: '找不到' }];

  // 每次都从干净舞台重放这个 beat：runBeat 会新建 panel，而旧 panel 要等 150ms
  // 的墙钟淡出才离场 —— 多次采样时它就和新面板叠在一起，读数会取到上一帧。
  const setup = async (mark, off, endOff) => {
    await page.evaluate(({ idx }) => {
      // #stage 里只有一层相机 <g>，panel 挂在它下面 —— 别按 `#stage > g` 删（会连相机一起删掉）。
      // 旧 panel 要等 150ms 的墙钟淡出才离场，多次采样时它会和新面板叠在一起，
      // 读数就会取到上一帧（ch12 的树会读成两份）。直接把它藏掉。
      const old = S.panel;
      P.playing = false; P.i = idx; P.t = 0; runBeat(idx);
      if (old && old !== S.panel) { old.remove(); }   // 直接摘掉：留在 DOM 里会让 __label 读到上一帧
    }, { idx });
    return page.evaluate(({ idx, mark, off, endOff }) => {
      P.playing = false;
      const tm = TIMINGS[BEATS[idx].id];
      let t;
      if (mark) t = tm.marks[mark] + off;
      else t = tm.dur - endOff;
      P.t = t;
      evalTo(t);
      return t;
    }, { idx, mark, off, endOff });
  };

  const rows = [];
  const cmp = (what, want, got) => rows.push({ what, want: String(want), got: String(got), ok: String(want) === String(got) });

  if (c.kind === 'labels') {
    await setup(c.mark, c.off, c.endOff);
    for (const [k, v] of Object.entries(c.want)) cmp(`标签 ${k}`, v, await page.evaluate(k => window.__label(k), k));
  }
  if (c.kind === 'texts') {
    await setup(c.mark, c.off, c.endOff);
    const texts = await page.evaluate(() => window.__texts());
    const lines = await page.evaluate(() => window.__lines());
    for (const [k, v] of Object.entries(c.want)) {
      let got;
      if (k === '✓ 加入 ×') got = texts.filter(t => t.t === '✓ 加入').length;
      else if (k === '✗ 成环 ×') got = texts.filter(t => t.t === '✗ 成环').length;
      else if (k === '绿色边 ×') got = lines.filter(l => l.s === '#43e97b').length;
      else got = (texts.find(t => t.t.startsWith(v) || t.t === v) || {}).t || '（没有这句话）';
      cmp(k, v, got);
    }
  }
  if (c.kind === 'matrix') {
    await setup(c.mark, c.off, c.endOff);
    const texts = await page.evaluate(() => window.__texts());
    // 矩阵格心：(950 + j*60 + 30, 180 + i*60 + 35)
    const cellText = (i, j) => {
      const x = 980 + j * 60, y = 215 + i * 60;
      const hit = texts.find(t => Math.abs(t.x - x) <= 12 && Math.abs(t.y - y) <= 12);
      return hit ? hit.t : '（空）';
    };
    for (let i = 0; i < c.nodes.length; i++) for (let j = 0; j < c.nodes.length; j++) {
      cmp(`d[${c.nodes[i]}][${c.nodes[j]}]`, F(c.want[c.nodes[i]][c.nodes[j]]), cellText(i, j));
    }
  }
  if (c.kind === 'statusSeq') {
    const seen = [];
    for (const st of c.steps) {
      await setup(st.mark, st.off, 0);
      const s = (await page.evaluate(() => window.__texts())).map(t => t.t).find(t => /^第\d轮：mid=/.test(t)) || '（没有状态栏）';
      seen.push(s);
      cmp(`${st.mark} 时的状态栏`, st.want, s);
    }
    await setup(null, 0, 1.0);
    const last = (await page.evaluate(() => window.__texts())).map(t => t.t).find(t => /left=/.test(t)) || '（没有结论）';
    cmp('最终结论', c.final, last);
  }
  if (c.kind === 'tree') {
    await setup(c.mark, c.off, c.endOff);
    const texts = await page.evaluate(() => window.__texts());
    const tree = texts.filter(t => t.y > 380 && t.y < 620 && /^-?\d+$/.test(t.t))
      .sort((a, b) => a.y - b.y || a.x - b.x).map(t => t.t);
    cmp('树上的值（按索引顺序）', c.want.join(','), tree.join(','));
  }
  return rows;
}

(async () => {
  const all = cases().filter(c => !only.length || only.includes(c.ch));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  let cur = '';
  let fails = 0;
  for (const c of all) {
    if (c.ch !== cur) {
      cur = c.ch;
      await page.goto(`file://${path.join(ROOT, c.ch, 'index.html')}?t=` + Date.now());
      await page.waitForTimeout(700);
      await page.click('#coverGo', { timeout: 1500 }).catch(() => {});
      await page.waitForTimeout(200);
      await page.evaluate(PAGE_FNS);
    }
    const rows = await run(page, c);
    const bad = rows.filter(r => !r.ok);
    console.log(`\n── ${c.ch} ${c.beat} · ${c.name} ──`);
    for (const r of rows) {
      if (!r.ok) console.log(`  ✗ ${r.what}：屏上「${r.got}」  真值「${r.want}」`);
      else if (VERBOSE) console.log(`  ✓ ${r.what} = ${r.got}`);
    }
    if (!bad.length) console.log(`  ✓ ${rows.length} 项与真值一致`);
    fails += bad.length;
  }
  if (errors.length) console.log('\nJS errors: ' + errors.slice(0, 3).join(' | '));
  console.log(fails ? `\n✗ 共 ${fails} 处屏上读数与真值不符` : '\n✓ 六章演示画面与真值逐项一致');
  await browser.close();
  process.exit(fails || errors.length ? 1 : 0);
})();
