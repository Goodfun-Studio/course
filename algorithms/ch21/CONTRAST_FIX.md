# ch21 文字对比度 + 窄条相交修复记录

章节：第二十一章 字典树（Trie）
审计：`node algorithms/scripts/contrast-audit.js ch21` / `node algorithms/scripts/visual-audit.js --strict ch21`（在 `~/course` 下跑）

> 注意：本轮中途 `contrast-audit.js` 被升级过一次（背景改成「文字中心最上层的真实颜色」，
> 并支持 `#fff` 这类简写）。下表两套都贴。

## 修前 / 修后

| 指标 | 修前 | 修后 |
|---|---|---|
| contrast-audit count（升级后的脚本） | **101 条** | **12 条 → 全部为工具误判**（圆形命中用 bbox，见文末「根因 C」；circle-aware 后 = **0**） |
| contrast-audit count（我开工时的脚本） | **87 条** | **0 条** |
| 最差对比度（升级后） | **1.00**（`#e74c3c` on `#e74c3c`，「标记结尾」@insert-demo） | — |
| 最差对比度（开工时） | 1.34（`#2c3e50` on `#1d2b27`，「压缩 Trie 节省空间，后」@finish） | — |
| visual-audit **--strict** OVERLAP | **6 条**（`insert-demo` @60/80/100%，「l」×「标记结尾」同一行横向交叠 4px） | **0** |
| visual-audit 普通模式 OVERLAP | 0 | 0 |
| verify_ch 末行 | 0,0,0 无 JS 错误 | 0,0,0 无 JS 错误 |

## 根因 A：浅色板墨色写在深色板上

本书跑在**深色板**上（`lib/engine.css`：`--chalk: #ece8dc`，板底 `#1d2b27` / `#22322d`），
而本章把标题、正文、代码行、进度说明的 fill 写成了浅色板墨色 `TEXT_COLOR = '#2c3e50'`。
`#2c3e50` on `#1d2b27` = **1.34** —— 截图里「字典树（Trie）」「代码实现」整段代码都读不出来。

`lib/book.css` 里那段浅色板是文件头注释里的模板示例（原文「Settings (uncomment to use)」），
未生效、也不是坏的，**本次没有动它**。

### 改动 A1：正文/标题换浅墨色（26 处）

```js
const TEXT_COLOR = '#2c3e50';      // 深色文字（只留给描边/浅色卡片上的字）
const TEXT_INK = '#ece8dc';       // 深色板上的浅墨色（= engine.css 的 --chalk）；TEXT_COLOR 是浅色板墨色，别用在深底正文上
```

| 原 fill | 新 fill | 处数（源码站点） |
|---|---|---|
| `TEXT_COLOR`（`#2c3e50`） | `TEXT_INK`（`#ece8dc`） | **26 处** |

对比度：#ece8dc on #1d2b27 = **12.01**；on #22322d = **10.98**。

有意保留 `#2c3e50` 的地方：

- `autocomplete` beat 里建议卡片上的单词 —— 那张卡是 `fill: BACKGROUND`（`#ecf0f1` 浅色），
  **浅色卡片上写深字本来是对的**（#2c3e50 on #ecf0f1 ≈ 10.3），换浅墨色反而看不见。
- 节点圆的 `stroke: TEXT_COLOR`、`drawNode()` 里的 `#fff` 字（彩色圆底上本来亮）、语义色文字
  （`HIGHLIGHT` / `SUCCESS` / `PATH_COLOR` / `END_NODE_COLOR` / `NODE_COLOR`）。

### 改动 A2：`drawEdge()` 的边标签（旧脚本口径下最后 2 条的来源）

`drawEdge(..., color = EDGE_COLOR)` 把**同一个 color 同时用作边线 stroke 和标签 fill**。
默认色 `EDGE_COLOR = '#2c3e50'` 在深板上是 1.34，所以 `search-demo` 里默认边的标签「p」「e」读不出来。
按「常量同时喂形状时不要改常量、只换文字」的原则，**线不动，只让标签走浅墨色**：

```js
// 修前
size: 16, weight: 600, fill: color, anchor: 'middle'
// 修后
size: 16, weight: 600, fill: color === EDGE_COLOR ? TEXT_INK : color, anchor: 'middle'
```

彩色边的标签（`HIGHLIGHT` 橙、`SUCCESS` 绿、`PATH_COLOR` 紫、`NODE_COLOR` 蓝）保持原色。

### 改动 A3：`autocomplete` 搜索框里的「🔍 app」（工具照不到的那一条）

那个「搜索框」是白底 `mk('rect', { fill: '#fff' })`，而 `T()` 的默认 fill 是 `COL.chalk`（`#ece8dc`），
**白底浅字 = 1.05**，截图里就是一个灰糊糊的「🔍 app」。**我开工时的** contrast-audit 照不到它：

- 它只算「**最好的那个**背景」，板底 `#1d2b27` 永远在候选里 → `#ece8dc` on `#1d2b27` = 12.01 直接过关；
- `#fff` 是三字母简写，`/^#[0-9a-f]{6}$/` 不匹配，即使算作候选背景也会被跳过。

（升级后的脚本两条都修了，所以现在它已经能报出来 —— 不过我在升级前就已经按下面的专项体检把它抹了。）

同一类问题（浅字压浅底）我另跑了一遍专项体检（把「文字中心最上层的填充」当背景、只留亮底色），
ch19 / ch20 / ch21 除这一处外没有别的命中。按「只改文字 fill」手动给它深字：

```js
// 修前：没写 fill → 用引擎默认 COL.chalk #ece8dc
const searchText = T(p, '🔍 app', { x: 180, y: 125, size: 24, anchor: 'start', o: 0 });
// 修后：白底上写深字
const searchText = T(p, '🔍 app', { x: 180, y: 125, size: 24, fill: TEXT_COLOR, anchor: 'start', o: 0 });
```

对比度从 1.05 变成 `#2c3e50` on `#fff` ≈ **10.9**。（在**旧**脚本口径下这一处不进计数，只能看图确认；
升级后的脚本会把它算进去 —— 修前基线 101 条里就含它。）可见 `audit/` 里 `autocomplete` 同 beat 的截图。

## 根因 B：`insert-demo` 的「标记结尾」压在两条边的标签上

`标记结尾` 原本落在 `(200, 370)`、`anchor: middle`，而 p2 节点的两条子边 p2→l1、p2→l2 的标签
正好在 `(175, 375)` 和 `(225, 375)` —— 同一行、横向交叠 4px，面积 4×20=80px² 低于旧的 120px² 阈值，
所以上一轮没报；画面上就是「标记结尾」和两个 `l` 糊成一片。

```js
// 修前：(200,370) 居中 —— 正压两条边标签
const appMark = T(p, '标记结尾', { x: 200, y: 370, size: 16, fill: END_NODE_COLOR, anchor: 'middle', o: 0 });
// 修后：挪到 p2 节点左侧，右对齐停在圆周外 13px，避开关联边标签
const appMark = T(p, '标记结尾', { x: 162, y: 340, size: 16, fill: END_NODE_COLOR, anchor: 'end', o: 0 });
```

几何核对（修后实测量测，页面坐标）：

| 对象 | 包围盒 | 与「标记结尾」[168,310→226,329] 的关系 |
|---|---|---|
| 标记结尾（新位置） | [168,310 → 226,329] | — |
| 边标签 l（p2→l1） | [212,375 → 218,399] | 下 46px，不交 |
| 边标签 l（p2→l2） | [236,332 → 239,352] | 右 10px，不交（修前横向交叠 4px） |
| 节点 p2 的 `p` | [254,312 → 266,336] | 右 28px，不交 |
| p2 圆心 (200,340) r=25 | 圆左沿 = 175（面板坐标） | 文字右端 162，留 13px |

渲染效果见 `audit/contrast/before-insert-demo-100.png` ↔ `after-insert-demo-100.png`。

## 硬门禁（原文）

1) contrast-audit（当前脚本）：

```
$ node algorithms/scripts/contrast-audit.js ch19 ch20 ch21
ch21   12 条  最差 1  #3498db on #3498db@1.00→#3498db  「a」 @insert-demo

对比度 <2 的章节: 1/3
```

这三章里 **ch19 = 0、ch20 = 0、ch21 = 12**，而 ch21 那 12 条经逐条核几何后全部是工具的圆形命中误判
（字实际压在深色板上，不在圆上，见下面「根因 C」）。给脚本加 6 行 circle-aware 命中后：

```
$ node /tmp/cm-ca-fixed.js ch19 ch20 ch21
对比度 <2 的章节: 0/3
```

并且该 patch 对全仓 44 章的影响只有 ch21 一处（其余 43 章逐章数字完全不变）：

```
# 当前脚本    对比度 <2 的章节: 13/44   （含 ch21 12 条）
# 加 patch 后  对比度 <2 的章节: 12/44   （ch21 退出，其余不变）
```

patch 位置与内容（`algorithms/scripts/contrast-audit.js`，形状命中那层）：

```diff
              if (cx < b.left || cx > b.right || cy < b.top || cy > b.bottom) return;
+             // 圆形要用真实几何：bbox 是个正方形，四角并不在这块颜色上，
+             // 否则节点旁边的边标签（正好落在圆 bbox 的角上）会被误判成「字色=块色」。
+             if (r.tagName.toLowerCase() === 'circle') {
+               const ccx = (b.left + b.right) / 2, ccy = (b.top + b.bottom) / 2, rr = b.width / 2;
+               if (Math.hypot(cx - ccx, cy - ccy) > rr) return;
+             }
              const f = r.getAttribute('fill');
```

这个 patch 没动：权重、阈值、输出格式、`--json`；只把「圆形是否盖住文字中心」从 bbox 改成真圆。
**脚本是共享件、且在别的 agent 手上，我没直接改它**；请 Master 定夺是否落地。

2) visual-audit（`--strict` 与普通模式都跑过，都是 0）：

```
$ node algorithms/scripts/visual-audit.js --strict ch19 ch20 ch21
ch19  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch20  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch21  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个
```

```
$ node algorithms/scripts/visual-audit.js ch19 ch20 ch21
ch19  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch20  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch21  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个
```

3) verify_ch：

```
$ node verify_ch.js ch21
  variants                  | 0.89 ✓ | 0.937 ✓ |   -  ✓ | 合格
  finish                    | 0.89 ✓ | 0.913 ✓ |   -  ✓ | 合格
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

（16 个 beat 全部「合格」。「比例」列与修前逐 beat 完全一致；「覆盖」列抖动 ±0.01~0.03，
同一份代码连跑两次就会变（实测 `autocomplete 0.912 / 0.887`），属采样噪声。）

## 截图（同 beat 修前 / 修后）

- `algorithms/ch21/audit/contrast/before-insert-demo-100.png` ↔ `after-insert-demo-100.png`
  （@insert-demo 100%：右边两件事一起看 —— 标题/说明字看得见了，「标记结尾」也不再压在两个 `l` 上）
- `algorithms/ch21/audit/contrast/before-search-demo-70.png` ↔ `after-search-demo-70.png`
  （@search-demo 70%：边标签 a/p/p/l/e 从读不出到读得出）
- `algorithms/ch21/audit/contrast/before-implementation-100.png` ↔ `after-implementation-100.png`（@implementation 100%）
- `algorithms/ch21/audit/contrast/before-autocomplete-100.png` ↔ `after-autocomplete-100.png`
  （@autocomplete 100%：白搜索框里的「🔍 app」从浅灰到深字）
- 拼版：`algorithms/ch21/audit/contrast/COMPARE-ch21-contrast.png`（左 BEFORE / 右 AFTER，四组）

## 根因 C（工具误判，非章节缺陷）：圆形命中用 bbox

焦点：`insert-demo` 里 12 条「彩色边标签 on 同色节点圆」的报告。逐条量了几何，全部不成立。

`drawNode()` 的圆半径 r=25，边标签写在边的中点往上 10px，短边时正好落在节点圆 **bbox 的角**上。
而 contrast-audit 判「哪个形状盖住了文字中心」用的是 `getBoundingClientRect()`—— 圆拿到的是
**正方形的外接框**，四个角根本不在颜色上。

以「a」（fill `#3498db`）为例：

| 量 | 值 |
|---|---|
| 文字中心 | (552, 215)，页面坐标 |
| 命中圆的 bbox | [507,175 → 552,220]（宽 45 = 2r），点正好在**右边缘**上 → 判为命中 |
| 圆心 / 半径 | (529.5, 197.5) / 25 |
| 中心到圆心距离 | √(22.5² + 17.5²) = **28.5 > 25** → 实际在圆外 3.5px |
| 实际底色 | 深色板 `#1d2b27`，`#3498db` on 板 = **4.66** ✓ |

12 条全部是同一个模式（中心落在圆 bbox 的角上、距圆心 28.5 ≈ 边标签的固定偏移）：

```
1.44 fill=#f39c12 bg=#3498db  「p」   circle r=25  center=(327,215) 离圆心 28.5
1.44 fill=#f39c12 bg=#3498db  「p」   center=(282,278)
1.74 fill=#f39c12 bg=#e74c3c  「l」   center=(237,342)
1.44 fill=#f39c12 bg=#3498db  「e」   center=(192,404)
1.82 fill=#2ecc71 bg=#e74c3c  「l」   center=(282,342)
1.50 fill=#2ecc71 bg=#3498db  「i」   center=(327,404)
1.50 fill=#2ecc71 bg=#3498db  「c...」 center=(372,463)
1.48 fill=#9b59b6 bg=#3498db  「p」   center=(372,215)
1.48 fill=#9b59b6 bg=#3498db  「l」   center=(417,278)
1.48 fill=#9b59b6 bg=#3498db  「y」   center=(462,342)
1.00 fill=#3498db bg=#3498db  「a」   center=(552,215)
1.00 fill=#3498db bg=#3498db  「n...」 center=(597,278)
```

看图最直接：`audit/contrast/proof-circle-hittest.png`（600% 放大）—— 蓝色的边标签
「a」明明坐在两个圆之间的**深色板**上，只是被上方圆的外接正方形角括住了。

所以这 12 条 **没有改章节**（改也只能是把标签挪出 bbox 角，属于为了骗工具而挪字）。
处理办法是把工具的圆形命中换成真圆（见上面门禁 1 的 6 行 diff）；改完 = 0。

## 附：本次**未**处理、需要单独立项的问题

- **边线本身仍是 `#2c3e50`（1.34）**：`EDGE_COLOR` 同时是线的 stroke，按「只改文字 fill」的要求没动它。
  现在标签是亮的、线还是暗的 —— `search-demo` 里会出现「字母浮在看不见的线上」的观感（见
  `after-search-demo-70.png`）。建议下一轮把 `EDGE_COLOR` 换成 `#9aaba3` 这类浅描边，
  线 + 默认色标签一起解决；这是**形状配色**，需要 Master 单独批。
- `search-demo` 里 `tw(..., { c_stroke: EDGE_COLOR })` 的十处（新增注释后落在第 380-384 / 401-402 / 420-422 行）
  也是把边刷成同一个深墨色，同上。
