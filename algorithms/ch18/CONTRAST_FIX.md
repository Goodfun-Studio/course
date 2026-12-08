# ch18 文字对比度修复记录

章节：第十八章 活动选择问题（贪心算法）
审计：`node algorithms/scripts/contrast-audit.js ch18`（在 ~/course 下跑）

## 修前 / 修后

| 指标 | 修前 | 修后 |
|---|---|---|
| contrast-audit count | **84 条** | **0 条** |
| 最差对比度 | **1.34**（`#2c3e50` on `#1d2b27`，「✓ 变体：带权重需要动态规划」@summary） | —（无 <2.0 项） |

## 根因

本书跑在深色板上（`lib/engine.css`：`--board: #1d2b27` / `--panel: #22322d`，`--chalk: #ece8dc`），
本章把标题、问题描述、时间轴刻度、活动时段标注、伪代码行、证明步骤的 fill 全写成浅色板墨色
`TEXT_COLOR = '#2c3e50'`。`#2c3e50` on `#1d2b27` = **1.34**（AA 大字要 3.0）。summary beat 的 7 条
✓ 结论几乎整屏不可读。`lib/book.css` 里的浅色板配置是文件头注释里的模板示例，未生效，本次未动。

## 改动（只改文字 fill，未改字号 / 未删字 / 未改结构）

```js
const TEXT_COLOR = '#2c3e50';    // 深色文字（只用于描边、浅色卡片上的字）
const TEXT_INK = '#ece8dc';      // 深色板上的正文/标题（= engine.css 的 --chalk）
```

| 原 fill | 新 fill | 处数（源码站点） |
|---|---|---|
| `fill: TEXT_COLOR` | `fill: TEXT_INK` | **36 处** |
| `const color = isConclusion ? PROOF_COLOR : TEXT_COLOR`（proof beat 正文，经变量传给 fill） | `… : TEXT_INK` | **1 处** |
| 合计 | | **37 处** |

36 处直接 `fill` + 1 处经变量（proof beat 的 5 行「假设/设/因为/构造/结果」共用这个变量，
另一分支 `isConclusion` 走 `PROOF_COLOR` 不动）。

对比度：#ece8dc on #1d2b27 = **12.01**；on #22322d = **10.97**。

### 保持深色 / 保持原样、没有改的地方

- **描边不动**：`drawActivity` 的活动矩形、`drawTimeline` 的时间轴线与刻度线、`drawBox` 的框
  （`stroke: TEXT_COLOR`）全部保持原值 —— 它们是形状描边，换成浅墨会变成白框糊在彩条上。
- **活动条/方块里的标签**本来就是 `fill: '#fff'`（彩底上），不涉及本次问题。
- **彩色文字**（`SELECTED` / `REJECTED` / `CANDIDATE` / `HIGHLIGHT` / `PROOF_COLOR` / `NEUTRAL` /
  `TIMELINE_BG`）在深底上可读（如 #2ecc71 on #1d2b27 = 7.00），保持原色以保留颜色语义。
- **半透明色块内部的正文按深底处理**：`greedy-concept`（opacity 0.2）、`applications`（0.15）、
  `variants`（0.12）这些色块渲出来仍是深色（20% 彩 + 80% 板底），所以里面的
  「每一步都做最优选择」等句子必须用浅墨 —— 已换 `TEXT_INK`。
  （contrast-audit 只按 rect 的 fill 属性算、不看 opacity，这几处它其实是"漏判"的，
  但按指令「自己截图复核」，这里按真实渲染色处理。）
- 本章没有「浅色卡片上写深字」的场景，所以没有任何一处需要保留 `#2c3e50` 作正文色。

## 硬门禁（原文）

1) contrast-audit：

```
$ node algorithms/scripts/contrast-audit.js ch16 ch17 ch18
对比度 <2 的章节: 0/3
```

2) verify_ch：

```
$ node verify_ch.js ch18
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

- 修前：`algorithms/ch18/audit/contrast/ch18-summary-before.png`（@summary，7 条 ✓ 结论基本不可见）
- 修后：`algorithms/ch18/audit/contrast/ch18-summary-after.png`

## 附：本章**未**处理、需要单独立项的另一个问题（不是对比度）

**13 个 beat 里 12 个的标题永远不显示**（只有 intro 的标题做了 tw 淡入）：标题写成 `T(p, '…', { …, o: 0 });` 之后**没有任何 `tw` 淡入**，
opacity 停在 0（如 `problem-definition` 的「问题定义」、`proof` 的「正确性证明（交换论证）」、
`summary` 的「总结」）。contrast-audit 跳过 opacity ≤ 0.4 的元素、visual-audit 不看 opacity，
两套门禁都不报；截图顶部那块空白就是它。修法一行一个 beat：
`const title = T(...); tw(title, { o: 1 }, 0);`。按本次任务边界我**没有动**，请指派单独立项。
