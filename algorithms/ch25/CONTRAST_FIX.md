# ch25 文字对比度修复（CONTRAST_FIX）

章节：第二十五章 线段树 Segment Tree
范围：仅 `algorithms/ch25/index.html`。`lib/`、`narration.zh.json`、`timings`、`audio/` 均未改动；beat 无增删。

## 1. 问题

`node algorithms/scripts/contrast-audit.js ch25` 修前 **66 条** 文字 WCAG 对比度 < 2.0，最差 **1.34**
（`#2c3e50` on `#1d2b27`），典型一条：

```
ch25   66 条  最差 1.34  #2c3e50 on #1d2b27  「• 平衡了查询和更新效率」 @summary
```

## 2. 根因

本书跑在**深色板**上（`lib/engine.css`：`--chalk: #ece8dc`，板底 `#1d2b27`），
而本章把**浅色板墨色** `COLOR_TEXT = '#2c3e50'` 当作板上文字色在用。
`COLOR_TEXT` 在本章有两个用途：

| 用途 | 是否要改 |
| --- | --- |
| `fill:` 文字色（41 处，写在深色板上） | **要改** |
| `stroke:` 节点/单元格描边（第 62、88 行） | 不改（是描边，不是字） |
| `fill:` 写在浅灰数组单元 `COLOR_ARRAY = #ecf0f1` 上的数字（第 67 行） | 不改（浅底深字本来就对） |

## 3. 改法

保留 `COLOR_TEXT` 原值不动（描边和浅底文字继续用它），新增深色板墨色常量：

```js
const COLOR_TEXT = '#2c3e50';
const TEXT_INK = '#ece8dc';   // 深色板上的正文墨色（COLOR_TEXT 是浅色板墨色，勿用于板上文字）
```

然后把**文字处**逐处换成 `TEXT_INK`，共 **41 个 fill 站点**：

- `fill: COLOR_TEXT` → `fill: TEXT_INK`：41 处
- 第 67 行浅灰单元里的数字**保持** `COLOR_TEXT`（不动）
- `stroke: COLOR_TEXT`：2 处**保持**（不动）

同类改用 `#9aaba3`（次）的场景本章不存在——这 41 处原本都写作主文字色 `#2c3e50`，作者意图就是"板上正文"，因此统一给主墨色 `#ece8dc`。

`tl()` 包装层说明：本章 `tl()` 是透传给 `tw()` 的包装，`fill` 走的是 `T()` 的 options 对象，**不经过** `tl()`，所以只改 `T()` 的 `fill` 即可，无需动 `tl()`/`tw()`。

未改字号、未删字、未改任何文案。

## 4. 硬门禁（贴原文）

### 4.1 `node algorithms/scripts/contrast-audit.js ch25 ch26 ch28`

```
对比度 <2 的章节: 0/3
```

### 4.2 `node verify_ch.js ch25` 末行

```
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

### 4.3 `node algorithms/scripts/visual-audit.js --strict ch25 ch26 ch28`

```
ch25  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch26  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch28  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个
```

## 5. 三项指标不回退

`verify_ch.js ch25` 修前（git HEAD）/ 修后同一条件下跑出的逐 beat 覆盖值一致，
`比值/覆盖/demo变色` 三项修前修后均为 `不达标 0`；所有 beat 均「合格」。
（注：该脚本「覆盖」列会因残余 DOM/采样先后在 0.70–1.00 间小幅浮动；已用同一文件重复跑 3 次确认 0.912 等值稳定复现，且 git HEAD 与修后文件在相同条件下逐项相同。）

## 6. 截图（修前 / 修后，同一 beat，100%）

| beat | 修前 | 修后 |
| --- | --- | --- |
| `query_intro` | [before_ch25_query_intro.png](audit/contrast/before_ch25_query_intro.png) | [after_ch25_query_intro.png](audit/contrast/after_ch25_query_intro.png) |
| `summary` | [before_ch25_summary.png](audit/contrast/before_ch25_summary.png) | [after_ch25_summary.png](audit/contrast/after_ch25_summary.png) |

修前：标题、操作说明、要点全在深板上几乎不可见；修后：同一位置全部清晰可读，浅灰数组单元里的深色数字保持原样。

---

> 截图说明：左上角灰底横幅「声音无法播放。课程将借助屏幕上的文字继续。」是 headless 无音频设备时的
> 引擎提示，**修前/修后两张都有**，与本次改动无关。
