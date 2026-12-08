# ch29 · 修掉「建了但从未显示」的元素

> 判据工具：`node algorithms/scripts/dead-elements.js ch29`
> 每 beat 采 10 个时刻；报「仍在 DOM、可见内容非空、但从未有哪一刻有效 opacity > 0.5」的元素。
> **修复前 1 → 修复后 0**（本轮合计 12 章：33 → 0）

`algorithm-implementation` 的收尾一句被**提前退场**：

```js
const repeatStep = T(p, '重复此过程，直到找到路径或队列为空', { …, o: 0 });
tw(repeatStep, { o: 1 }, m('repeat'), 0.7);     // 旁白 repeat 标记 = 54.74
tw(repeatStep, { o: 0 }, dur * 0.95, 0.3);      // dur = 60.21 → 57.2 秒就淡出
```

它说的是「重复这个过程，直到找到路径或队列为空」——算法实现的**控制流**，也是这一节的最后一句。
57.2 秒让它退场，后面 3 秒空着，也没有任何东西接替；而它的有效窗口（54.9 → 57.5）正好落在
审计采样的两点（54.19 / 60.21）之间。

## 逐条

| beat | 元素 | 为什么从没显示 | 怎么修 |
|---|---|---|---|
| `algorithm-implementation` | `<text>`「重复此过程，直到找到路径或队列为空」 | 被 `dur*0.95` 提前淡出，没有接替内容；有效窗口 2.7 秒夹在采样点之间 | 删掉那条提前退场，跟前面几步一样留到 beat 结束（这句本来就是「继续做」的总纲） |

## 门禁（四项，原文）

```
$ node algorithms/scripts/dead-elements.js ch29
ch29  ✓  从未显示的元素   0  涉及 beat 0

$ node algorithms/scripts/visual-audit.js --strict ch29
ch29  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

$ node algorithms/scripts/contrast-audit.js ch29
对比度 <2 的章节: 0/1

$ node verify_ch.js ch29
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

全部 12 章的一次性自检记录：`algorithms/audit/deadfix-gates.txt`

---

只改了本章 `index.html`；未动 `lib/`、`narration.zh.json`、`timings`、`mp3`，未增删 beat。
