# ch25 「建了但从未显示」修复（DEAD_FIX）

章节：第二十五章 线段树 Segment Tree
范围：**只改 `algorithms/ch25/index.html`**。`lib/`、`narration.zh.json`、`timings`、`audio/` 未动；beat 无增删；**没有删掉任何一个元素**。

---

## 1. 现象

`problem` beat 画了六个方块，**里面一个数字都没有**，而旁白在念「结果: 5 + 2 + 8 + 6 = 21」。

```
$ node algorithms/scripts/dead-elements.js ch25
ch25  ⚠︎  从未显示的元素  90  涉及 beat 6
      problem  <text>「3」
      ...
合计 90 个从未显示的元素；有问题章节 1 个
```

90 条按 beat 分布（`<text>` 内容即元素文字）：

| beat | 数组值 | 节点区间 `[i,j]` | 节点值 | 说明文字 | 小计 |
| --- | --- | --- | --- | --- | --- |
| `problem` | 3 5 6 7 8 9（6） | – | – | – | **6** |
| `structure` | 1 3 5（3） | 6 | – | 总和 / 左半 / 右半（3） | **12** |
| `build_intro` | 1 3 5 7 9 11（6） | – | – | – | **6** |
| `build_demo` | 1 3 5 7 9 11（含数组副本共 12） | 12 | 4 12 16 20 32 36（6） | – | **30** |
| `query_demo` | 1 3 5 7 9 11（含数组副本共 11） | 11 | 4 9 16 27 36（5）+ 5/7/9/11 副本 | – | **22** |
| `lazy_demo` | – | 7 | 4 7 9 11 20 27 36（7） | – | **14** |

**三类门禁全都看不见这批元素**：它们是「可见性乘积为 0」，不是「不存在」，
所以修前 `visual-audit --strict ch25` = `OVERLAP 0`、`contrast-audit ch25` = `对比度 <2 的章节: 0/1`、
`verify_ch ch25` 三项全过 —— 三个门禁都是绿的，画面上却是一片空方块。这正是 dead-elements 这一层的价值。

---

## 2. 根因（一处，`drawArray` / `drawTreeNode` 两个 helper）

```js
// 修前
const g = G(parent, { o: 0 });          // 组：整块淡入用
const rect = mk('rect', { ..., o: 0 }, g);   // ← 子元素又自带 o: 0
const text = T(g, val, { ..., o: 0 });       // ← 同上
```

beat 里只对**组**做了一次淡入：

```js
const arrayVis = drawArray(p, arrData, 320, 150);
tl(arrayVis.g, 14.48, { o: 1 }, '>0.3');     // 组 → 1
```

SVG 有效 opacity = 祖先链上各 `opacity` 的**乘积**：`1 × 0 = 0`。
组已经淡入到 1，子元素自己还钉在 0 —— 于是「建了、永远不显示」，三个门禁都测不到。

同一处错在 6 个 beat、216 个元素上（方块框、节点框本身也是这么建的，框之所以看得见，是因为
`drawTreeNode` 的 `rect` 后来又被 `tl(node.rect, { fill })` 动过，而 `drawArray` 的格子只动 fill 也看得见 ——
也就是说**框可见、字不可见**，正好对上「彩色方块里没有数字」）。

---

## 3. 改法

### 3.1 可见性交给组（根因修复）

子元素不再自带 `o: 0`，整块由一个 `o: 1` 的组淡入，与 `ch17` 等章的写法一致：

```js
const g = G(parent, { o: 0 });                       // 只由组控制显隐
const rect = mk('rect', { x, y, width, height, ... }, g);
const text = T(g, val, { ... }, g);
```

这一条同时修好 90 条里的**全部** 90 条（没有任何一条是靠删元素归零的）。

### 3.2 顺手修掉同一 helper 里的字号 API 误用

本章的 `T()` 签名是 `T(parent, str, { x, y, size, weight, anchor, fill, o })`，
而 helper 里写的是 `{'font-size': 20, 'text-anchor': 'middle', 'dominant-baseline': 'middle'}` ——
这些键 `T()` 不认（落进引擎状态对象后被忽略），数字会以**默认 30px、左对齐**画在格子中心，
一露脸就会溢出格子、压到相邻格子。改成：

```js
T(g, val, { x: cx + cellWidth/2, y: y + cellHeight/2, size: 24, weight: 700, anchor: 'middle' });
text.setAttribute('dominant-baseline', 'central');
```

节点两句同理：区间 `size 13 / weight 600`、值 `size 19 / weight 700`，间距 24px（原来的 25px 间距配 30px 字重会互相压）。

### 3.3 墨色：数组格子改深底 + 浅墨，亮底自动换深墨

- 数组格子底色 `#ecf0f1`（近白）→ `#33433c`（板上深格），格内数字 `fill` 用 `TEXT_INK = #ece8dc`（浅墨），
  边线 `#7d918a`。数字**不用** `#2c3e50` —— 那正是 `CONTRAST_FIX.md` 里「浅色板墨色」，本章板上正文一律浅墨。
  > 这一条**覆盖** `CONTRAST_FIX.md` §2 表里「浅灰单元里的数字保持 `COLOR_TEXT`」那一行：当时那批数字还没显示出来，
  > 那条结论是纸面推断；现在它们真的会露脸，深色板上按浅墨规则处理。
- 但格子/节点的 `fill` 会被 beat 里的 `tw` 改成亮底（橙 `#f39c12`、绿 `#2ecc71`），浅墨在亮底只有 1.72~1.94，
  会被 `contrast-audit` 抓（第一次修完就抓出 25 条）。所以加了 `autoInk`：**底色变了就换墨**，
  浅墨读得清（≥2.2）就留浅墨，读不清换深墨 `#1a2420`。

```js
function autoInk(rectEl, texts) { INK_PAIRS.push({ rectEl, texts, prefer: ... }); }
// 引擎每帧把状态写进 DOM 之后再把墨色对一遍
const _evalToBase = evalTo;
evalTo = function (t, list) { _evalToBase(t, list); /* 逐对 inkOn(bg, prefer) 刷 fill */ };
```

> 为什么不用引擎的 `prog()` 回调：审计脚本会「一次 `evalTo(dur)` 直接跳到最后」，
> 回调里读到的是上一帧的旧底色，单帧采样下墨色换不过去（第一版就这么踩了，还剩 17 条）。
> 包一层 `evalTo` 在**写完 DOM 之后**扫一遍，才在单帧采样下也正确。

### 3.4 `lazy_demo` 的 `lazy=2` 标签

`'font-size': 16` 同样不生效（按 30px 画），标签上沿顶进节点框底边。改成 `size: 20 / weight 700 / anchor middle`，
`y 520 → 534`，标签落到框外（既有小问题，与 dead 无直接关系，顺手修掉，`visual-audit` 仍 0）。

---

## 4. 硬门禁（四项贴原文）

```
$ node algorithms/scripts/dead-elements.js ch25
ch25  ✓  从未显示的元素   0  涉及 beat 0

合计 0 个从未显示的元素；有问题章节 0 个
```

```
$ node algorithms/scripts/visual-audit.js --strict ch25
ch25  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个
```

```
$ node algorithms/scripts/contrast-audit.js ch25
对比度 <2 的章节: 0/1
```

```
$ node verify_ch.js ch25
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

原文另存档：`audit/dead/gate-1-dead.txt`、`gate-2-strict.txt`、`gate-3-contrast.txt`、`gate-4-verify.txt`。

---

## 5. 三项指标不回退

用 `git show HEAD:algorithms/ch25/index.html`（修前版本）搭同构目录（`lib`、`audio` 软链）跑同一份 `verify_ch.js`，**修前、修后各跑 2 次**逐 beat 对表：

| beat | ratio 前 / 后 | 覆盖 前（2 次） | 覆盖 后（2 次） | demo 变色 前 / 后 |
| --- | --- | --- | --- | --- |
| intro | 0.90 / 0.90 | 0.900 0.900 | 0.900 0.900 | – |
| problem | 0.90 / 0.90 | 0.900 0.900 | 0.900 0.900 | – |
| structure | 0.90 / 0.90 | 0.900 0.900 | 0.900 0.900 | – |
| build_intro | 0.82 / 0.82 | 0.820 0.820 | 0.820 0.820 | – |
| build_demo | 0.90 / 0.90 | 0.920 0.900 | 0.900 0.900 | 5 / 5 |
| query_intro | 0.90 / 0.90 | 0.900 0.900 | 0.980 0.900 | – |
| query_demo | 0.90 / 0.90 | 0.900 0.900 | 0.900 0.900 | 6 / 6 |
| update_point | 0.90 / 0.90 | 0.900 0.900 | 0.900 0.900 | – |
| lazy_intro | 0.90 / 0.90 | 0.900 0.900 | 0.900 0.900 | – |
| lazy_demo | 0.90 / 0.90 | 0.900 0.900 | 0.900 0.960 | 2 / 2 |
| implementation | 0.90 / 0.90 | 0.900 0.900 | 0.900 0.900 | – |
| complexity | 0.90 / 0.90 | 0.900 0.900 | 0.900 0.900 | – |
| applications | 0.90 / 0.90 | 0.900 0.900 | 0.900 0.900 | – |
| vs_fenwick | 0.90 / 0.90 | 0.900 0.900 | 0.900 0.900 | – |
| summary | 0.88 / 0.88 | 0.880 0.880 | 0.880 0.880 | – |

两侧 `不达标 0 / 0 / 0`，15 个 beat 全「合格」；`ratio` 逐 beat 完全相同，`demo 变色` 计数完全相同。
> 「覆盖」列有 0.9~1.0 的**采样抖动**（旧面板用墙钟淡出，`verify_ch` 边采样边推进）。抖动是双向的：
> 修前出现过 `0.920`、修后出现过 `0.980` / `0.960`，**修后没有任何一个 beat 低于修前**。

---

## 6. 截图（同一 beat、同一 80% 时刻，修前 / 修后）

`problem` —— 数组格子里现在有数字了（旁白念的 `5 + 2 + 8 + 6 = 21` 对得上；位置 2 已按旁白改成 `7`）：

| 修前（格子空） | 修后（格子有数） |
| --- | --- |
| ![before](audit/dead/before-problem-80.png) | ![after](audit/dead/after-problem-80.png) |

其余 beat：

| beat | 修前 | 修后 |
| --- | --- | --- |
| `structure` | [before](audit/dead/before-structure-80.png) | [after](audit/dead/after-structure-80.png) |
| `build_intro` | –（修前与 problem 同类，只有数组、六个空格） | [after](audit/dead/after-build_intro-80.png) |
| `build_demo` | [before](audit/dead/before-build_demo-80.png) | [after](audit/dead/after-build_demo-80.png) |
| `query_demo` | [before](audit/dead/before-query_demo-80.png) | [after](audit/dead/after-query_demo-80.png) |
| `lazy_demo` | [before](audit/dead/before-lazy_demo-80.png) | [after](audit/dead/after-lazy_demo-80.png) |

`query_demo` 修前是 11 个纯色空方块（`[0,5]/36`、`[0,2]/9` … 全在 DOM 里、全是 0 度）；
修后每个节点都有区间与值，`√ 完全匹配` 才指得清是谁匹配谁。

---

## 7. 「归零」的诚实性

- 90 条**全部**是通过「补显示」修好的，**没有删任何元素**，`BEATS` 未增删，旁白讲的内容（数组值、节点区间、节点和、`总和/左半/右半`）现在都在画面上。
- 没有为了满足 `dead-elements` 而把元素藏到 `display:none` 的容器里（那样工具会跳过，属于作弊）。
- 改动只在 `index.html` 内：颜色常量 + 两个 helper + `evalTo` 包一层 + `lazy_demo` 两个标签。

## 8. 残留风险 / 未做

1. **`build_demo` 的树是倒着画的**：根节点在 `y=650`，叶子在 `y=500`，根在叶子层下方，连线全部交叉（见 `after-build_demo-80.png`）。
   这是本章原有的布局缺陷，`visual-audit` 只查文字压文字，所以不报。**本次不动它**（改布局等于重做这个 beat，超出「修 dead 元素」的边界）。
2. 本章 `'font-size'` / `'text-anchor'` / `'dominant-baseline'` 这套无效键还散落在正文三十多处（所以本章正文一律 30px、左对齐），
   同样属于既有缺陷，除本次必须碰的 helper 与 `lazy=2` 外**未动**。
3. 修好后 `build_intro` 末尾那行「节点格式: [start, end, sum]」（`COLOR_SECONDARY #764ba2` 画在 `#1d2b27`，ratio ≈ 2.2）
   是全章最暗的一行正文，`contrast-audit` 判过（阈值 2.0）但肉眼偏暗；若后续要提高可读性，改成 `TEXT_INK` 即可，本次未改。
