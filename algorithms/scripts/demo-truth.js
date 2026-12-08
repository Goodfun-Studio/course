#!/usr/bin/env node
/**
 * demo-truth.js —— 把「屏幕上演示的那道题」用真实数据独立算一遍，打印正确答案。
 *
 * 为什么要有它：五道门禁（重叠/对比度/死元素/补间/timings）全部是**形式**检查，
 * 画面上的数字错了它们一个都抓不到。ch05 屏上写着 D=7（真值 10/8 都不是 7）、
 * ch07 的「最小生成树」里 B-C 成环且 G 孤立、ch11 查 20 少一次比较 —— 这些
 * 都要靠「先算再改」。这个脚本只读各章 index.html 里的数据结构（节点/边/数组），
 * 不读也不信演示逻辑，算出真值后与演示代码声明的结果逐项对账。
 *
 * 用法：
 *   node algorithms/scripts/demo-truth.js            # 六章全部
 *   node algorithms/scripts/demo-truth.js ch07 ch11  # 指定章节
 *
 * 退出码：0 = 演示声明的结果与真值一致；1 = 有偏差（打印差异）。
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = process.env.SHIP_ROOT || path.join(__dirname, '..');

function read(ch) {
  return fs.readFileSync(path.join(ROOT, ch, 'index.html'), 'utf8');
}

// 从源码里抠出一个 `const NAME = [...]` / `{...}` 字面量并求值。
// nth = 第几处（默认第一处）：ch11 里 arrValues 在三个 beat 里各写了一遍，
// 数组合法但有 9 / 9 / 11 个元素，演示用的那个在最后。
function literal(src, name, nth = 0) {
  let i = src.indexOf(`const ${name} = `);
  for (let k = 0; k < nth && i >= 0; k++) i = src.indexOf(`const ${name} = `, i + 1);
  if (i < 0) throw new Error(`找不到 const ${name}`);
  let j = src.indexOf('=', i) + 1;
  while (' \n\t'.includes(src[j])) j++;
  const open = src[j];
  const close = open === '[' ? ']' : '}';
  let depth = 0, k = j;
  for (; k < src.length; k++) {
    if (src[k] === open) depth++;
    else if (src[k] === close) { depth--; if (depth === 0) { k++; break; } }
  }
  return new Function(`return ${src.slice(j, k)};`)();
}

const fmt = n => (n === Infinity ? '∞' : String(n));
const w = s => process.stdout.write(s);
// 注释里的旧数字会把对账搞乱（修完还会在注释里写着「旧版是 D=7」），一律先剔掉。
const stripComments = s => s.replace(/^\s*\/\/.*$/gm, '');

/* ── 图和算法的真值计算 ─────────────────────────────────────────── */

// 并查集
function kruskal(nodes, edges) {
  const p = {};
  nodes.forEach(n => { p[n] = n; });
  const find = x => (p[x] === x ? x : (p[x] = find(p[x])));
  const sorted = [...edges].sort((a, b) => a.weight - b.weight);
  const steps = [], mst = [];
  for (const e of sorted) {
    const ra = find(e.from), rb = find(e.to);
    if (ra === rb) { steps.push({ edge: e, take: false, why: `${e.from} 与 ${e.to} 已在同一集合（成环）` }); }
    else { p[ra] = rb; mst.push(e); steps.push({ edge: e, take: true, why: '两端不同集合' }); }
    if (mst.length === nodes.length - 1) break;
  }
  // 剩下的边全部被跳过（已够 n-1 条）
  return { steps, mst, total: mst.reduce((s, e) => s + e.weight, 0) };
}

// Dijkstra（非负权，无向）
function dijkstra(nodes, edges, src) {
  const adj = {};
  nodes.forEach(n => { adj[n] = []; });
  edges.forEach(e => { adj[e.from].push([e.to, e.weight, e]); adj[e.to].push([e.from, e.weight, e]); });
  const dist = {}, prev = {}, done = {};
  nodes.forEach(n => { dist[n] = Infinity; });
  dist[src] = 0;
  const order = [];
  for (let it = 0; it < nodes.length; it++) {
    let u = null;
    nodes.forEach(n => { if (!done[n] && (u === null || dist[n] < dist[u])) u = n; });
    if (u === null || dist[u] === Infinity) break;
    done[u] = 1;
    order.push(u);
    for (const [v, wgt] of adj[u]) {
      if (dist[u] + wgt < dist[v]) { dist[v] = dist[u] + wgt; prev[v] = u; }
    }
  }
  return { dist, prev, order };
}

// Bellman-Ford，按给定边序做第 1 轮，返回每轮的更新记录
function bellmanRound1(nodes, edges, src) {
  const dist = {};
  nodes.forEach(n => { dist[n] = Infinity; });
  dist[src] = 0;
  const log = [];
  for (const e of edges) {
    const cand = dist[e.from] === Infinity ? Infinity : dist[e.from] + e.weight;
    if (cand < dist[e.to]) { log.push({ edge: e, from: fmt(dist[e.to]), to: cand, cand }); dist[e.to] = cand; }
    else log.push({ edge: e, from: fmt(dist[e.to]), to: fmt(dist[e.to]), cand, skip: true });
  }
  return { dist, log };
}

// Floyd-Warshall（有向），按 k 轮返回每轮真实发生的更新
function floyd(nodes, edges) {
  const d = {};
  nodes.forEach(i => { d[i] = {}; nodes.forEach(j => { d[i][j] = i === j ? 0 : Infinity; }); });
  edges.forEach(e => { d[e.from][e.to] = Math.min(d[e.from][e.to], e.weight); });
  const rounds = [];
  for (const k of nodes) {
    const upd = [];
    for (const i of nodes) for (const j of nodes) {
      const cand = (d[i][k] === Infinity || d[k][j] === Infinity) ? Infinity : d[i][k] + d[k][j];
      if (cand < d[i][j]) { upd.push({ i, j, from: fmt(d[i][j]), to: cand }); d[i][j] = cand; }
    }
    rounds.push({ k, upd });
  }
  return { d, rounds };
}

// 二分查找，返回逐轮比较记录
function binarySearch(arr, target) {
  const log = [];
  let l = 0, r = arr.length - 1;
  while (l <= r) {
    const mid = l + Math.floor((r - l) / 2);
    const v = arr[mid];
    const rec = { round: log.length + 1, l, r, mid, v, lBefore: l, rBefore: r };
    if (v === target) { rec.cmp = '='; log.push(rec); break; }
    if (v < target) { rec.cmp = '<'; l = mid + 1; } else { rec.cmp = '>'; r = mid - 1; }
    log.push(rec);
  }
  return { log, found: log.length ? log[log.length - 1].cmp === '=' : false };
}

// 堆排序全过程（逐步记录），返回抽取序列 + 最终数组
function heapSort(arr0) {
  const a = [...arr0];
  const trace = [];
  const sift = (start, heapSize, tag) => {
    let i = start;
    for (;;) {
      const l = 2 * i + 1, rr = 2 * i + 2;
      let big = i;
      if (l < heapSize && a[l] > a[big]) big = l;
      if (rr < heapSize && a[rr] > a[big]) big = rr;
      if (big === i) break;
      trace.push({ tag, kind: 'sift-swap', i, j: big, a: [...a] });
      [a[i], a[big]] = [a[big], a[i]];
      i = big;
    }
  };
  for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) sift(i, a.length, `build-${i}`);
  const heaped = [...a];
  const extracts = [];
  for (let end = a.length - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];
    trace.push({ tag: `extract-${a.length - end}`, kind: 'swap-root', j: end, sorted: a[end], a: [...a] });
    const swaps = [];
    let i = 0;
    const heapSize = end;
    for (;;) {
      const l = 2 * i + 1, rr = 2 * i + 2;
      let big = i;
      if (l < heapSize && a[l] > a[big]) big = l;
      if (rr < heapSize && a[rr] > a[big]) big = rr;
      if (big === i) break;
      trace.push({ tag: `extract-${a.length - end}`, kind: 'sift-swap', i, j: big, a: [...a] });
      [a[i], a[big]] = [a[big], a[i]];
      i = big;
    }
    extracts.push({ out: a[end], heap: [...a.slice(0, end)] });
  }
  return { heaped, extracts, final: a, sifts: trace.filter(t => t.kind === 'sift-swap') };
}

/* ── 各章对账 ────────────────────────────────────────────────────── */

let fails = 0;
const bad = (...m) => { fails++; w('  ✗ ' + m.join(' ') + '\n'); };
const ok = (...m) => { w('  ✓ ' + m.join(' ') + '\n'); };

function ch05() {
  const src = stripComments(read('ch05'));
  const NODES = Object.keys(literal(src, 'NODES'));
  const EDGES = literal(src, 'EDGES');
  const r = dijkstra(NODES, EDGES, 'A');
  w('\nch05 Dijkstra  边集: ' + EDGES.map(e => `${e.from}-${e.to}:${e.weight}`).join(' ') + '\n');
  w('  真值距离: ' + NODES.map(n => `${n}=${fmt(r.dist[n])}`).join(' ') + '\n');
  w('  处理顺序 : ' + r.order.join(' → ') + '\n');

  // 中间态：处理完 C 那一刻的距离表（A=0 C=2 B=3 D=10）
  const mid = dijkstra(NODES, EDGES, 'A');
  const distAfterC = {};
  {
    const adj = {};
    NODES.forEach(n => { adj[n] = []; });
    EDGES.forEach(e => { adj[e.from].push([e.to, e.weight]); adj[e.to].push([e.from, e.weight]); });
    NODES.forEach(n => { distAfterC[n] = Infinity; });
    distAfterC.A = 0;
    for (const u of ['A', 'C']) for (const [v, wg] of adj[u]) if (distAfterC[u] + wg < distAfterC[v]) distAfterC[v] = distAfterC[u] + wg;
  }
  w(`  处理完 C 的中间态: ${NODES.map(n => `${n}=${fmt(distAfterC[n])}`).join(' ')}\n`);

  const chk = (label, re, want, why) => {
    const m = src.match(re);
    if (!m) return bad(`ch05 ${label}：源码里找不到这处赋值`);
    const got = Number(m[1]);
    w(`    ${label} 屏上 ${got}  真值 ${want}（${why}）\n`);
    if (got !== want) bad(`ch05 ${label} 屏上 ${got}，真值 ${want}（${why}）`);
    else ok(`ch05 ${label} = ${want}`);
  };
  chk('demo_middle 的 D', /updateDistance\(labels, 'D', (\d+), m\('update_d'\)\)/, distAfterC.D, '经 C：2+8');
  chk('demo_end 起始的 D', /updateDistance\(labels, 'D', (\d+), 0\.5\)/, distAfterC.D, '接上一个 beat 的中间态');
  chk('demo_end 经 B 松弛后的 D', /updateDistance\(labels, 'D', (\d+), m\('relax_d'\)/, r.dist.D, '经 B：3+5');
  chk('demo_end 的 E', /updateDistance\(labels, 'E', (\d+), m\('pick_d'\)/, r.dist.E, '经 D：8+2');
  chk('demo_end 的 F（经 D）', /updateDistance\(labels, 'F', (\d+), m\('pick_d'\)/, r.dist.D + 6, '经 D：8+6');
  chk('demo_end 的 F（经 E）', /updateDistance\(labels, 'F', (\d+), m\('relax_f'\)/, r.dist.F, '经 E：10+3');
  // relax 例子里讲的 w(u,v) 必须真实存在于本章图里（旧版注释写 3，图里没有 3 这条边）
  const relaxW = src.match(/T\(p, '(\d)', \{ x: 500, y: 500/);
  if (relaxW) {
    const exists = EDGES.some(e => e.weight === Number(relaxW[1]));
    w(`    relax 例子的边权 ${relaxW[1]} 是否存在于本章图里：${exists ? '是' : '否'}\n`);
    if (!exists) bad(`ch05 relax 例子讲边权 ${relaxW[1]}，图里没有这条边`);
  }
  return { NODES, EDGES, dist: r.dist, order: r.order };
}

function ch07() {
  const src = stripComments(read('ch07'));
  const nodes = literal(src, 'NODES').map(n => n.id);
  const EDGES = literal(src, 'EDGES');
  const k = kruskal(nodes, EDGES);
  w('\nch07 Kruskal  边集: ' + EDGES.map(e => `${e.from}-${e.to}:${e.weight}`).join(' ') + '\n');
  w('  真值 MST : ' + k.mst.map(e => `${e.from}-${e.to}(${e.weight})`).join(' ') + `  总权 ${k.total}\n`);
  w('  逐边判定 :\n');
  k.steps.forEach(s => w(`    ${s.take ? '取' : '弃'} ${s.edge.from}-${s.edge.to}(${s.edge.weight})  ${s.why}\n`));
  // 演示代码必须真的维护连通性（并查集 + 成环判定）。
  // 旧版是 `selected.length < 6 && edge.weight !== 15`：既没并查集也没"环"的概念，
  // 只收够 6 条就停，于是 B-C(8) 与 B-E、C-E 成环、真正该进的 E-G(8) 被挤掉，G 点孤立。
  const hasUF = /const parent = \{\}/.test(src) && /find = x =>/.test(src);
  const decidesByCycle = /if \(cycle\)/.test(src) && /while|for \(const edge of sortedEdges\)/.test(src);
  if (!hasUF) bad('ch07 kruskal-demo 里没有并查集（没有 parent/find）——「最小生成树」无法保证成不成环');
  else if (!decidesByCycle) bad('ch07 kruskal-demo 没有按「是否成环」判定，只数边数');
  else ok('ch07 kruskal-demo 用并查集按成环与否逐边判定');
  // 旧规则的残留：`selected.length < 6` 之类的"数够就收"
  if (/selected\.length < 6/.test(src)) bad('ch07 仍然在用「收够 6 条」代替成环判定');
  return { mst: k.mst, total: k.total };
}

function ch08() {
  const src = read('ch08');
  const nodes = Object.keys(literal(src, 'NODES'));
  const EDGES = literal(src, 'EDGES');
  const r = bellmanRound1(nodes, EDGES, 'A');
  w('\nch08 Bellman-Ford（有向）  边集: ' + EDGES.map(e => `${e.from}→${e.to}:${e.weight}`).join(' ') + '\n');
  w('  第 1 轮逐边（按源码顺序）：\n');
  r.log.forEach(s => w(`    ${s.edge.from}→${s.edge.to}(${s.edge.weight})  ${s.skip ? '不变 d[' + s.edge.to + ']=' + s.to : '更新 d[' + s.edge.to + ']: ' + s.from + ' → ' + s.to}\n`));
  const changed = new Set(r.log.filter(s => !s.skip).map(s => s.edge.to));
  w('  第 1 轮被更新的节点: ' + [...changed].join(',') + `（${changed.size} 个）\n`);
  w('  第 1 轮结果: ' + nodes.map(n => `${n}=${fmt(r.dist[n])}`).join(' ') + '\n');
  // 结论句现在是「第 1 轮结束：B、C、D、E、F 五个节点被更新」——既数个数也点名
  const re = /第 1 轮结束：([A-F、]+) 五个节点被更新/;
  const m = stripComments(src).match(re);
  if (!m) bad('ch08 找不到「第 1 轮结束：…五个节点被更新」结论句');
  else {
    const named = m[1].split('、').sort().join(',');
    const truth = [...changed].sort().join(',');
    if (named !== truth) bad(`ch08 结论句点名的节点「${m[1]}」与真值「${[...changed].join('、')}」不符`);
    else ok(`ch08 结论句 = 5 个节点（${m[1]}），与真值一致`);
  }
  // 被当成「B 还是无穷」跳过的边
  const skipped = /B -> D|B -> E/g;
  if (/B -> D \(权重3，但B还是无穷/.test(src)) bad('ch08 把 B→D 当成「B 还是无穷」——B 此时已是 4');
  return { log: r.log, dist: r.dist, changed: [...changed] };
}

function ch09() {
  const src = stripComments(read('ch09'));
  const nodes = Object.keys(literal(src, 'NODES'));
  const EDGES = literal(src, 'EDGES');
  const f = floyd(nodes, EDGES);
  w('\nch09 Floyd-Warshall（有向）  边集: ' + EDGES.map(e => `${e.from}→${e.to}:${e.weight}`).join(' ') + '\n');
  nodes.forEach(i => w('  d[' + i + ']: ' + nodes.map(j => `${j}=${fmt(f.d[i][j])}`).join(' ') + '\n'));
  w('  每轮真实更新：\n');
  f.rounds.forEach(r => w(`    k=${r.k}: ${r.upd.length ? r.upd.map(u => `d[${u.i}][${u.j}] ${u.from}→${u.to}`).join('; ') : '无更新'}\n`));
  // 演示代码里写死的「通过 A 更新 D→B = 11」等
  const d = f.d;
  const claims = [
    { what: '屏上 dist[D][B] = 11', key: ['D', 'B'], want: 11 },
    { what: '屏上 dist[B][D] = 11', key: ['B', 'D'], want: 11 },
    { what: '屏上 dist[C][D] = 11', key: ['C', 'D'], want: 11 }
  ];
  w('  演示写死的值 → 真值：\n');
  for (const c of claims) {
    if (!src.includes(`${c.key[1]}'\] = ${c.want}`) && !src.includes(`['${c.key[0]}']['${c.key[1]}'] = ${c.want}`)) continue;
    const truth = d[c.key[0]][c.key[1]];
    w(`    ${c.what}  真值 d[${c.key.join('][')}] = ${fmt(truth)}\n`);
    if (truth !== c.want) bad(`ch09 ${c.what}，真值 ${fmt(truth)}（有向图里这段路径不存在）`);
  }
  if (d.B.D !== 11 && src.includes("dist['B']['D'] = 11")) bad('ch09 k=1 beat 里把 dist[B][D] 写成 11，真值 3（B→D 有直边）');
  return { d, rounds: f.rounds };
}

function ch11() {
  const src = stripComments(read('ch11'));
  const arr = literal(src, 'arrValues', 2);
  w('\nch11 二分查找  数组: [' + arr.join(', ') + ']\n');
  const r1 = binarySearch(arr, 56);
  const r2 = binarySearch(arr, 20);
  w(`  查 56：${r1.log.map(s => `第${s.round}轮 mid=${s.mid} arr=${s.v} [${s.lBefore},${s.rBefore}] ${s.cmp}`).join(' | ')} → ${r1.found ? '找到' : '未找到'}（${r1.log.length} 次比较）\n`);
  w(`  查 20：${r2.log.map(s => `第${s.round}轮 mid=${s.mid} arr=${s.v} [${s.lBefore},${s.rBefore}] ${s.cmp}`).join(' | ')} → ${r2.found ? '找到' : '未找到'}（${r2.log.length} 次比较）\n`);
  // 演示里「查 20」的逐轮文案：现在是 rounds 数组里的 label（原来是一串 tw(_text) 字面量）
  const rounds = [...src.matchAll(/label: '第(\d)轮：mid=(\d+), arr\[(\d+)\]=(-?\d+) ([<>]) 20/g)]
    .map(m => ({ round: +m[1], mid: +m[2], idx: +m[3], v: +m[4], cmp: m[5] }));
  w('  演示里的逐轮文案（从 rounds 数据里读）：\n');
  rounds.forEach(r => w(`    第${r.round}轮 mid=${r.mid} arr[${r.idx}]=${r.v} ${r.cmp} 20\n`));
  w(`  屏上「查 20」的比较次数：${rounds.length}  真值：${r2.log.length}\n`);
  if (rounds.length !== r2.log.length) bad(`ch11「查 20」屏上 ${rounds.length} 次比较，真值 ${r2.log.length} 次`)
  else if (rounds.some((r, i) => r.mid !== r2.log[i].mid || r.v !== r2.log[i].v || r.cmp !== r2.log[i].cmp)) bad('ch11「查 20」的逐轮 mid / arr / 比较方向与真值不符');
  else ok(`ch11「查 20」${rounds.length} 次比较，逐轮 mid / arr / 方向全部与真值一致`);
  return { arr, r1, r2 };
}

function ch12() {
  const src = stripComments(read('ch12'));
  const arr = literal(src, 'initialArray');
  const r = heapSort(arr);
  w('\nch12 堆排序  初始数组: [' + arr.join(', ') + ']\n');
  w('  建堆后: [' + r.heaped.join(', ') + ']\n');
  w('  真值最终: [' + r.final.join(', ') + ']\n');
  // 演示里的第三次交换：只改颜色没改值
  const three = /\/\/ 第三次交换[\s\S]{0,400}?t \+= 1\.5;/.exec(src);
  if (three && !/prog\(/.test(three[0])) bad('ch12 第三次交换（5 ↔ 1）只改颜色，没有 prog() 改节点数值');
  else ok('ch12 第三次交换有改值');
  const done = src.match(/✓ 最大堆构建完成：\[([^\]]+)\]/);
  if (done) {
    const shownArr = done[1].split(',').map(s => Number(s.trim()));
    w(`  屏上「建堆完成」: [${shownArr.join(', ')}]  真值: [${r.heaped.join(', ')}]\n`);
    if (shownArr.join() !== r.heaped.join()) bad('ch12 建堆结果与真值不同');
    else ok('ch12 建堆结果正确');
  }
  return { heaped: r.heaped, final: r.final, extracts: r.extracts };
}

const only = process.argv.slice(2).filter(a => /^ch\d+$/.test(a));
const ALL = { ch05, ch07, ch08, ch09, ch11, ch12 };
for (const [id, fn] of Object.entries(ALL)) {
  if (only.length && !only.includes(id)) continue;
  fn();
}
w(`\n${fails ? `✗ 共 ${fails} 处与真值不符` : '✓ 六章演示数字与真值一致'}\n`);
process.exit(fails ? 1 : 0);
