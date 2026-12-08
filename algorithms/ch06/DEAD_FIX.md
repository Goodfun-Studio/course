# ch06 · 修掉「建了但从未显示」的元素

> 判据工具：`node algorithms/scripts/dead-elements.js ch06`
> 每 beat 采 10 个时刻；报「仍在 DOM、可见内容非空、但从未有哪一刻有效 opacity > 0.5」的元素。
> **修复前 1 → 修复后 0**（本轮合计 12 章：33 → 0）

`partition` 里 pivot 的指认：柱子下面的箭头会淡入，**箭头底下的「pivot」两个字不会**。

```js
if (i === pivotIndex) {                       // drawBars() 里
  const arrow = path(g, `M… L…`, { …, opacity: 0 });
  tw(arrow, { o: 1 }, 0.1, 0.4);
  T(g, 'pivot', { x: bx + barW/2, y: y + 55, size: 20, fill: PIVOT, …, o: 0 });  // ← 到死都是 0
}
```

旁白「① 选一个基准值（pivot）」时画面上只有一支孤零零的箭头，指着一个没有名字的柱子。

## 逐条

| beat | 元素 | 为什么从没显示 | 怎么修 |
|---|---|---|---|
| `partition` | `<text>`「pivot」 | `o: 0` 建好后没有 `tw`；同分支里的箭头有、它没有 | `tw(pt, { o: 1 }, 0.15, .4)`（跟箭头 0.1 的同一拍）。柱子组本身 `o: 0`，所以不会提前露头 |

## 门禁（四项，原文）

```
$ node algorithms/scripts/dead-elements.js ch06
ch06  ✓  从未显示的元素   0  涉及 beat 0

$ node algorithms/scripts/visual-audit.js --strict ch06
ch06  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

$ node algorithms/scripts/contrast-audit.js ch06
对比度 <2 的章节: 0/1

$ node verify_ch.js ch06
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

全部 12 章的一次性自检记录：`algorithms/audit/deadfix-gates.txt`

---

只改了本章 `index.html`；未动 `lib/`、`narration.zh.json`、`timings`、`mp3`，未增删 beat。
