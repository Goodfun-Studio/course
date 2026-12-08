# ch05 · 修掉「建了但从未显示」的元素

> 判据工具：`node algorithms/scripts/dead-elements.js ch05`
> 每 beat 采 10 个时刻；报「仍在 DOM、可见内容非空、但从未有哪一刻有效 opacity > 0.5」的元素。
> **修复前 1 → 修复后 0**（本轮合计 12 章：33 → 0）

`relax`（松弛操作）里那条示例边 u→v：

```js
const arrow = mk('line', { x1: 430, y1: 520, x2: 570, y2: 520, ... }, p);
tw(arrow, { o: 1 }, 14.0, 0.4);
T(p, '3', { x: 500, y: 500, ... , o: 0 });      // ← 建成 o:0，之后没人把它点亮
```

旁白这一句是「如果 `dist[u] + w(u,v)` 小于 `dist[v]`，就更新」——画面上 u 挂着 5、v 挂着 9（更新成 8），
**唯独边权 3 一直是隐形的**，观众只能自己猜 5 和 8 之间差的那个数是什么。

## 逐条

| beat | 元素 | 为什么从没显示 | 怎么修 |
|---|---|---|---|
| `relax` | `<text>`「3」边权 | `o: 0` 建好后没有任何 `tw`；箭头淡入了，权重没有 | `tw(w3, { o: 1 }, 14.2, .4)` 跟着箭头（14.0）后 0.2 秒淡入；`#e74c3c` 在底板 3.85，达标 |

## 门禁（四项，原文）

```
$ node algorithms/scripts/dead-elements.js ch05
ch05  ✓  从未显示的元素   0  涉及 beat 0

$ node algorithms/scripts/visual-audit.js --strict ch05
ch05  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

$ node algorithms/scripts/contrast-audit.js ch05
对比度 <2 的章节: 0/1

$ node verify_ch.js ch05
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

全部 12 章的一次性自检记录：`algorithms/audit/deadfix-gates.txt`

## 截图

| 文件 | 看什么 |
|---|---|
| `ch05/screenshots/deadfix_relax-weight3_20.png` | 修复点：`relax` 20.5s —— 5 + **3** = 8 三道算式都在 |

---

只改了本章 `index.html`；未动 `lib/`、`narration.zh.json`、`timings`、`mp3`，未增删 beat。
