# ch16 文字对比度修复记录

章节：第十六章 深度优先搜索（DFS）
审计：`node algorithms/scripts/contrast-audit.js ch16`（在 ~/course 下跑）

## 修前 / 修后

| 指标 | 修前 | 修后 |
|---|---|---|
| contrast-audit count | **114 条** | **0 条** |
| 最差对比度 | **1.34**（`#2c3e50` on `#1d2b27`，「🔄 强连通分量：Kosar」@finish） | —（无 <2.0 项） |

## 根因

本书跑在深色板上（`lib/engine.css`：`--board: #1d2b27` / `--panel: #22322d`，`--chalk: #ece8dc`），
而本章把所有正文/标题的 fill 写成了浅色板才该用的墨色 `TEXT_COLOR = '#2c3e50'`。
`#2c3e50` on `#1d2b27` = **1.34**，AA 要求大字 3.0 —— 截图里标题和正文就是「几乎看不见」。

注意：`lib/book.css` 里那段 `--board: #fbfaf5; --chalk: #1d1d1f;` 是文件头注释里的模板示例（原文
写「Settings (uncomment to use)」），**未生效**，本次没有动它，也不需要动。

## 改动（只改文字 fill，未改字号 / 未删字 / 未改结构）

新增一个浅墨常量，`TEXT_COLOR` 保留原样（它还负责描边，不能动）：

```js
const TEXT_COLOR = '#2c3e50';   // 深色文字（只用于描边、浅色卡片上的字，别当深底上的正文色）
const TEXT_INK = '#ece8dc';     // 深色板上的正文/标题（= engine.css 的 --chalk）
```

| 原 fill | 新 fill | 处数（源码站点） |
|---|---|---|
| `TEXT_COLOR`（`#2c3e50`） | `TEXT_INK`（`#ece8dc`） | **28 处** |

对比度：#ece8dc on #1d2b27 = **12.01**；on #22322d = **10.97**（都远超 AA 3.0 / AAA 7.0）。

### 保持深色、没有改的地方

- **描边不动**：节点圆、边、栈框、色块的 `stroke: TEXT_COLOR` 和边动画的 `c_stroke: TEXT_COLOR`
  全部保持原值（本章没有浅色卡片，文字只要不是描边就都换了）。
- **节点里的字**本来就是 `#fff`（在 灰/橙/绿 圆底上），本来就是亮的，不涉及本次问题。
- **彩色文字**（`fill: VISITING` / `STACK_BG` / `EDGE_ACTIVE` 等）在深底上是可读的，与
  contrast-audit 的 <2.0 门槛无关，保持原色以保留颜色语义。
- 本章无「浅色卡片上写深字」的场景，所以没有任何一处需要保留 `#2c3e50` 作正文色。

## 硬门禁（原文）

1) contrast-audit：

```
$ node algorithms/scripts/contrast-audit.js ch16 ch17 ch18
对比度 <2 的章节: 0/3
```

2) verify_ch：

```
$ node verify_ch.js ch16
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

- 修前：`algorithms/ch16/audit/contrast/ch16-finish-before.png`（@finish，1.34）
- 修后：`algorithms/ch16/audit/contrast/ch16-finish-after.png`

## 附：本次**未**处理、需要单独立项的问题

本章标题正常淡入（每个 `const title = T(...)` 后都有 `tw(title, {o:1}, 0)`），无遗留。
（ch17 / ch18 有标题永不显示的问题，见那两章的记录。）
