# ch28 文字对比度修复（CONTRAST_FIX）

章节：第二十八章 矩阵链乘法 Matrix Chain Multiplication
范围：仅 `algorithms/ch28/index.html`。`lib/`、`narration.zh.json`、`timings`、`audio/` 均未改动；beat 无增删。

## 1. 问题

`node algorithms/scripts/contrast-audit.js ch28` 修前 **104 条**（三章里最严重），最差 **1.34**
（`#2c3e50` on `#1d2b27`）：

```
ch28  104 条  最差 1.34  #2c3e50 on #1d2b27  「矩阵链乘法」 @finish
```

## 2. 根因

本书跑在**深色板**上（`lib/engine.css`：`--chalk: #ece8dc`，板底 `#1d2b27`），
而本章把**浅色板墨色** `const DARK = '#2c3e50'` 当成板上文字色，用了上百次。

**关键风险：`DARK` 在本章同时是形状描边和浅色卡片底上的文字色，改常量会让深色卡片变浅、整页失真。**

| `DARK` 的用途 | 是否要改 |
| --- | --- |
| `fill:` 文字色写在深色板上（59 处） | **要改** |
| `stroke: DARK` 描边（矩阵卡片、DP 单元格） | 不改 |
| `fill: DARK` 写在浅色卡片上的字（`#d6eaf8` / `#fef9e7` / `#d5f5e3` / `#e8f8f5` / `LIGHT_BG #ecf0f1`） | 不改（浅底深字本来就对） |
| `fill: DARK` 在 `drawDPCell()` 里（默认底 `LIGHT_BG`） | 不改 |

`lib/book.css` 文件头那段浅色板样式是注释里的**模板示例**（"Settings (uncomment to use)"），
从未生效、也不是坏的，**未动**。

## 3. 改法

**`DARK` 常量一个字都没动**，新增深色板墨色常量：

```js
const DARK      = '#2c3e50';
const TEXT_INK  = '#ece8dc';   // 深色板上的正文墨色（DARK 只用于描边/浅色卡片上的字）
```

然后逐处把**深板上的文字**换掉，共 **59 个站点**，全部是 `T(...)` 的 `fill`：

- 各 beat 标题（问题定义 / DP 状态定义 / 状态转移方程 / DP 表格填充顺序 / DP 表格填充演示 /
  代码实现 / 回溯最优括号方案 / 实际应用 / DP 问题对比 / 优化策略 / 问题变体 / intro / finish 等）
- 正文/说明句（`结合律成立…`、`乘法次数可能相差数十倍`、`对所有 k ∈ [i,j-1] 枚举…`、
  `逐步填充每个格子`、`递归左右两部分…`、`计算代价，更新最小值，记录分割点 s[i][j]` 等）
- DP 表格的坐标轴表头与行列号（`T(hdrGrp, String(i), …)`、`T(p, String(i), …)`）
- 代码块每一行（`T(codeGrp, line, …)`）
- 变体/应用条目（`首尾相连，枚举断开点`、`矩阵可转置，扩展状态空间`…）
- 公式与运算符（`×`、`dp[i][j] 表示区间 [i,j] 的最优解`）

保留下来的 `fill: DARK` 全部是写在浅色卡片上的深字（如 `#fef9e7` 卡片内 `O(n³) 已是最优解`、
`#d5f5e3` 卡片内 `s[1][4]=3 → 最优分割在 k=3`、`#d6eaf8` 卡片内说明），以及 `drawDPCell()` 的单元格文字。

未改字号、未删字、未改任何文案。

## 4. 顺带修掉的 3 处历史 OVERLAP（非本次对比度引入）

`visual-audit --strict` 修前在 `backtrack` 有 3 条历史重叠（git HEAD 上同样存在、与颜色无关）：

```
[OVERLAP] backtrack@60%   「const left  = prin」×「递归左右两部分，用括号括起来」同一行横向交叠 22px
[OVERLAP] backtrack@80%   「const left  = prin」×「递归左右两部分，用括号括起来」同一行横向交叠 22px
[OVERLAP] backtrack@100%  「const left  = prin」×「递归左右两部分，用括号括起来」同一行横向交叠 22px
```

代码块右边界到 x≈400，而旁注居中对齐在 `x: 560`（左边界≈378），压住了最长那行代码。
把旁注右移避让，其余不动：

- `recNote` `x: 560` → `x: 620`（左边界移到 ≈432，与代码块留出 32px 间隙）

## 5. 硬门禁（贴原文）

### 5.1 `node algorithms/scripts/contrast-audit.js ch25 ch26 ch28`

```
对比度 <2 的章节: 0/3
```

### 5.2 `node verify_ch.js ch28` 末行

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

`verify_ch.js ch28` 修前（git HEAD）/ 修后同一条件下：`比值不达标 0, 覆盖不达标 0, demo无变色 0`，
所有 beat 均「合格」。

## 7. 截图（修前 / 修后，同一 beat，100%）

| beat | 修前 | 修后 |
| --- | --- | --- |
| `intro` | [before_ch28_intro.png](audit/contrast/before_ch28_intro.png) | [after_ch28_intro.png](audit/contrast/after_ch28_intro.png) |
| `backtrack` | [before_ch28_backtrack.png](audit/contrast/before_ch28_backtrack.png) | [after_ch28_backtrack.png](audit/contrast/after_ch28_backtrack.png) |

`intro` 是最直观的一组：修前标题「矩阵链乘法」、各矩阵维度标签 `10×20…`、`×` 运算符、
「乘法次数可能相差数十倍」全部隐在深板上；修后同一位置全部可读，而蓝底矩阵卡片里的白字
（`A` / `0×0`）保持原样。
`backtrack` 可同时验证：浅绿结果卡片 `s[1][4]=3 → 最优分割在 k=3` **仍是深字**（未被误改），
且旁注已不与代码行重叠。

---

> 截图说明：左上角灰底横幅「声音无法播放。课程将借助屏幕上的文字继续。」是 headless 无音频设备时的
> 引擎提示，**修前/修后两张都有**，与本次改动无关。
