# CONTRAST_FIX —— 9 章文字对比度 + ch14/ch41 窄条相交

> 范围：`algorithms/ch30`、`ch39`、`ch05`、`ch08`、`ch35`、`ch12`、`ch13`、`ch14`、`ch41` 的 `index.html`。
> 未改动 `lib/`、`narration.zh.json`、`timings`、`audio/**`；未增删 beat、未改字号、未删字。

## 0. 根因

本书跑在**深色板**（`algorithms/lib/engine.css`：`--board: #1d2b27`，`--chalk: #ece8dc`，`--dim: #9aaba3`），
但部分章节把**浅色板时代的墨色**硬编码成了文字色：

| 硬编码墨色 | 与板底 `#1d2b27` 的 WCAG 对比 | 用途 |
|---|---|---|
| `#2c3e50` | **1.34** | 主文字（ch30/ch39/ch12/ch13 等） |
| `#34495e` | **1.58** | 次要文字（ch05/ch08 边权、ch35） |

`lib/book.css` 里那段浅色板是文件头注释中的模板示例，未生效，按要求**未动**。

修法统一为：**只改文字 fill**，主文字 `#ece8dc`（对比 12.01），次要文字 `#9aaba3`（对比 6.12，`COL.dim`）；
常量若同时被用作形状描边/填充，则**新增浅色常量、逐处替换文字那一侧**，常量本身不动；
落在浅底上的深字（ch05 节点、ch08 权重圆、ch13 白底标签、ch14 浅绿格）**保持深色**。

## 1. 逐章明细

### ch30 凸包算法 —— 45 条（1.34）
`TEXT_COLOR = '#2c3e50'` 同时用于文字与圆点描边，因此拆成两个：
```js
const TEXT_COLOR = '#2c3e50';   // 深色（形状描边）
const TEXT_LIGHT = '#ece8dc';   // 浅色文字（深色板上）
```
- `fill: TEXT_COLOR` → `fill: TEXT_LIGHT`：**26 处**（标题、步骤说明、代码块、复杂度、总结…）
- `explanations` 数组里 `color: TEXT_COLOR` → `color: TEXT_LIGHT`：1 处（「= 0：共线」）
- `drawPoint(p, …, 'O', TEXT_COLOR, 8)`：该函数的 `color` 参数**既是圆点填充又是标签文字色**，
  不改函数语义，在调用处补一行把标签提亮：
  `originPt.g.querySelector('text').setAttribute('fill', TEXT_LIGHT);`
- 圆点 `stroke: TEXT_COLOR` 保持（不是文字）

### ch39 二分图最大匹配 —— 90 条（1.34）
`DARK = '#2c3e50'`（原注释就写着「深色（文字）」）同时用于顶点描边，同样拆开：
```js
const DARK = '#2c3e50';         // 深色（形状描边）
const TEXT_LIGHT = '#ece8dc';   // 浅色文字（深色板上）
```
- `fill: DARK` → `fill: TEXT_LIGHT`：**70 处**（覆盖全部 12 个 beat：标题、定义、增广路分步说明、代码块、复杂度、应用、变体、总结）
- `stroke: DARK`（drawVertex 顶点描边）保持

### ch05 图与 Dijkstra —— 36 条（1.58）
边权标签九个数字（1/2/3/4/5/6/8/10/…）在 `graph_intro / demo_step / demo_middle / demo_end` 四个 beat 复用同一个绘制函数：
```js
fill: '#34495e',   →   fill: COL.dim,   // 深色板上的权重标签要用浅色
```
- 1 处替换，覆盖 36 条命中。节点圆里的白字、`stroke: '#2c3e50'` 描边不动。

### ch08 图与负权 —— 2 条（1.58）
`negative_cycle` 的示例环上两个边权标签 `'3'`、`'2'`（直接写在 `T(cycleG, …)` 里的 `fill: '#34495e'`）→ `COL.dim`。
- `labelColor = edge.weight < 0 ? EDGE_NEGATIVE : '#34495e'` **保持**：它画在 `fill: '#ecf0f1'` 的浅色权重圆上，深字正确。

### ch35 最小费用最大流 —— 2 条（1.58）
`EDGE_COLOR = '#34495e'` 主要用作边/箭头/节点填充，只有两处当文字用：
- `'例如：10/2'`（cost-network）→ `COL.chalk`
- `'第一步：建图'`（algorithm-implementation）→ `COL.chalk`
- `EDGE_COLOR` 常量本身及其在节点/箭头/描边上的用法**不动**。

### ch12 堆排序 —— 1 条（1.34）
`algorithm` beat 结尾那整段 Python 伪代码：
```js
{ x: 200, y: 700, size: 16, fill: COL.chalk, family: 'Consolas, monospace', o: 0 }
```
（原 `'#2c3e50'`）

### ch13 DAG 拓扑排序 —— 1 条（1.34）
`dag-concept` 左半边的「有向图」标签：`fill: READY_DARK` → `fill: COL.chalk`。
- `READY_DARK` 另两处（`kahnBox` / `dfsBox` 里的「空间: O(V)」）画在浅色框上，**保持深色**。

### ch14 背包问题 —— 0 条
`contrast-audit` 实测本版本 **0 条**（任务清单里的 2 条在当前代码上已不成立）。
图中 `c_fill: '#2c3e50'` 是**浅绿格 `#2ecc71` 上的深字**，对比 5.23，属正确用法，**未改**。

### ch41 基数/计数/桶排序 —— 0 条
`contrast-audit` 实测 **0 条**（清单里的 9 条同样已不成立）。`DARK = '#2c3e50'` 在本章只作**深色卡片底色**
（`mk('rect', { fill: DARK … })`），卡片里的文字一直是 `LIGHT`，不存在深字压深板，**未改**。

## 2. 窄条相交（同一行两段文字横向叠住）

### ch14 `backtrack`（1 条）
代码块最后一行 `return items[::-1]`（`x: 300, y: 700`）与居中的绿色结论
「这样就能输出完整的选择方案」原本都在 `y = 700`，横向交叠 95px。
→ 结论下移到 `y: 750`（代码块与字号均不动），两者上下分行，纵向留 40px 间隙。

### ch41 `radix_intro`（3 个采样点同一条）
「为什么必须稳定？」（左对齐 `x: -350`）与「个位排好后，十位排序若不稳定 → …」（居中、更宽）原本都在 `y: -10`，交叠 74px。
→ 稳定的三行结构：
```js
mk('rect', { x: -380, y: -50, width: 760, height: 125, … }, stableBox);   // 95 → 125
T(stableBox, '为什么必须稳定？',                                  { x: -350, y: -20, size: 22, … });
T(stableBox, '个位排好后，十位排序若不稳定 → 相同十位的元素个位顺序乱了', { x: 0,    y:  22, size: 18, … });
T(stableBox, '稳定性确保高位排序不破坏低位已排好的结果',            { x: 0,    y:  58, size: 18, … });
```

## 3. 门禁（原文粘贴）

### 1) 对比度
```
$ node algorithms/scripts/contrast-audit.js ch30 ch39 ch05 ch08 ch35 ch12 ch13 ch14 ch41
对比度 <2 的章节: 0/9
```

### 2) 视觉（strict for ch14/ch41；其余普通模式）
```
$ node algorithms/scripts/visual-audit.js --strict ch14 ch41
ch14  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch41  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个
```
```
$ node algorithms/scripts/visual-audit.js ch30 ch39 ch05 ch08 ch35 ch12 ch13
ch30  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch39  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch05  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch08  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch35  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch12  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch13  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个
```

### 3) `verify_ch.js` 三项指标（逐章末行）
```
ch30 → 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
ch39 → 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
ch05 → 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
ch08 → 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
ch35 → 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
ch12 → 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
ch13 → 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
ch14 → 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
ch41 → 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

## 4. 首尾对比截图（1600×900，同一 beat 同一时间点）

目录：`algorithms/audit/contrast/`（`-before` 取自 `git show HEAD:` 的原文件，`-after` 取自修改后）

| 章节 | beat | 文件 |
|---|---|---|
| ch30 | `intro`（首） | `ch30-intro-before.png` / `ch30-intro-after.png` |
| ch30 | `summary`（尾） | `ch30-summary-before.png` / `ch30-summary-after.png` |
| ch39 | `intro`（首） | `ch39-intro-before.png` / `ch39-intro-after.png` |
| ch39 | `implementation`（代码块，70%） | `ch39-implementation-before.png` / `ch39-implementation-after.png` |
| ch05 | `graph_intro`（边权 36 条命中的代表） | `ch05-graph_intro-before.png` / `ch05-graph_intro-after.png` |
| ch14 | `backtrack`（窄条相交修复） | `ch14-backtrack-before.png` / `ch14-backtrack-after.png` |
| ch41 | `radix_intro`（窄条相交修复） | `ch41-radix_intro-before.png` / `ch41-radix_intro-after.png` |

一眼可见的差别：ch05 那九个边权数字原先沉在板底几乎读不出，改后是 `#9aaba3`；ch39 整块 Python 伪代码原先整体呈"灰雾"，
改后是 `#ece8dc`；ch14/ch41 的两处文字叠字已分成上下两行。
