# ch27 A* 启发式搜索：4 个从未显示的元素 → 0，21 处对比度 → 0

日期：2026-12-08
范围：只改 `ch27/index.html`。
`lib/`、`narration.zh.json`、`audio/zh/timings.js`、mp3 未动；未增删 beat。

**死元素 4 → 0　对比度 21 → 0**

---

## 一、四项门禁原文

```
$ node algorithms/scripts/dead-elements.js ch24 ch27
ch24  ✓  从未显示的元素   0  涉及 beat 0
ch27  ✓  从未显示的元素   0  涉及 beat 0

合计 0 个从未显示的元素；有问题章节 0 个
```

```
$ node algorithms/scripts/contrast-audit.js ch24 ch27
（ch27 无输出行 = 0 条）

对比度 <2 的章节: 0/2
```

```
$ node algorithms/scripts/visual-audit.js --strict ch24 ch27
ch24  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch27  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个
```

```
$ node verify_ch.js ch27
  intro                     | 1.07 ✓ | 0.812 ✓ |   -  ✓ | 合格
  bfs-limitation            | 1.00 ✓ | 0.963 ✓ |   -  ✓ | 合格
  heuristic                 | 1.00 ✓ | 0.813 ✓ |   -  ✓ | 合格
  astar-demo                | 1.01 ✓ | 0.962 ✓ |  73  ✓ | 合格
  manhattan                 | 1.01 ✓ | 0.925 ✓ |   -  ✓ | 合格
  admissible                | 1.02 ✓ | 0.875 ✓ |   -  ✓ | 合格
  implementation            | 1.05 ✓ | 0.937 ✓ |   -  ✓ | 合格
  dijkstra                  | 1.11 ✓ | 0.825 ✓ |   -  ✓ | 合格
  applications              | 1.02 ✓ | 0.863 ✓ |   -  ✓ | 合格
  optimization              | 1.00 ✓ | 0.938 ✓ |   -  ✓ | 合格
  comparison-table          | 1.02 ✓ | 0.888 ✓ |   -  ✓ | 合格
  finish                    | 1.04 ✓ | 0.825 ✓ |   -  ✓ | 合格
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

（ch27 的 `visual-audit` 刚从「9/1 条窄条相交」修到 0，`--strict` 原文如上，没弄回去。）

---

## 二、4 个死元素：`implementation` 的四个代码高亮框

`dead-elements.js` 修复前：`implementation` beat，4 个 `<rect> 648×18`（画布 720×20，缩放 0.9 → 测得 648×18）。
就是这段四个高亮框：

```js
    tw(box, { o: 0.5 }, 0.3, m(mark));
    tw(box, { o: 0 }, 0.5, m(mark) + 2);
```

**第 3、4 个参数是 `t0` / `dur`，不是 `t0` / 回调**（`tw(e, to, t0, dur, ease)`）。所以第二句说的是
「从 **0.5 秒** 开始，用 `m(mark)+2` 秒淡到 0」，而不是「在 `m(mark)+2` 时淡出」。

`evalTo` 按 TW 的 push 顺序逐条执行、后一条覆盖前一条，于是框的 opacity 一生都卡在 0.5 秒那一刻的值
（≈0.014）再一路被压到 0 —— 四个框从没露过面，`dead-elements` 的判据（曾超过 0.5）也不认。

改法：框在旁白点到那一行时亮起，**一直留到 beat 结束**

```js
    tw(box, { o: 0.6 }, m(mark), 0.5);
```

理由：四个框在**不同的行**（第 1、9、21、25 行），本来就不可能「共用一条框换位置」；而 beat 结尾那句
旁白正是「代码逻辑清晰，关键是优先队列和启发函数」—— 四条同时在场，就是一张核心代码索引。
`o: 0.6`（不是 0.5）也是因为 0.5 正好落在判据 `> 0.5` 的边界上。

### 顺带发现并修掉：框的行号早就漂了

`highlights` 里写的是 `1 / 14 / 29 / 31`，而代码块现在实际的行号是：

| 旁白说 | 元素 | 写死的行号 | 真实行号 |
|---|---|---|---|
| 优先队列 | 第 1 行 `const openSet = new PriorityQueue();` | 1 ✓ | 1 |
| 主循环 | `while (!openSet.isEmpty()) {` | 14（是 `if` 块的 `}`） | **9** |
| 计算 g 值 | `const tentativeG = current.g + 1;` | 29（是 `} else if …`） | **21** |
| 计算 h 值 | `neighbor.h = heuristic(neighbor, end);` | 31（是 `neighbor.f = …`） | **25** |

行号是代码块还是短版本时手工量的，后来代码变长了没人跟着改——**框一直是隐形的，所以一直没被发现**。
框现在会亮在画面上，指错行就是可见的错，所以按真实行号改正（见 `ch27/audit/after-implementation-100.png`）。

---

## 三、21 处对比度：`f` 值压在彩色格子底上（1.22）

`contrast-audit` 修复前：`ch27  21 条  最差 1.22  #9b59b6 on #e74c3c@1.00→#e74c3c  「f:14」 @astar-demo`
（12 个 `f:XX` 标签在红色最优路径格上 1.22，9 个在蓝色已访问格上 1.48；同一批里 `g` / `h` 两行因为用深墨而没被报。）

`astar-demo` 每个节点的格子里写三行小字：

```js
  T(group, `g:${g}`, { …, size: 10, fill: INK_ON_GRID, weight: 600 });
  T(group, `h:${h}`, { …, size: 10, fill: INK_ON_GRID, weight: 600 });
  T(group, `f:${f}`, { …, size: 10, fill: HIGHLIGHT,   weight: 700 });
```

而格子底会被改成 `#f39c12` 待访问 / `#3498db` 已访问 / `#e74c3c` 最优路径。
`g` / `h` 用的是深墨 `#2c3e50`（压红 2.87、压蓝 3.48，都过线），所以三条里只有 `f` 那一行看不见。

改法：给「压在彩色格子上的紫字」另立一个深紫，紫色身份保留（`f` 是本章的高亮值）：

| 字色 | 压 `#e74c3c` | 压 `#3498db` | 压 `#f39c12` | 压浅灰格 `#ecf0f1` |
|---|---|---|---|---|
| 原 `#9b59b6` | **1.22** | **1.48** | 2.13 | 4.07 |
| 新 `#3d1a4d` | 3.78 | 4.58 | 6.59 | 12.59 |

（`HIGHLIGHT = #9b59b6` 本身没动：它压在深色板上是 3.15，用在标题旁注、代码框描边这些地方是合格的；
只把「压在彩色格子底上的格内小字」换成 `HIGHLIGHT_INK`。）

---

## 四、截图（前 / 后）

`ch27/audit/`：

| 文件 | 说明 |
|---|---|
| `before-ch27-astar-demo-85.png` | **修前** 85%：每个格子第三行 `f:14` 紫字压在红/蓝格上，几乎看不见 |
| `after-astar-demo-85.png` | **修后** 同一时刻：`g/h/f` 三行都能读，`f:14` 与 `g/h` 深浅相当 |
| `before-ch27-astar-demo-100.png` / `after-astar-demo-100.png` | 收尾帧，最优路径整条变红之后的对照 |
| `before-ch27-implementation-100.png` | **修前**：一段纯代码，四个高亮框一个都不在 |
| `after-implementation-100.png` | **修后**：四个框分别落在「优先队列 / 主循环 / 计算 g 值 / 计算 h 值」那四行上 |

前图是拿一份「只回滚我这一轮改动」的副本拍的；同一份副本上 `dead-elements` 复测仍是 4、
`contrast-audit` 仍报 21 条，说明拍到的确实是修前状态。

---

## 五、看见了但**没有动**的一处（留给下一轮判断）

`astar-demo` 里有 4 处把 `tw` 的 `t0` / `dur` 写反了，本意都是「在这个节点被旁白点到的时刻
（`nodeTime`）开始变，用 0.2～0.3 秒变完」：

| 行 | 现状 | 本意 |
|---|---|---|
| 376 | `tw(rect, { c_fill: OPEN_COLOR }, 0.15, nodeTime)` | `tw(rect, { c_fill: OPEN_COLOR }, nodeTime, 0.15)` |
| 383 | `tw(values, { o: 1 }, 0.15, nodeTime)` | `tw(values, { o: 1 }, nodeTime, 0.3)` |
| 388 | `tw(rect, { c_fill: VISITED_COLOR }, 0.2, nodeTime + 0.2)` | `tw(rect, { c_fill: VISITED_COLOR }, nodeTime + 0.2, 0.2)` |
| 402 | `tw(rect, { c_fill: PATH_COLOR }, 0.2, t)` | `tw(rect, { c_fill: PATH_COLOR }, t, 0.2)` |

效果是：格子改色和数值淡入都从 0.15～0.2 秒就起步、花掉整个 `nodeTime`（最长 48 秒）才到位，
于是「第 N 个节点在旁白说到它时亮起」这件事变成了「所有节点从开头慢慢一起亮」——
最后帧是对的（所以三道门禁都过），过程中的节奏是错的。
这**不在本轮的四项门禁里**（不改也不会让死元素或对比度回到非 0），而且一改会改变 `astar-demo`
整段的视觉节奏与 `verify_ch` 的覆盖读数，所以只记在这里，没动。

---

## 六、边界

- 只改 `ch27/index.html`；`lib/`、`narration.zh.json`、`audio/zh/timings.js`、mp3 全部未动。
- 未增删 beat、未改 beat 名与 id。
- 同批的 ch24 单独写在 `ch24/DEAD_FIX.md`。