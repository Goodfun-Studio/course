# ch26 文字对比度修复（CONTRAST_FIX）

章节：第二十六章 树状数组 Fenwick Tree
范围：仅 `algorithms/ch26/index.html`。`lib/`、`narration.zh.json`、`timings`、`audio/` 均未改动；beat 无增删。

## 1. 问题

`node algorithms/scripts/contrast-audit.js ch26` 修前 **34 条** 文字 WCAG 对比度 < 2.0，最差 **1.34**
（`#2c3e50` on `#1d2b27`），典型一条：

```
ch26   34 条  最差 1.34  #2c3e50 on #1d2b27  「适合单点修改+区间求和的场景」 @summary
```

## 2. 根因

本书跑在**深色板**上（`lib/engine.css`：`--chalk: #ece8dc`，板底 `#1d2b27`），
而本章把**浅色板墨色** `DARK_COLOR = '#2c3e50'`（注释写着"深色（文字）"）当作板上文字色在用。

`DARK_COLOR` 在本章同时是**描边色**和**浅色卡片上的深字色**，因此**绝不能改常量本身**：

| 用途 | 是否要改 |
| --- | --- |
| `fill:` 文字色写在深色板上（19 处） | **要改** |
| `stroke: DARK_COLOR` 描边（节点/单元格/表格，多处） | 不改 |
| `fill: DARK_COLOR` 箭头 marker 多边形（createArrowMarker） | 不改 |
| `fill: DARK_COLOR` 写在浅灰卡片 `LIGHT_BG = #ecf0f1` 上的字（问题框、代码块、方法一二、应用、对比表等） | 不改（浅底深字本来就对） |

## 3. 改法

保留 `DARK_COLOR` 原值不动，新增深色板墨色常量：

```js
const DARK_COLOR = '#2c3e50';         // 深色（描边/浅色卡片上的字）
const TEXT_INK = '#ece8dc';           // 深色板上的正文墨色
```

**19 个文字站点**逐处换掉（`fill: DARK_COLOR` → `fill: TEXT_INK`），其余保持原样：

- 16 处 beat 标题（intro / problem / definition / lowbit / structure / update-demo / update-code / query-demo / query-code / complexity / init / applications / comparison / summary 等）
- 2 处行内说明（`lowbit 示例计算：`、`lowbit(n) = n & (-n)` 列表）
- 1 处三目：`fill: isLast ? '#fff' : DARK_COLOR` → `TEXT_INK`
  （表格单元格底色是 `#3498db` 一类饱和色，深墨在饱和色上只有 ~1.9，换成板上墨色后提升到 ~3.5）

`DARK_COLOR` 常量本身**一个字都没动**，所以所有描边、箭头、浅色卡片上的深字都保住了。

未改字号、未删字、未改任何文案。

## 4. 顺带修掉的 1 处历史 OVERLAP（非本次对比度引入）

`visual-audit --strict` 修前在 `init` 有一处历史重叠（git HEAD 上同样存在，与颜色无关）：

```
[OVERLAP] init@100%  「if (j <= n) tree[j」×「}」同一行横向交叠 5px
```

方法二代码块里，`}` 被写在最后一行 `if (...)` 的同一行（`x: 240, y: 154`），压到了 if 语句尾部；
而方法一的 `}` 是单独一行的写法。已照方法一的格式修正：

- `T(method2G, '}', { x: 240, y: 154, ... })` → `{ x: 40, y: 182, ... }`（单独成行、与上方代码左对齐）
- 承载它的浅灰卡片高度 `180` → `200`，确保 `}` 仍落在浅色卡片内（深字留在浅底上，不落到深板上）

## 5. 硬门禁（贴原文）

### 5.1 `node algorithms/scripts/contrast-audit.js ch25 ch26 ch28`

```
对比度 <2 的章节: 0/3
```

### 5.2 `node verify_ch.js ch26` 末行

```
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

### 5.3 `node algorithms/scripts/visual-audit.js --strict ch25 ch26 ch28`

```
ch25  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch26  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch28  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个
```

## 6. 三项指标不回退

`verify_ch.js ch26` 修前（git HEAD）/ 修后在同一条件下逐 beat 覆盖值**完全相同**
（已做 A/B：把 HEAD 版本另存同目录跑同一段测量逻辑，两次重复，输出一致）：
`比值不达标 0, 覆盖不达标 0, demo无变色 0`，所有 beat 均「合格」。

> 说明：中途有一次批量运行给出过偏高数值（如 `problem 1.000`），经同一文件重复跑 3 次 + HEAD/修后 A/B 复核，确认是该脚本「覆盖」列（最后一次可见变化时刻 / beat 时长）的采样浮动，与本次改动无关；修后稳定值仍远高于 0.70 阈值。

## 7. 截图（修前 / 修后，同一 beat，100%）

| beat | 修前 | 修后 |
| --- | --- | --- |
| `lowbit` | [before_ch26_lowbit.png](audit/contrast/before_ch26_lowbit.png) | [after_ch26_lowbit.png](audit/contrast/after_ch26_lowbit.png) |
| `init` | [before_ch26_init.png](audit/contrast/before_ch26_init.png) | [after_ch26_init.png](audit/contrast/after_ch26_init.png) |
| `summary` | [before_ch26_summary.png](audit/contrast/before_ch26_summary.png) | [after_ch26_summary.png](audit/contrast/after_ch26_summary.png) |

`init` 那组同时可看：方法一/方法二各自的浅灰代码卡片仍是深字，`}` 已单独成行且不再压字。

---

> 截图说明：左上角灰底横幅「声音无法播放。课程将借助屏幕上的文字继续。」是 headless 无音频设备时的
> 引擎提示，**修前/修后两张都有**，与本次改动无关。
