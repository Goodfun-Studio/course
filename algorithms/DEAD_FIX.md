# DEAD_FIX —— ch39 / ch44 的「建了但从未显示」元素（73 → 0）

工具：`node algorithms/scripts/dead-elements.js ch39 ch44`（每 beat 采 10 个时刻，报 DOM 里仍在但从未超过 opacity 0.5 的元素）。

| 章 | 修前 | 修后 |
|---|---|---|
| ch39 二分图最大匹配（匈牙利算法） | 35（beat 11 个） | **0** |
| ch44 带权二分匹配（KM） | 38（beat 4 个） | **0** |

只改了这两章的 `index.html`。`lib/`、`narration.zh.json`、`audio/zh/timings.js`、mp3、beat 数量都没动。

---

## ch44（38 条 · 只做最小改动）

动手前先看历史：`git log --oneline -3 -- algorithms/ch44` → `0446cb2 / 922247f / 4203a8a`，是别人刚交付的章，因此**没有重写、没有碰 `DELIVERY_REPORT.md`、没有改任何旁白或时间点**。

### 根因：`board44()` 一次建 16 条边，每 beat 只用 4–8 条

```js
// 修前（ch44/index.html:101）
// 边先画，压在节点下面
for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
  const e = mk('line', { ... }, p);
  put(e, { o: 0 });                 // 全部建成 opacity 0
  b.edges[i + ',' + j] = e;
}
```

这 16 条线是「4 个工人 × 4 个任务」的完全二分图背景网格。但这章的画法是**只画等号边**（旁白原话：「图上只画等号边 = 相等子图 G_l」），于是每 beat 只有少数几条被 `edgeOn()` 淡入，剩下的一直是 `o:0`：

| beat | 建边 | 实际用上 | 从未显示 |
|---|---|---|---|
| init_demo | 16 | 4 | 10～12 |
| km_demo_round1 | 16 | 5 | 10～11 |
| km_demo_round2 | 16 | 6 | 9～10 |
| km_demo_round3 | 16 | 8 | 8 |

（工具报 37 条 `<line>`；另有 1–2 条因为 `i === j` 时包围盒高度 0 被判据里的 `h < 2` 过滤掉，没进榜单。）

### 修法：不改设计，改成「用到才建」

这些边本来就不该显示（画出来是一张与旁白矛盾的满格网格），所以**没有给它们补 `tw`**；但也不能删代码里的边概念——后面 beat 要用。改成惰性创建，图层仍压在节点与矩阵下面：

```js
// 边要压在节点/矩阵下面，所以图层先开一个空组占住 z 序；但线只在 edgeOn 真正用到时才建。
const edgeLayer = G(p);
const edgeOf = (i, j) => {
  const k = i + ',' + j;
  if (!b.edges[k]) { ... mk('line', {...}, edgeLayer); b.edges[k] = put(e, { o: 0 }); }
  return b.edges[k];
};
b.edgeOn  = (i, j, t, ...) => tw(edgeOf(i, j), { o: 1, ... }, t, .4);
b.edgeOff = (i, j, t) => { const e = b.edges[i + ',' + j]; if (e) tw(e, { o: .1, ... }, t, .35); };
```

`b.edges` 仍是同一个对象（缓存），`edgeOff` 加了存在性判断；唯一一处直接取用 `b.edges['1,0']` 的地方（round1 的「交错树」高亮）改成等价的 `b.edgeOn(1, 0, m('tree'), BLUE, 3.5)`。

**零视觉变化证据**：`init_demo@95%` 与 `km_demo_round1@95%` 修改前/后的整帧截图 **逐字节相同**（`cmp` 无差异）——因为这些元素本来就一个像素都没出现。

- `ch44/audit/dead/before-round1-graph.png` ↔ `after-round1-graph.png`（IDENTICAL）
- `ch44/audit/dead/before-init_demo-graph.png` ↔ `after-init_demo-graph.png`（IDENTICAL）

### 第 38 条：`A→1，B→2 已配好`（km_demo_round2）

它不在边那一类里：`statusLine(..., 0.6, ...)` 0.6 s 出现、3.42 s 就被下一句（`m('c_match')+0.5`）顶掉，窗口 2.8 s；而采样点是 `dur/10 ≈ 5.9 s`，所以榜上但**不是真的不显示**（我用逐帧探针确认过 0.6–3.4 s 之间它的 opacity 是 1）。

不过这一行的语义是「本轮起始状态」，整轮都成立，被 3 秒顶掉本来就偏短。改成常驻底注（内容、位置语义不变，只是不再被替换）：

```js
// 修前
statusLine(p, st, 'A→1，B→2 已配好', 0.6, DIM, 22);
// 修后
frameNote(p, 'A→1，B→2 已配好', 800, 856, 0.6, DIM, 21);
```

底注在 y=856（同 beat 里 round1 也用这个位置），与 y=812 的滚动状态行相距 44 px，`visual-audit --strict` 没有报 OVERLAP。见 `before-round2-status.png` / `after-round2-status.png`。

---

## ch39（35 条）

### 根因 A：`augment_round2` / `augment_round3` 的节点从来不发 `tw`（24 条）

`drawVertex()` 建出来就是 `o: 0`，等调用方淡入。第 1 轮（`augment_demo`）做了：

```js
const node = drawVertex(p, leftX, y, w, PRIMARY);
tw(node, { o: 1 }, m('workers'), 0.1 * i);     // ← round1 有
```

第 2、3 轮把这一行**漏掉了**：整段只有边、没有节点，6 个圆 6 个字母全黑。所以这两轮画面一直是「凭空浮着的连线」。

修法（按 round1 的写法补回来，未改任何位置/颜色/时间点语义）：

```js
const node = drawVertex(p, leftX, y, w, PRIMARY);
tw(node, { o: 1 }, 0, .3);      // 本轮是「当前状态快照」，与同一帧就画出来的边同步出现
```

用 `0` 而不是 `m('round2')`：这两轮的边是立即出现的（不带 opacity prog），若节点等到 `m('round2')`（leadIn 后 0.4 s）才淡入，开头会有 0.4 s「只有线没有点」的破帧。改成开局 0.3 s 内淡入，第一帧起就是完整的图。

**顺带修的图层顺序**（任务书里「若发现是图层顺序/被遮住，按实际情况修」）：`drawEdge()` 在节点之后创建，直接 append 会**盖在圆和字母上**（红线压在 A、B、1、2 的字母上）。节点一旦可见这个缺陷就立刻显形，所以在三轮 demo 里各加一行，把边挪到第一个节点之前：

```js
// 边是节点之后才建的，直接 append 会盖在圆和字母上；挪到第一个节点之前，压在节点下面。
[edgeA1, edgeA2, edgeB1, edgeC2, edgeC3].forEach(e => p.insertBefore(e, leftNodes[0].node));
```

（第 1 轮同样的压字是**修前就存在的**，一并顺手修正，否则三轮演示的观感不一致。）

### 根因 B：每个 beat 的最后一个 mark 恰好等于 `dur`，收尾字幕一帧都来不及出现（11 条）

`audio/zh/timings.js` 里每个 beat 的最后一个 mark 都精确等于该 beat 结束时刻：

| beat | 最后一个 mark | dur | 该 mark 对应的字幕 |
|---|---|---|---|
| intro | hungarian 31.13 | 31.13 | 匈牙利算法可以高效解决 |
| bipartite_def | perfect 28.61 | 28.61 | 完美匹配：所有顶点都被匹配 |
| alternating_path | core 31.92 | 31.92 | 增广路是算法的核心！ |
| augment_round2 | rearrange 35.23 | 35.23 | 通过重新分配，增加匹配数 |
| augment_round3 | perfect_matching 32.09 | 32.09 | → 完美匹配 |
| hungarian_algo | result 36.91 | 36.91 | matchU 和 matchV 记录最大匹配 |
| complexity | bookkeeping 33.29 | 33.29 | 记录匹配关系和访问标记 |
| applications | driver_passenger 32.35 | 32.35 | 司机和乘客的匹配 |
| variants | online_algorithms 32.09 | 32.09 | → 在线算法研究领域 |
| implementation | max_matching 58.03 | 58.03 | print(result)  # 3 |
| summary | master 39.38 | 39.38 | 掌握它，就掌握了二分图匹配的核心 |

`tw(el, {o:1}, m('xxx'))` 的 `t0` 就等于 beat 结束时刻，淡入发生在 beat 之外——观众看不到，`dead-elements` 每个 beat 报的正是这一条。

修法：**不删字、不改旁白、不改 timings**，只把落点前移到旁白结束前 2 秒（这句话本身就在结尾那一两秒里讲，提前落点正好和它同步）：

```js
const LAST_LEAD = 2;
const closing = (m, dur, key) => Math.min(m(key), dur - LAST_LEAD);
...
tw(algoLabel, { o: 1 }, closing(m, dur, 'hungarian'));
```

`closing` 只在 mark 落进 `dur - 2` 之后时才生效，其余行完全按原 mark 走（`implementation` 的代码逐行循环统一改成 `closing(m, dur, mark)`，只有最后一行被夹到 `dur - 2`）。11 处都是**同一类**问题，所以用同一个 helper 而不是 11 个魔法数字。

前后对照：`ch39/audit/dead/before-summary-closing.png`（缺「掌握它，就掌握了二分图匹配的核心」）↔ `after-summary-closing.png`（出现）。
节点前后对照：`before-round2-nodes.png`（只剩连线）↔ `after-round2-nodes.png` / `after-round3-nodes.png`（A B C / 1 2 3 六个节点出现，且边压在节点下面）。
`before-impl-lastline.png` ↔ `after-impl-lastline.png`（代码最后一行 `print(result)  # 3`）。

### 说明：这次没有删除任何元素

一个都没删。ch44 的边是**改成用到才建**（设计上本来就不该显示，但后面的 beat 要用，所以只推迟创建）；ch39 的 24 个节点是**补一条被漏掉的 `tw`**，11 条字幕是**把落点前移**。没有任何「为了归零」而下掉的东西。

---

## 门禁（原文）

```
$ node algorithms/scripts/dead-elements.js ch39 ch44
ch39  ✓  从未显示的元素   0  涉及 beat 0
ch44  ✓  从未显示的元素   0  涉及 beat 0

合计 0 个从未显示的元素；有问题章节 0 个

$ node algorithms/scripts/visual-audit.js --strict ch39 ch44
ch39  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch44  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个

$ node algorithms/scripts/contrast-audit.js ch39 ch44
ch44    2 条  最差 1.06  #ff6b6b on #8fa3b0@1.00→#8fa3b0  「失败：算 d，调顶标」 @theorem

对比度 <2 的章节: 1/2

$ node verify_ch.js ch39
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无

$ node verify_ch.js ch44
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

完整输出见 `algorithms/audit-dead/gates.txt`。

### contract 第 3 条要单独说明

`contrast-audit`：**ch39 = 0**（上一轮从 1.34 提到 12.01 的那段代码没被碰，仍然是 0）。

**ch44 的这 2 条是修前就有的，不是我带回来的**。用 `git stash` 把 ch44 退回 HEAD 后跑同一条命令，输出逐字相同：

```
$ git stash push -q algorithms/ch44/index.html algorithms/ch39/index.html
$ node algorithms/scripts/contrast-audit.js ch44 ch39
ch44    2 条  最差 1.06  #ff6b6b on #8fa3b0@1.00→#8fa3b0  「失败：算 d，调顶标」 @theorem
对比度 <2 的章节: 1/2
      （ch39 未上榜 = 0）
$ git stash pop
```

按「ch44 是别人刚交付的章，只做最小改动」的约定，我没有顺手改它的配色；这条红色 chip 落在灰色底上（`#ff6b6b` on `#8fa3b0`，1.06）出现在 `@theorem` beat 的「策略」chips 里，建议交给 ch44 的交付方或下一轮 contrast 专项处理。

## 复现

```bash
cd ~/course
node algorithms/scripts/dead-elements.js ch39 ch44      # 0 / 0
node algorithms/scripts/visual-audit.js --strict ch39 ch44
node algorithms/scripts/contrast-audit.js ch39 ch44
node verify_ch.js ch39 ; node verify_ch.js ch44
```

「修前」截图是这样复现的（当时的 `_before.html` 用完已删除）：

```bash
git show HEAD:algorithms/ch39/index.html > algorithms/ch39/_before.html   # 同理 ch44
# 用 Playwright 打开 file://…/_before.html，P.playing=false; P.i=<beat>; P.t=dur*pct; evalTo(P.t) 后截图
```
