# ch16 视觉体检记录（文字压文字）

工具：`node algorithms/scripts/visual-audit.js ch16`
判据：两个可见文本包围盒相交 > 较小者的 40% 且 > 120px²；每个 beat 采 20/40/60/80/100% 五个时刻。

## 结论

| | OVERLAP | OUTSIDE | ORIGIN | EMPTY | ERROR |
|---|---|---|---|---|---|
| 修复前 | **8** | 0 | 0 | 0 | 0 |
| 修复后 | **0** | 0 | 0 | 0 | 0 |

`verify_ch.js ch16` 未回退（末行：`比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无`）。

修复前原文输出：

```
ch16  ⚠︎  OVERLAP 8 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
      [OVERLAP] recursive@80%  「return visited」×「递归返回时自然回到上一层，不需手动管」相交 1500px²
      [OVERLAP] recursive@100%  「return visited」×「递归返回时自然回到上一层，不需手动管」相交 1500px²
      [OVERLAP] dfs-demo@40%  「A」×「B」相交 226px²
      [OVERLAP] dfs-demo@60%  「A」×「B」相交 226px²
      [OVERLAP] dfs-demo@60%  「B」×「E」相交 213px²
      [OVERLAP] path-finding@100%  「return None」×「找到从起点到目标的一条路径（不一定最」相交 1082px²
```

（末 2 条 timestamps@80/100% 超出该命令的 6 行预览，`--json` 下完整可见：`「例：拓扑排序按完成时间降序」×「按完成时间降序 = 拓扑排序」相交 8340px²`。）

修复后原文输出：

```
ch16  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
```

## 修复前命中（8 条，4 个 beat）

| beat | 时刻 | 两段原文 | 面积 |
|---|---|---|---|
| recursive | 80/100% | 「return visited」×「递归返回时自然回到上一层，不需手动管理栈」 | 1500px² |
| dfs-demo | 40/60% | 「A」×「B」 | 226px² |
| dfs-demo | 60% | 「B」×「E」 | 213px² |
| path-finding | 100% | 「return None」×「找到从起点到目标的一条路径（不一定最短）」 | 1082px² |
| timestamps | 80/100% | 「例：拓扑排序按完成时间降序」×「按完成时间降序 = 拓扑排序」 | 8340px² |

## 怎么修的

### 1. recursive —— 三句结论挤在代码末行附近（2 条）

代码 12 行从 `y: 150` 起、行距 32，末行 `    return visited` 在 **y≈502**。
后加的三句说明原来是 `y: 550 / 510 / 485`：`510` 那句（`递归返回时自然回到上一层…`）的上沿就压在末行上；
而且 `485` 与 `510` 只差 25px，两句之间只剩 3px。

改：按出现顺序自上而下重排，三句各占一行 ——

- `简洁优雅，利用递归栈自动管理回溯` 550（不变，size 28）
- `递归返回时自然回到上一层，不需手动管理栈` 510 → **600**（size 24）
- `最常见的写法，简单直观，适合大多数场景` 485 → **650**（size 24）

### 2. dfs-demo —— 调用栈帧只错开 15px，帧内字母互压（3 条）

`drawStack(p, 50, y)` 的默认帧是 120×60，而七次入栈分别落在 y = 560 / 545 / 530 / 530 / 545 / 530 / 530 —— 相邻帧只差 15px。
帧内标签是同一个位置（`x: 60, y: 30`），于是「A」压「B」、「B」压「E」。这不是字号问题，是帧没有真正叠起来。

改：帧高 60 → **44**，标签中心 `y: 30` → **22**，按栈深固定在三个槽位（不再随手写 530/545/560）：

| 栈帧 | 栈深 | 新 y |
|---|---|---|
| A（栈底） | 0 | 700 |
| B、C | 1 | 652 |
| D、E、F、G | 2 | 604 |

深度最多 3 层，三帧互不接触（652−700 差 48 > 44），标签也不再相交。出栈动画（`tw(stackX.g, {o:0}, …)`）不变。

### 3. path-finding —— 说明句压在代码末行（1 条）

代码 17 行从 `y: 140` 起、行距 26，末行 `    return None` 在 **y≈556**；说明句原在 `y: 540`（居中，横跨 150…650）。

改：说明句 540 → **620**，落在代码块下方 60px。

### 4. timestamps —— 「例：…」与「按完成时间降序 = 拓扑排序」同一坐标（2 条）

`example1` 与 `note` 都写的是 `y: 520`，居中于 x=400，两个 24/28px 文案完全叠住（8340px²，本文件最大一处）。

改：三行依次排开，并把 `note` 的定义提前到 `example2` 之前（时间轴不变，仍在 `m('topo')`）——

| 文本 | 原 y | 新 y |
|---|---|---|
| `例：拓扑排序按完成时间降序` | 520 | 520 |
| `按完成时间降序 = 拓扑排序` | 520 | **560** |
| `强连通分量算法依赖时间戳` | 550 | **600** |

## 截图

- [audit/recursive-100.png](audit/recursive-100.png) —— recursive @100%，三句结论各占一行
- [audit/dfs-demo-40.png](audit/dfs-demo-40.png) —— dfs-demo @40%，调用栈 A/B 两帧分开
- [audit/dfs-demo-60.png](audit/dfs-demo-60.png) —— dfs-demo @60%，E/B/A 三帧分开
- [audit/path-finding-100.png](audit/path-finding-100.png) —— path-finding @100%，说明在代码块下方
- [audit/timestamps-100.png](audit/timestamps-100.png) —— timestamps @100%，三行依次排开

## 不是缺陷、故意保留

- 节点圆/方块内的 A…G 是「文字压在图形上」，属正常标签，未动。
- `dfs-demo` 里 `调用栈:` / `遍历顺序:` 两个标签与其右侧内容同一行但不重叠（间距足够），未动。
- `comparison`、`techniques`、`finish` 等 beat 本身 0 命中，未动。
- 本章代码块统一用深色 `TEXT_COLOR (#2c3e50)` 写在深色画布上，对比度偏低 —— 这是全章的文字配色问题，不属本次「文字压文字」范围，未改。

## 同章已发现、未修的同类问题（供排期）

以下三处是「低透明度底板 + `tw(box, {o: 1})`」把 `opacity` 冲成不透明（`engine.js` 的 `render()` 会用状态里的 `o` 覆盖元素的 `opacity` 属性），底板一实心，同色系标题就看不见：

- `concept`（第 88 行起）：底板 `opacity: 0.2`，`tw(box, { o: 1 }, t)`
- `tree-traversal`（第 679 行起）：同上

不是 `text×text` 命中，且不在本次 36 条清单内，未改。

## 改动文件

- `algorithms/ch16/index.html`
