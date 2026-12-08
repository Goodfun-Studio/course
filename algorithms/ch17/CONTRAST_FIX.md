# ch17 文字对比度修复记录

章节：第十七章 KMP 字符串匹配算法
审计：`node algorithms/scripts/contrast-audit.js ch17`（在 ~/course 下跑）

## 修前 / 修后

| 指标 | 修前 | 修后 |
|---|---|---|
| contrast-audit count | **47 条** | **0 条** |
| 最差对比度 | **1.34**（`#2c3e50` on `#1d2b27`，「简单的想法，巧妙的实现，优雅」@finish） | —（无 <2.0 项） |

## 根因

本书跑在深色板上（`lib/engine.css`：`--board: #1d2b27` / `--panel: #22322d`，`--chalk: #ece8dc`），
本章把标题、代码行、解释句的 fill 全写成了浅色板的墨色 `TEXT_COLOR = '#2c3e50'`。
`#2c3e50` on `#1d2b27` = **1.34**（AA 大字要 3.0）——最要命的是 `code` beat 的 21 行 Python 代码，
基本等于没写。`lib/book.css` 里的浅色板配置是文件头注释里的模板示例，未生效，本次未动。

## 改动（只改文字 fill，未改字号 / 未删字 / 未改结构）

```js
const TEXT_COLOR = '#2c3e50';       // 深色文字（只用于描边、浅色卡片上的字）
const TEXT_INK = '#ece8dc';         // 深色板上的正文/标题（= engine.css 的 --chalk）
```

| 原 fill | 新 fill | 处数（源码站点） |
|---|---|---|
| `fill: TEXT_COLOR` | `fill: TEXT_INK` | **35 处** |

对比度：#ece8dc on #1d2b27 = **12.01**；on #22322d = **10.97**。

### 保持深色、没有改的地方（这批文字本来就在浅底上）

- `function drawChar(..., bgColor = BG_GRAY, textColor = TEXT_COLOR)` 的**默认 textColor 保持 `#2c3e50`**：
  这个字符卡片的底是 `BG_GRAY = #ecf0f1`（近白），深字在浅底上是对的，`#2c3e50` on `#ecf0f1` = **9.57**。
  受影响的调用点（**保持深字**，contrast-audit 也不会误判，它按卡片 #ecf0f1 算）：
  - `drawChar(p, ..., text[i])`（naive beat 文本卡片，走默认 textColor）
  - `drawChar(p, 70 + i * 28, textY, text[i], BG_GRAY, TEXT_COLOR)`（matching-demo beat 文本卡片，显式传深色）
  - 其余 `drawChar(..., PATTERN_COLOR/NEXT_BG, '#fff')` 本来就是白字在彩底上，不涉及。
- **描边不动**：`stroke: TEXT_COLOR`（字符框、色块边框）保持原值；框在浅底/彩底上，深描边是它的设计意图。
- **彩色文字**（`MATCH_COLOR` / `MISMATCH_COLOR` / `NEXT_BG` / `POINTER_COLOR` / `CURRENT_COLOR`）
  在深底上可读，保持原色保留语义。

## 硬门禁（原文）

1) contrast-audit：

```
$ node algorithms/scripts/contrast-audit.js ch16 ch17 ch18
对比度 <2 的章节: 0/3
```

2) verify_ch：

```
$ node verify_ch.js ch17
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

3) visual-audit：

```
$ node algorithms/scripts/visual-audit.js ch16 ch17 ch18
ch16  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch17  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch18  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
合计 0 条；有问题章节 0 个
```

## 截图（修前最差 beat / 修后同 beat）

- 修前：`algorithms/ch17/audit/contrast/ch17-finish-before.png`（@finish，1.34，底下一句「简单的想法…」几乎不可见）
- 修后：`algorithms/ch17/audit/contrast/ch17-finish-after.png`

## 附：本章**未**处理、需要单独立项的另一个问题（不是对比度）

**14 个 beat 里 13 个的标题永远不显示**：标题写成 `T(p, '…', { …, o: 0 });` 之后**没有任何 `tw` 把它淡入**，
opacity 停在 0。contrast-audit（跳过 opacity ≤ 0.4 的元素）和 visual-audit（不看 opacity）都看不见它，
所以两套门禁都不会报；截图里顶部那块空白就是它。
证据：`ch17/finish`、`ch17/kmp-idea` 的截图里都没有章节标题；源码 grep：本章只有 1 处
`const title = T(p …)` + `tw(title, {o:1}, 0)`（intro beat，这个正常），其余 13 个 beat 的标题裸奔。
修法是一行一个 beat：`const title = T(...); tw(title, { o: 1 }, 0);`。
按本次任务边界（只改文字 fill、不增删 beat）我**没有动**，请指派单独立项。
