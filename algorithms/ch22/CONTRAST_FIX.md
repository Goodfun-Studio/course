# ch22 文字对比度修复（CONTRAST_FIX）

章节：第二十二章 霍夫曼编码（Huffman Coding）
改动文件：`algorithms/ch22/index.html`（唯一改动文件）
日期：2025-12-08

## 1. 结论

| 项目 | 修前 | 修后 |
|---|---|---|
| `contrast-audit`（阈值 2.0） | **78 条**，最差 1.34（`#2c3e50` on `#1d2b27`） | **0 条** |
| `verify_ch.js ch22` | 比值 0 / 覆盖 0 / demo无变色 0 / JS错误 无 | 一致，**不回退** |
| `visual-audit --strict ch22` | OVERLAP 0 / OUTSIDE 0 / ORIGIN 0 / EMPTY 0 / ERROR 0 | 一致，**不回退** |

## 2. 根因

本书跑**深色板**（`lib/engine.css`：`--chalk: #ece8dc`，板底 `#1d2b27`），本章却套用了**浅色板模板**的墨色 `#2c3e50` 当文字色 → WCAG 对比度 1.34，肉眼几乎不可见。

`lib/book.css` 里那段浅色板是文件头注释中的模板示例（"Settings (uncomment to use)"），未生效，**未改动**。

## 3. 改了什么（只改文字 fill）

### 3.1 新增常量（`TEXT_COLOR` 本身保留，仍用于描边）

```js
const TEXT_COLOR   = '#2c3e50';   // 只留给浅色卡片上的字与图形描边（板上文字不要用它）
const TEXT_LIGHT   = '#ece8dc';   // 深色板上的主文字色（= engine 的 --chalk）
const TEXT_MUTED   = '#9aaba3';   // 深色板上的次要文字色（= engine 的 --dim）：代码注释、附注
const TEXT_ON_FILL = '#1b2320';   // 亮色实底块上的字（= engine 的 --on-fill）
```

- `TEXT_COLOR` 仍被 4 处 `stroke: TEXT_COLOR` 使用（节点圆描边等），**常量本身与这些描边都没动**。

### 3.2 43 处文字 fill

| 用途 | 改为 | 处数 |
|---|---|---|
| 板上标题 / 正文 / 标签 / 箭头 / 表格 / 代码行 | `TEXT_LIGHT` `#ece8dc` | 39 |
| 代码块的**注释行**（行首 `#`，一处按行分支） | `TEXT_MUTED` `#9aaba3` | 1 处分支（本章代码里只有 1 行注释） |
| prefix-code 的 `0 / 01 / 10 / 11`、optimality 的步骤名与正文 | `TEXT_ON_FILL` `#1b2320` | 3 |

### 3.3 顺手修掉的「同色字压在实底彩块上」（0 处已归零）

`prefix-code`（8 个码字）与 `optimality`（6 个步骤名）原本把字色写成和色块**同一个** accent 色，而色块声明 `opacity: 0.15/0.2` 又被 `tw(box, { o: 1 })` 推成**不透明实底**（`st()` 初值 `o=1`，tween 从 1 到 1），于是字色 = 底色，实测对比度 **1.00，完全看不见**（见对照图 `before-ch22-prefix-code.jpg` 的绿框/红框里是空的）。

修法仍在「只改文字 fill」范围内：这两处的字改成 `#1b2320`（engine 的 `--on-fill`，深字压亮块），**没有改字号、没有删字、没有动色块几何**。修后 ratio：绿块 9.5、蓝块 5.1、紫块 6.1、红块 4.2、青块 4.9。

### 3.4 没有动的

字号、文案、beat 数量、`audio/zh/timings.*`、`narration.zh.json`、mp3、`lib/`、`lib/book.css`。

## 4. 门禁证据（原文）

```
$ node algorithms/scripts/contrast-audit.js ch22 ch23
对比度 <2 的章节: 0/2
```
（修前：`ch22   78 条  最差 1.34  #2c3e50 on #1d2b27  「贪心思想的经典案例，信息论在」 @limitations` / `ch23  105 条 …` / `对比度 <2 的章节: 2/2`）

```
$ node verify_ch.js ch22
  limitations               | 1.01 ✓ | 0.938 ✓ |   -  ✓ | 合格
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

```
$ node algorithms/scripts/visual-audit.js --strict ch22 ch23
ch22  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
```

## 5. 逐 beat 修前条数（`contrast-audit` 口径）

| beat | 修前 | 修后 |
|---|---|---|
| intro | 5 | 0 |
| fixed-length | 12 | 0 |
| variable-length | 1 | 0 |
| prefix-code | 1 | 0 |
| huffman-tree-demo | 3 | 0 |
| tree-to-code | 2 | 0 |
| encode-decode-demo | 8 | 0 |
| implementation | 16 | 0 |
| complexity | 15 | 0 |
| optimality | 1 | 0 |
| applications | 7 | 0 |
| limitations | 7 | 0 |
| **合计** | **78** | **0** |

## 6. 修前/修后对照截图（同 beat、同时间点）

目录：`algorithms/ch22/audit/contrast/`

| beat（取样时刻） | 修前 | 修后 |
|---|---|---|
| intro（90%） | [before-ch22-intro.jpg](audit/contrast/before-ch22-intro.jpg) | [after-ch22-intro.jpg](audit/contrast/after-ch22-intro.jpg) |
| implementation（90%） | [before-ch22-implementation.jpg](audit/contrast/before-ch22-implementation.jpg) | [after-ch22-implementation.jpg](audit/contrast/after-ch22-implementation.jpg) |
| optimality（100%） | [before-ch22-optimality.jpg](audit/contrast/before-ch22-optimality.jpg) | [after-ch22-optimality.jpg](audit/contrast/after-ch22-optimality.jpg) |
| prefix-code（95%） | [before-ch22-prefix-code.jpg](audit/contrast/before-ch22-prefix-code.jpg) | [after-ch22-prefix-code.jpg](audit/contrast/after-ch22-prefix-code.jpg) |

## 7. 额外核验（比审计更严：按"真实最上层底色"算）

审计工具对每个字取「板底色 + 覆盖它的形状」里的**最好值**，且不认 `opacity`，所以会漏掉「字色=实底色」这类。另写了一次真实底色体检（每 beat 采 40 个时间点，取覆盖该字中心的最上层形状、按 `opacity` 混合后算 WCAG）：

- 本轮改过的字色（`#ece8dc` / `#9aaba3` / `#1b2320`）：**全部 ≥ 3.0**（AA 大字号线），0 例外。
- 全量（含未改动字色）：**0 条 < 2.0**。

## 8. 留给 Master 定的残留（不影响本轮门禁）

1. **根因其实在 tween**：本章多处 `mk('rect', { fill: color, opacity: 0.15/0.2, … })` 之后又 `tw(box, { o: 1 })`，`st()` 的 `o` 初值是 1，tween 从 1→1，把声明的半透明**当场推成不透明**。设计意图（淡色卡片 + accent 字）因此从未生效，`prefix-code` / `optimality` 变成实心亮块。
   - 若哪天把半透明还原（把色块放进 group 再 `tw(group)`），这两处的字色应改回 `TEXT_LIGHT` 或原 accent 色，`#1b2320` 会变成深字压暗底。
   - 同款模式还出现在 `encode-decode-demo`（`srcBoxes`，A/B/C/D 块），本章其余处未受影响。
2. `lib/book.css` 头部那段浅色板模板示例仍在，按指示**未动**。
