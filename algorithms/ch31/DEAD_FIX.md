# ch31 · 修掉「建了但从未显示」的元素

> 判据工具：`node algorithms/scripts/dead-elements.js ch31`
> 每 beat 采 10 个时刻；报「仍在 DOM、可见内容非空、但从未有哪一刻有效 opacity > 0.5」的元素。
> **修复前 2 → 修复后 0**（本轮合计 12 章：33 → 0）

`fast-power-animation` 里三枚「←」，标的是表格中哪几行是**乘入**步骤：

```js
if (highlight) {
  const arrow = T(p, '←', { x: 1280, y: rowY, size: 32, fill: POWER_COLOR, … });
  tw(arrow, { o: 1 }, t + 0.63, 0.4);
  tw(arrow, { o: 0 }, t + 1.89, 0.3);      // ← 1.26 秒后自动退场
}
```

三枚分别在 13.38 / 22.04 / 29.12 秒。本 beat 43.03 秒，采样间隔 4.3 秒 —— 三枚闪电里有两枚
（第 1、2 枚）正好落在采样点之间。

## 逐条

| beat | 元素 | 为什么从没显示 | 怎么修 |
|---|---|---|---|
| `fast-power-animation` | `<text>`「←」×2（3 枚中的第 1、2 枚） | 1.26 秒闪示，短于 4.3 秒采样间隔；而标记本身是表格的旁注 | 去掉 1.89 秒后的自动退场：三枚留在表格右缘，直到 beat 结束 —— 观众可以回头对「哪几行是乘入」 |

这不是「为了归零」：1.26 秒的闪示对观众的注意力没有意义，而这三枚标的是**已经写进表格的乘入行**，
本来就该跟着表格一起在场（第 3 枚之所以被采到，纯属采样点恰好落在它的窗口里 —— 这正说明判据抓的是
「有没有稳定的露脸」，而不是「有没有闪一下」）。

## 门禁（四项，原文）

```
$ node algorithms/scripts/dead-elements.js ch31
ch31  ✓  从未显示的元素   0  涉及 beat 0

$ node algorithms/scripts/visual-audit.js --strict ch31
ch31  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

$ node algorithms/scripts/contrast-audit.js ch31
对比度 <2 的章节: 0/1

$ node verify_ch.js ch31
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

全部 12 章的一次性自检记录：`algorithms/audit/deadfix-gates.txt`

---

只改了本章 `index.html`；未动 `lib/`、`narration.zh.json`、`timings`、`mp3`，未增删 beat。
