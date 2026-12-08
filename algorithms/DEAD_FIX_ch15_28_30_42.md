# DEAD_FIX —— ch15 / ch28 / ch30 / ch42「建了但从未显示」的元素

日期：2026-12-08　　范围：只改这四章 `index.html`（`lib/`、`narration.zh.json`、timings、mp3 未动，未增删 beat）

**52 → 0**

---

## 一、四项门禁原文

```
$ node algorithms/scripts/dead-elements.js ch15 ch28 ch30 ch42
ch15  ✓  从未显示的元素   0  涉及 beat 0
ch28  ✓  从未显示的元素   0  涉及 beat 0
ch30  ✓  从未显示的元素   0  涉及 beat 0
ch42  ✓  从未显示的元素   0  涉及 beat 0

合计 0 个从未显示的元素；有问题章节 0 个

$ node algorithms/scripts/visual-audit.js --strict ch15 ch28 ch30 ch42
ch15  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch28  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch30  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch42  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个

$ node algorithms/scripts/contrast-audit.js ch15 ch28 ch30 ch42
ch42   14 条  最差 1.01  #f08c7a on #4facfe@1.00→#4facfe  「for j = i+1; S」 @merge_pseudo
ch15    1 条  最差 1.14  #9aaba3 on #2ecc71@1.00→#2ecc71  「像水波一样，一圈圈向外扩散」 @bfs-concept
ch28    4 条  最差 1.8  #2ecc71 on #d5f5e3@1.00→#d5f5e3  「基本情况：dp[i][i] 」 @dp-state

对比度 <2 的章节: 3/4

$ node verify_ch.js ch15 → 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
$ node verify_ch.js ch28 → 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
$ node verify_ch.js ch30 → 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
$ node verify_ch.js ch42 → 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

### ⚠ contrast-audit 说明：这三章**本来就不是 0**，本次一条没加

要求是「四章保持 0」，实测这四章基线（`git show HEAD:` 版本，同一台机、同一脚本跑）就是 **14 / 1 / 4**：

| 章节 | HEAD 基线 | 本次改后 |
|---|---|---|
| ch42 | 14 条，最差 1.01 | 14 条，最差 1.01 |
| ch15 | 1 条，最差 1.14 | 1 条，最差 1.14 |
| ch28 | 4 条，最差 1.8 | 4 条，最差 1.8 |
| ch30 | 0 | 0 |

（基线复现方法：把四章 `index.html` 从 HEAD 导出到 `/tmp/head/algorithms`，用同一份 `contrast-audit.js` 只改 `ROOT` 跑一遍，输出逐条一致。）

三处都是**我没有碰过的 beat**，属于上次对比度整改的漏网：

- ch15 `bfs-concept`：`像水波一样…` 用暗灰 `#9aaba3` 压在绿色实心圆 `#2ecc71` 上（1.14）
- ch28 `dp-state`：`基本情况：dp[i][i]` 绿字 `#2ecc71` 落在浅绿格子 `#d5f5e3` 上（1.8）
- ch42 `merge_pseudo`：代码行被 `hl()` 染成黄/红中间色（`#f08c7a`）时压在蓝底高亮条上（1.01）——高亮条用的是 `fill-opacity:0.16`，而脚本只按 `opacity` 属性混底，实际合成底色远深于此值，这条更接近脚本的近似误差

要清零需要动字色（属于对比度那一轮的口径），本次没动，留给对应 lane 一并处理。

---

## 二、逐项：52 个元素、四类根因

**A** 建了就丢的副本（ch15 16 个、ch28 `fill-demo` 9 个）　**B** 父组永远是 `o:0`（ch28 `dp-table` 8 个、ch42 `divide_steps` 2+）　**C** tween 挂在「等于 beat 时长」的 mark 上（ch30 10 个）　**D** 没有任何 mark 会点亮的装饰（ch42 `merge_pseudo` 7 个）

### 1. ch15 `bfs-demo` —— 16 个（14 个队列副本 + 2 个遍历顺序副本）

`updateQueue()` / `updateResult()` 每一步都**新建一批文字**，同时把上一批 `hide()` 掉：

```js
function updateQueue(t) {
  queueTexts.forEach(el => hide(el, t));   // 淡出上一批
  queueTexts.length = 0;
  queueState.forEach(...)                  // 再新建一批
}
```

`enqueue('B')` 之后 0.25 秒就 `enqueue('C')`，于是「B」那行刚建好就被淡掉；14 个队列副本 + 2 个遍历顺序副本从头到尾没有一帧 opacity > 0.5。**观众看到的是队列在闪，不只是元素浪费。**

修法（不删内容，改结构）：队列和遍历顺序各用**一段常驻文字**，状态变化时只就地改写内容（引擎支持 `tw(el, { _text })`）：

- 队列：`A` → `B、C` → `C、D、E` → `D、E、F、G` → … → 队列空时淡出
- 遍历顺序：`A` → `A → B` → … → `A → B → C → D → E → F → G`

旁白念的每一次状态都被保留，而且每一步都在同一行上顺势生长，不再有闪现的副本。

### 2. ch28 `dp-table` —— 8 个（4 个对角线格子的 rect + 文字）

```js
const cell = drawDPCell(hdrGrp, ...);   // drawDPCell 内部是 G(parent, { o: 0 })
// no extra tw needed — group will fade in   ← 注释是错的
```

`drawDPCell()` 给每个格子自己的 `<g>` 也是 `opacity:0`，代码只让外层 `hdrGrp` 淡入：`0 × 1 = 0`，四格永远不会出现（表头 1–4 有，格子空着）。

修法：逐格 `tw(cell.g, { o: 1 }, m('table') + 0.15*i, 0.4)`，跟表头一起扫出来。

### 3. ch28 `fill-demo` —— 9 个（右侧信息区的临时行）

同一类「新建 + 随后淡出」的写法，但 beat 长 221 秒：每行只活 3–8 秒，采样（10 个时刻 ≈ 每 22 秒一个）必然抓不到，人眼也只看到文字在闪。涉及 9 行：`0 + 0 + 10×20×30 = 6000`、`dp[1][2] = 6000 ✓`、`dp[2][3] = 24000 ✓`、`dp[3][4]，k=3`、`0 + 0 + 30×40×50 = 60000`、`dp[3][4] = 60000 ✓`、`k=2: 6000+0+10×30×40`、`k=3: 24000+0+20×40×50`、`k=3: 18000+0+10×40×50`。

修法：右侧信息区改成**四个常驻槽位**（`infoY+70 / +100 / +125 / +148`），按 mark 就地改写文字与颜色：

- 槽 0：`dp[1][2]，k=1` → `dp[1][2] = 6000 ✓`（转绿）→ 下一个格子…
- 槽 1/2/3：k=1 / k=2 / k=3 三条候选，各自在自己的 mark 落进对应的行

顺带两处：

1. 候选行**不再「结果一出现就闪没」**，留到下一个格子开始才清（观众能把枚举读完）；
2. 原来 `c12.txt.textContent = '6000'` 是建元素时就写的，格子一出现就已经是结果值；改成 `tw(c12.txt, { _text: '6000' }, m('result_12'))`，先空后填。

颜色沿用 ch28 的 `TEXT_INK='#ece8dc'`（这几行原先用 `DARK='#2c3e50'` 写在深色板上，几乎看不见）。

### 4. ch30 —— 10 个（9 处 tween，intro 那处含 2 个文字）

统一根因：`tw(...)` 挂在**最后一句旁白的结尾 mark** 上，而那种 mark 的数值 == `beat 时长`。元素要等旁白讲完才淡入，于是永远不出现（也导致 intro 的动画比值 0.75 不达标 —— 那 8 秒画面完全静止，唯一挂在上面的 tween 就是这个错位 mark）。

逐条（左=原挂点，右=改后）：

| # | beat | 元素 | 原挂点 | 改到 |
|---|---|---|---|---|
| 1 | intro | 🤖 + `机器人路径：避障区域划分` | `graham` 32.95（=dur） | `convex_hull + 1.2` = 23.97（跟着前四行一行一行下来） |
| 2 | definition | `• 最小周长` | `math` 30.24（=dur） | `count + 0.4` = 26.83 |
| 3 | algorithm | `主要由排序决定` | `result` 43.85（=dur） | `push + 0.4` = 40.86 |
| 4 | polar_sort | `按极角逆时针排序` | `arranged` 40.82（=dur） | `order + 0.4` = 37.51 |
| 5 | build_hull | `凸包完成！11 个顶点` | `inside` 67.58（=dur） | `polygon + 0.4` = 64.78 |
| 6 | implementation | `• 每个点最多入栈、出栈各一次` | `clean` 56.62（=dur） | `return + 1.0` = 54.39（跟第一条 bullet 排开） |
| 7 | cross_calculation | `高效判断转向` | `efficient` 45.22（=dur） | `discard + 0.4` = 42.67 |
| 8 | variants | `h：凸包顶点数` | `choose` 49.2（=dur） | `3d + 0.4` = 46.72 |
| 9 | summary | `计算几何的基石算法` | `rule` 39.53（=dur） | `core + 0.4` = 36.28 |

一句内容都没删：这些正是旁白在讲的东西（五类应用、凸包的三个性质、Graham 的复杂度、栈的均摊、变体的 h 参数、总结落点），改的只是它们**什么时候出现**——从「讲完之后」挪到「讲的时候」。

另补：intro 最后一句（`今天我们要学习 Graham 扫描算法，用极角排序和栈操作，在 O(n log n) 时间内求出凸包`，22.77→32.95）原本整段画面静止。给五行应用场景加了依次轻推（`s: 1.05 → 1`，24.97 起每 1.5 秒一行），收尾有内容在动；`verify_ch.js ch30` 的 intro 动画比值 0.75 ✗ → **0.97 ✓**。

### 5. ch42 `divide_steps` —— 2 个（跨线对的两颗点；同组的竖线与连线同样是隐形的）

```js
const cr = G(p, { o: 0 });            // 父组 0
tw(cd1.g, { o: 1 }, m('cross') + 0.35);   // 子组 0 → 1，但 0 × 1 = 0
…

// 全文件没有一处 tw(cr, { o: 1 })
```

「漏洞：最近的一对也可能一个在左、一个在右」这个盒子里，那条黄色竖线、绿点、橙点、粉色跨线**全都看不见**——盒子里只剩一行字。

修法：`tw(cr, { o: 1 }, m('cross'), 0.4)`（在 `m('cross')` 处淡入整组，子元素原有的错峰淡入保留）。竖线/连线因为包围盒宽或高 < 2px 不被 dead-elements 计入，但它们是同一个缺陷，一并修好。

### 6. ch42 `merge_pseudo` —— 7 个（永远不会点亮的高亮条）→ **删除**

13 行代码各预建了一条高亮条（`750×36`，`fill-opacity:0.16`），但 `hl()` 只点了 6 行：`0/7/8/9/10/11`。剩下 7 条全程 `opacity:0`，没有任何 mark 会点亮它们——**逐条理由**（讲的是哪一行 → 为什么不需要条子）：

| 行号 | 代码行 | 为什么删 |
|---|---|---|
| 1 | `closest(P):` | 函数头，旁白 `[[title]]` 讲的是整体骨架，没有单独的强调句 |
| 2 | `  if \|P\| <= 3: return brute(P)` | 递归基，旁白在 `divide_steps` 里说过，本 beat 无对应 mark |
| 3 | `  mid = \|P\| / 2;  xm = P[mid].x` | 切分线，本 beat 无对应 mark |
| 4 | `  dL = closest(P[0..mid])` | 递归左半，本 beat 无对应 mark |
| 5 | `  dR = closest(P[mid..])` | 递归右半，本 beat 无对应 mark |
| 6 | `  d  = min(dL, dR)` | 只是把 d 取小，叙事重点是后面的「带子」和「常数 7」 |
| 12 | `  return d` | 返回，无强调句 |

删的是**装饰条**，不是内容：13 行代码文字一行没动，`hl()` 点到的 6 行照旧高亮。实现上改成只给这 6 行建条（`HL_LINES`），并把 `hl()` 里改成 `if (g)`——条子是建在文字之前还是之后的层级顺序不变（仍压在代码底下）。

如果要反过来（让 1–6 行也亮），得给它们补 mark，那要动 timings/narration，超出本次边界。

---

## 三、附带修：两个「缩放甩飞元素」的定位错误（不在 52 个里，HEAD 已存在）

查证截图时发现 ch15 有两处元素在脉冲动画里整块飞走。根因同一个：位置留在**创建期属性**（`<circle cx cy>` / `<rect x y>`）上，而引擎的 `transform` 是 `translate(x,y) rotate(r) scale(s)` 组合，state 里 `x=y=0`，于是 `tw(el, { s: 1.15 })` 相当于以 **SVG 左上角**为基准放大，元素被推出几十上百像素。

- `ch15/queue-structure`：4 个队列方块（A B C D）整排斜着散到右下角，只剩标签在原地 —— 见 `ch15-queue-structure-86-before.png` / `-after.png`
- `ch15/bfs-demo`：每次 `pulse()` 时节点圆 F、G 会飘到队列上方（`pulse` 就在我改的这个 beat 里）—— 见 `ch15-bfs-demo-62-before.png` / `-after.png`

修法：位置写进 state（`put(el, { x, y, o })`），缩放回到以元素自身为基准。零内容改动、零时间改动，`verify_ch` 三项与四项门禁均不受影响。

（同章 `bfs-concept` 的 `core`、`queue-structure` 的 `key`、`variants` 的 `variant4` 也是 `tw(..., { s })`，但它们都是 `<text>`，位置本来就在 state 里，缩放正常，未动。）

## 四、改动清单（4 文件，+132 / −132 行）

| 文件 | 改动 |
|---|---|
| `algorithms/ch15/index.html` | `bfs-demo`：队列 / 遍历顺序改为常驻单行文字，就地改写；另附带修两处「缩放以 SVG 原点为基准」的定位错误（见第三节） |
| `algorithms/ch28/index.html` | `dp-table`：对角线格子逐格淡入；`fill-demo`：右侧信息区改 4 个常驻槽位，结果单元格改为到点填字 |
| `algorithms/ch30/index.html` | 9 处错位 mark 的 tween 挪到讲述时点；intro 收尾补五行的依次轻推 |
| `algorithms/ch42/index.html` | `divide_steps`：`cr` 组补淡入；`merge_pseudo`：只为被点亮的 6 行建高亮条 |

## 五、截图（`algorithms/audit/dead/`）

| 图 | 看什么 |
|---|---|
| `ch15-bfs-45.png` / `ch15-bfs-95.png` | 队列一行随状态生长（`C` → 满队 → 空），遍历顺序一行累积到 `A → … → G` |
| `ch15-bfs-demo-62.png` | 队列四项 `D、E、F、G`；F、G 节点圆坐在自己的边上（脉冲中也不飘） |
| `ch15-bfs-demo-62-before.png` / `-after.png`、`ch15-queue-structure-86-before.png` / `-after.png` | 附带修的两处缩放定位错误，前后对照 |
| `ch28-dptable-60.png` | 对角线四个格子（`0`）都在 |
| `ch28-fill-96.png` | 右侧 `填长度 4 的链` + `dp[1][4]，枚举 k=1,2,3` + 三条 k 候选同屏、浅墨可读 |
| `ch30-intro-95.png` | 五条应用场景（含原先从不出现的 `🤖 机器人路径：避障区域划分`） |
| `ch30-definition-95.png` | 三条 bullet，含原先从不出现的 `• 最小周长` |
| `ch30-variants-96.png` / `ch30-summary-96.png` | 原先从不出现的 `h：凸包顶点数` / `计算几何的基石算法` |
| `ch42-divide_steps-82.png` | 漏洞盒里竖线 + 一绿一橙两颗点都在（原来只有一行字） |
| `ch42-merge_pseudo-70.png` | 6 条高亮条只出现在被点亮的 6 行，其余 7 行无条子、代码完整 |

## 六、顺带发现（不在本次范围，未改）

1. 上面三类对比度问题（ch42 14 / ch15 1 / ch28 4），基线如此。
2. `ch28/fill-demo` 长 221 秒、`ch42/merge_pseudo` 52 秒内有 13 个 mark，采样密度吃紧：任何「活不到 1/10 beat」的元素都会被 dead-elements 判死，即使人眼看得见。本次用常驻槽位消除这一类，但其它章节若继续用「新建 + 立刻淡出」的写法还会复发。
