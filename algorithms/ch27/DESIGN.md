# Ch27: A* 启发式搜索 — 设计方案

> 依据实际交付内容整理（12 beats / 719.3 s / 12.0 分钟），非事先设想。
> 数据来源：`window.BEATS` + `window.TIMINGS` 运行时读取（Playwright），旁白取自 `narration.zh.json`。

## 章节概览

| 项 | 值 |
|---|---|
| 章节 ID | ch27 |
| 主题 | A* 启发式搜索：`f(n) = g(n) + h(n)`、可接纳性与最优性 |
| beat 数 | **12** |
| 总时长 | **719.3 s ≈ 12.0 分钟**（`TIMINGS` 各 beat `dur` 求和） |
| `CHAPTER.minutes` | 13（与实际 12.0 分钟差约 8%，见「已知问题」） |
| marks 总数 | **145** |
| 音频 | 12 个 mp3，`ffprobe` 合计 **719.3 s**，与 `TIMINGS` **逐 beat 一致** |
| 时间轴 | mark 驱动；marks 为非整数 → 音频 WordBoundary 词级时间戳 |
| 前置章节 | ch26 树状数组（无关）、上游是图的遍历主线（ch23 图算法） |
| 后续章节 | ch29 双向 BFS（同为「减少搜索空间」的另一条路，`optimization` beat 里点名） |

**教学主线**：BFS/Dijkstra 都「朝所有方向均匀扩展」，因为它们只用已经付出的代价。
A* 引入一个**估计剩余代价**的启发函数 `h(n)`，把搜索方向掰向目标；
只要 `h` **不高估**（可接纳），找到的仍是最短路径。
全章围绕一句：**用「猜」换速度，但猜必须保守**。

## 时间轴约定

- `TIMINGS` 的 `dur` 与 `marks` 都是小数（`astar-demo.start = 48.1`、`efficient = 120.26`），
  12 个 beat 的 `dur` 与 `ffprobe` 实测**逐 beat 相等**。
- 动画写成 `tw(el, to, m('mark'), dur)`。**第 3 位是开始时刻、第 4 位是时长** ——
  本章曾把两者写反（`tw(result, {o:1}, 0.5, m('efficient'))`），后果是「找到最短路径！」
  从 0.5 s 起就挂在屏幕上整整 120 秒；同批 ch23 共 **89 处**同类写反。
- `astar-demo` 的搜索过程是**在两个 mark 之间线性插值**，不是逐 mark 驱动：

```js
const t0 = m('start'), t1 = m('approach');                  // 48.10 → 102.52
const nodeTime = t0 + (idx / (searchPath.length - 1)) * (t1 - t0);   // 19 个节点均分
```

  `keyTimes`（17 个旁白关键点）在源码里被算出来但**从未使用**，是早期「一个 mark 一步」方案的残留。
- `efficient` 这个 mark 等于 `dur`（120.26 = 120.26），挂在上面的元素永远到不了可见阈值 ——
  本章用「`m('efficient') − 8 / − 2 / − 0.5` 三次呼吸」把收尾撑到最后，而不是硬挂终点标记。

**验收（标准 B）实测**：`verify_ch.js ch27` 比值 **1.00–1.11**、覆盖 **0.821–1.000**，
比值不达标 0 / 覆盖不达标 0 / demo 无变色 0（`astar-demo` 变色 **73** 次）/ JS 错误无。

**2026-12-10 接线更新**：本轮把 `marks-audit` 报出的 **40 个未接线 mark** 全部挂上真实词界，
覆盖 `intro`/`bfs-limitation`/`heuristic`/`astar-demo`/`manhattan`/`admissible`/`implementation`/
`dijkstra`/`applications`/`optimization`/`comparison-table`/`finish` 十二个 beat。手法约定：

- 标题类 mark（astar/what/demo/key/comparison/wide/optimization/powerful）→ `pulse(title, m(k), 1.05)`。
- `heuristic`/`admissible` 用 `_text` 就地换字的常驻注脚（hintNote / midNote），避免临时标签。
- `implementation` 逐行代码脉动：enqueue / closedSet.add / continue 三行。
- `comparison-table` 逐列扫动（`sweep(col, t0)` 依次脉动该列 4 个数据格）。
- `astar-demo` 的 `end` 脉动终点格子；搜索过程仍保持 mark 间线性插值，未动。
- **不重新生成音频、不跑 `generate_timings.py`**。

接线后七项门禁全过：marks-audit 本章消失、ship-check 10/10、verify_ch 0/0/0 无 JS 错误、
visual-audit --strict 全 0、dead-elements 0、contrast-audit 0、tween-args 0。

## Beat 结构

| UI页码 | beat# | ID | 标题 | dur | marks | 核心内容 |
|---|---|---|---|---|---|---|
| 1/12 | 0 | `intro` | 问题引入 | 42.96 s | 8 | 游戏寻路、导航、机器人；盲目搜索 vs 知道目标 |
| 2/12 | 1 | `bfs-limitation` | BFS 的局限 | 47.86 s | 10 | 水波式四向扩展，终点在右下却还要搜左上 |
| 3/12 | 2 | `heuristic` | 启发式搜索 | 58.54 s | 11 | 经验规则、优先队列、`f = g + h` |
| 4/12 | 3 | `astar-demo` | ⭐ A* 搜索动画 | 120.26 s | 25 | 8×8 网格 19 个节点扩展 + 14 点最优路径回溯 |
| 5/12 | 4 | `manhattan` | 曼哈顿距离 | 53.35 s | 11 | `|Δx| + |Δy|`；(1,1)→(4,5) = 7；欧氏距离的场合 |
| 6/12 | 5 | `admissible` | 可接纳性 | 65.14 s | 12 | `h ≤ 真实代价` ⇒ 最优；高估会延迟好节点 |
| 7/12 | 6 | `implementation` | 算法实现 | 83.9 s | 19 | 优先队列 + visited + 父指针；取 f 最小、回溯 |
| 8/12 | 7 | `dijkstra` | A* vs Dijkstra | 48.43 s | 9 | Dijkstra 只用 g；`h ≡ 0` 时 A* 退化成 Dijkstra |
| 9/12 | 8 | `applications` | 应用场景 | 48.29 s | 10 | 游戏 AI、GPS、机器人/自动驾驶、网络路由、拼图 |
| 10/12 | 9 | `optimization` | 算法优化 | 51.77 s | 12 | JPS 跳点、双向 A*、分层 A*、权重 A* |
| 11/12 | 10 | `comparison-table` | 算法对比 | 46.32 s | 9 | BFS / Dijkstra / A* / 贪心最佳优先 四列对照 |
| 12/12 | 11 | `finish` | 总结 | 52.51 s | 9 | `f = g + h` + 可接纳性 + 常用启发函数 |

结构是「**动机 → 反例（BFS 的浪费）→ 公式 → 完整演示 → 启发函数设计 → 最优性条件 → 实现 → 对比 → 应用 → 优化**」。
核心演示放在第 4 位（120 s，占全章 16.7%），即「公式刚讲完就立刻看见」，而不是留到最后。

## 核心动画：`astar-demo`（第 4 个，UI 4/12）

### 图形结构

8×8 网格（格 50 px），起点左上、终点右下，中间一道折线障碍墙把最优路径挤成「先下、再右」的 L 形：

```
   x=120 + col*50, y=100 + row*50
        col0  col1  col2  col3  col4  col5  col6  col7
 row0  [S ]  ·     ·     ·     ·     ·     ·     ·
 row1   ·    ·     ·     ·     ·     ·     ·     ·
 row2   ·    ·    ██    ██    ██     ·     ·     ·
 row3   ·    ·     ·     ·    ██     ·     ·     ·
 row4   ·    ·     ·     ·    ██     ·     ·     ·
 row5   ·    ·    ██    ██    ██     ·     ·     ·
 row6   ·    ·     ·     ·     ·     ·     ·     ·
 row7   ·    ·     ·     ·     ·     ·     ·    [T ]

   图例（x=560 起，6 项，行距 40）：起点绿 / 终点红 / 障碍灰 / 已访问蓝 / 待访问黄 / 最优路径橙
   每格右上角小字：g / h / f（10 px，深墨 INK_ON_GRID 压在浅灰格上）
```

- `drawGrid(p, x, y, rows, cols, cellSize, obstacles)` → 二维 `grid[row][col]`，
  每格是 `{cell, rect, x, y}`；`drawCell()` 画格子本体（浅灰 `GRID_COLOR` 底 + 深色描边）。
- `drawNodeValues(p, x, y, g, h, f)` → 一组 `g:` / `h:` / `f:` 小字，**只在该节点开始扩展时出现**。
- `manhattanDistance(r1, c1, r2, c2)` 供 `h` 值使用（本 beat 的 h 全部按 (7,7) 算好写死在表里）。

### 动画要素

| 环节 | mark | 时刻 | 画面动作 |
|---|---|---|---|
| 网格 | `m('grid')` | 9.96 | 64 个格子逐个淡入（0.3 s 补间，t0 全同 → 整片出现） |
| 起点 | `m('grid')` | 9.96 | (0,0) 变绿 `START_COLOR` |
| 障碍 + 终点 | `m('obstacles')` | 14.33 | 8 个障碍格变灰；(7,7) 变红 `END_COLOR` |
| 图例 | `m('queue')` | 18.95 | 右侧 6 项图例整块淡入 |
| 值释义 | `values` / `g_value` / `h_value` / `f_value` | 24.29–40.09 | 「每格显示 g/h/f」逐条解释（文字） |
| 扩展 19 个节点 | `m('start')` → `m('approach')` | 48.10 → 102.52 | 每个节点：先变**黄**（待访问，0.15 s）→ 写字 `g/h/f` → +0.2 s 后变**蓝**（已访问） |
| 回溯路径 | `m('backtrack')` → `m('efficient')` | 110.78 → 120.26 | 14 个路径格按 9.48 s 均分变橙 `PATH_COLOR` |
| 结论 | `m('backtrack')` + 0 | 110.78 | 「找到最短路径！」（**原写法 `tw(result,{o:1}, 0.5, m('efficient'))` 把时刻和时长写反，导致它从 0.5 s 挂到全片结束**） |
| 收尾呼吸 | `path+2` / `efficient−8` / `efficient−2` / `efficient−0.5` | 115.7 起 | 「高效找到最优路径」`o:1 → 0.85 → 1`，字号 24 → 26 → 24 |

**同步要点**：黄→蓝必须成对且间隔 0.2 s —— 黄是「进了优先队列」，蓝是「被取出扩展」，
这两步的区别正是「待访问 / 已访问」两个图例项的语义；19 个节点的顺序都按 `searchPath` 表里
`g` 递增排列，所以画面上看起来是**贴着障碍墙往右下推进**，而不是均匀铺满整个网格。

### 规格

- `tw()` 调用数：**15 处**写在源码里（beat 源码 153 行），但其中两条在 `forEach` 里各执行 19 次、
  一条执行 14 次 → 实际补间数约 **70**（`verify_ch` 报 `astar-demo` 变色 73 次，量级一致）
- 颜色：绿 `START_COLOR` / 红 `END_COLOR` / 灰 `OBSTACLE_COLOR` / 蓝 `VISITED_COLOR` /
  黄 `OPEN_COLOR` / 橙 `PATH_COLOR`；格子文字用 `INK_ON_GRID #2c3e50`（浅灰格上）
- 几何：格 50×50、8×8 占 400×400（`x 120–520, y 100–500`）；`g/h/f` 小字 10 px 在格右上

## 各 beat 内容要点

| beat | 讲什么 | 画面重点 |
|---|---|---|
| `intro` | 游戏角色寻路、导航、机器人规划；盲目 vs 知道目标 | 四张场景卡 + 「朝目标方向优先」 |
| `bfs-limitation` | BFS 水波式四向均匀扩散，终点在右下还要搜左上 | 一张小网格上等距波前扩散；箭头 `→` 与右侧文字留 30 px 间距 |
| `heuristic` | 启发式 = 经验规则；优先队列；`f = g + h` 三项含义 | `f/g/h` 三段公式依次出现 |
| `astar-demo` | 8×8 网格完整搜索 + 回溯（见上「核心动画」） | 网格 + 图例 + 每格 g/h/f |
| `manhattan` | `|Δx|+|Δy|`；不能斜走；(1,1)→(4,5)=7；可斜走用欧氏 | 两格之间画折线路径并标注 3+4 |
| `admissible` | `h ≤ 真实代价` ⇒ 最优；高估会延迟好节点 | 真实距离 5 / 估计 10 的反例，f 值偏大导致排到后面 |
| `implementation` | 优先队列按 f 排序 + visited 集合 + (g,h,f,parent)；取最小、回溯 | 主循环伪代码逐行，`m('found')` 标出「是终点就回溯」 |
| `dijkstra` | Dijkstra 只用 g；A* 多了 h；`h ≡ 0` 时两者等价 | 两条扩展区域的对比（Dijkstra 铺满圆 vs A* 的锥形） |
| `applications` | 游戏 AI、GPS（h 用直线距离，g 含路况）、机器人、网络路由、拼图 | 五张卡 |
| `optimization` | JPS 跳点（跳过对称路径，10× 提速）、双向 A*、分层 A*、权重 A* | 四条技巧，`m('bidirectional')` 点名「双向搜索」 |
| `comparison-table` | BFS / Dijkstra / A* / 贪心最佳优先：完整性、最优性、效率、适用场景 | 四列对照表，`m('choose')` 给选型规则 |
| `finish` | `f = g + h`、可接纳性、常用启发函数、应用 | 四段要点 + 收束句 |

## 已知问题

### 已修（本轮 QA 中真实修过）

| 状态 | 问题 | 处理 |
|---|---|---|
| ✅ | **`tw()` 的 `t0`/`dur` 写反**：`tw(result, {o:1}, 0.5, m('efficient'))` —— 时刻写成 0.5、时长写成 120.26，于是「找到最短路径！」从 0.5 秒起就挂在屏幕上整个演示期间；若按原意挂 `m('efficient')`（= `dur`）则永远不可见 | 改为 `tw(result, {o:1}, m('backtrack'), 0.5)`，落在旁白「从终点回溯父节点，就能得到最短路径」那一刻。同批 ch23 共 89 处同类写反一并修掉，`tween-args.js` 复查无残留 |
| ✅ | **对比度 84 处**（`ch27/CONTRAST_FIX.md` 口径；`ch27/DEAD_FIX.md` 记的另一轮是 21 处，属同一缺陷的不同计数轮次），最差 1.34（`#2c3e50` on `#1d2b27`） | 本章的 `TEXT_COLOR` 只用于文字 fill（没拿它当形状色），直接把常量翻成 chalk `#ece8dc`；深墨只保留在真正压在浅灰格子上的两处：`drawNodeValues` 的 g/h/f 小字、`comparison-table` 的数据格。格子描边仍是深色（画在浅灰格上） |
| ✅ | `bfs-limitation` 的箭头 `→` 与右侧文字同一行横向交叠 11 px（`--strict` 命中） | 文字起点 `x 500 → 530`（箭头最右 ≈500，留 30 px），字号与文案不变 |
| ✅ | **4 个「建了但从未显示」的元素** | 与上一条同源：`result` 挂在 `dur` 上（永不显示），另有三处标题/说明改为进 beat 即亮 |

修后门禁：`dead-elements` 4 → **0** / `contrast-audit` 84 → **0** 条（本章 + ch24 合并一轮）/
`visual-audit --strict` OVERLAP 0 OUTSIDE 0 ORIGIN 0 EMPTY 0 / `tween-args` 无写反 /
`verify_ch` 12 beat 全合格。

### 未修（缺陷）

| 状态 | 问题 | 说明 |
|---|---|---|
| ⚠️ | `astar-demo` 里 `keyTimes`（17 个旁白关键点）**算出来但从未使用** | 实际用的是「`m('start')` → `m('approach')` 线性插值 19 等分」。后果是「黄→蓝」的节奏与旁白讲的 `pop/visited/expand/calc_g/calc_h/add_queue` 六句**没有任何对应关系**：那 6 个 mark（52.96–76.53）落在插值区间里被忽略 |
| ⚠️ | `CHAPTER.minutes = 13`，实际 719.3 s = **12.0 分钟** | 目录页/进度条按它估时；差 8%，改动影响站点文案 |
| ⚠️ | 版面偏左：网格占 `x∈[120,520]`，图例 `x=560`，标题居中 `x:400`（舞台宽 1600） | 右侧 700 px 空白；改需重排 12 个 beat |

### 刻意取舍

| 取舍 | 理由 |
|---|---|
| 8×8 网格 + 8 个障碍格 + 19 个扩展节点，全部写死在 `searchPath` 表里 | A* 的真实扩展顺序取决于优先队列的 f 排序，现场算容易与旁白节奏错位；写死能保证「贴着障碍墙推进」这个视觉印象 |
| 每格只显示 g/h/f 三个数，不显示父指针 | 父指针只在回溯时用一次；画面上标 19 组箭头会糊成一片，回溯阶段用橙色路径表达同一个信息 |
| `admissible` 用「真实 5、估计 10」的反例，不证明最优性定理 | 反例能在一屏内让观众看到「节点被延后」；完整证明需要交换论证两页（ch18 已用同款套路证明过贪心的最优性） |
| `comparison-table` 用表格而非四段动画 | 对比维度是文字信息（完整性/最优性/效率），表格比动画更易横向比较 |
| `optimization` 只讲四种加速方向，不演示 JPS | JPS 的「跳点」在 8×8 小网格上根本看不出优势，演了反而误导；点到「跳过对称路径」即可 |

---

*本文件按实际交付内容整理；门禁出处：`ch27/DEAD_FIX.md`、`ch27/CONTRAST_FIX.md`、`ch27/SUMMARY.md`。*
