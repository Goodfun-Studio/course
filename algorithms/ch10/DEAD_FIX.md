# ch10 · 修掉「建了但从未显示」的元素

> 判据工具：`node algorithms/scripts/dead-elements.js ch10`
> 每 beat 采 10 个时刻；报「仍在 DOM、可见内容非空、但从未有哪一刻有效 opacity > 0.5」的元素。
> **修复前 1 → 修复后 0**（本轮合计 12 章：33 → 0）

`divide-conquer`（分治思想）的「合」这一步整段落空：

```js
const mergeArrow1 = drawArrow(p, 650, 660, 750, 700, MERGED_COLOR);
tw(mergeArrow1, { o: 1 }, 15.0, 0.4);      // ← 15.0
const result = T(p, '[2, 3, 4, 5, 6, 7, 8, 9]', { …, o: 0 });
tw(result, { o: 1 }, 15.5, 0.7);           // ← 15.5
```

本 beat 旁白 15.53 秒。箭头刚露头就换 beat，合并结果那行数**根本没出现**：
分（分/治/合）三个圈讲完了，最关键的「合并成 [2…9]」在画面上是空的。

## 逐条

| beat | 元素 | 为什么从没显示 | 怎么修 |
|---|---|---|---|
| `divide-conquer` | `<text>`「[2, 3, 4, 5, 6, 7, 8, 9]」 | 排期 15.5 贴在 beat 末端 15.53，淡入没开始就换 beat | 合并这段整体前移：箭头 15.0→13.2、结果 15.5→13.8（讲完「合」还有 1.7 秒） |

## 门禁（四项，原文）

```
$ node algorithms/scripts/dead-elements.js ch10
ch10  ✓  从未显示的元素   0  涉及 beat 0

$ node algorithms/scripts/visual-audit.js --strict ch10
ch10  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

$ node algorithms/scripts/contrast-audit.js ch10
对比度 <2 的章节: 0/1

$ node verify_ch.js ch10
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

全部 12 章的一次性自检记录：`algorithms/audit/deadfix-gates.txt`

---

只改了本章 `index.html`；未动 `lib/`、`narration.zh.json`、`timings`、`mp3`，未增删 beat。
