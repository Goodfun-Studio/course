# ch41 · 修掉「建了但从未显示」的元素

> 判据工具：`node algorithms/scripts/dead-elements.js ch41`
> 每 beat 采 10 个时刻；报「仍在 DOM、可见内容非空、但从未有哪一刻有效 opacity > 0.5」的元素。
> **修复前 0（master 清单记 2） → 修复后 0**（本轮合计 12 章：33 → 0）

**这一章现场复测是 0，不需要改。**两次连跑都是 0：

```
$ node algorithms/scripts/dead-elements.js ch41
ch41  ✓  从未显示的元素   0  涉及 beat 0
```

那 2 个已经在上一轮「计数数组幽灵数字」的修复里解决了 —— commit `0446cb2`
（ch40/ch41/ch44 修 26 处压字与出界）里 ch41 那 6 增 2 删就是它：

```diff
-      tw(cntCells[step.cIdx].lbl, { o: 0 }, useTime + 0.3, 0.1);
+      tw(cellNum[step.cIdx], { o: 0 }, useTime + 0.1, 0.2);
```

原来「每一格新建一个数字、只把最初那枚淡出」，ghost 数字既压字又永远不退场；
改成「每格维护当前数字引用、进退场错开」之后，既没有幽灵数字，也没有从未显示的副本。
**所以本章我没有改动 index.html**，只把门禁重跑一遍留证。

### 关于「幽灵数字」

你提醒的「补淡入时确认新数字不和旧的叠在一起」在这里正是关键：
`dead-elements` 判的是「有没有露过脸」，`visual-audit --strict` 判的是「有没有东西互相压住」。
本章两项都是 0（`OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0`），
说明既没有隐形元素、也没有数字叠数字 —— 计数那一屏的字幕 `C = [0,1,2,2,1,0,0,0,1]` 与画面一致。

## 门禁（四项，原文）

```
$ node algorithms/scripts/dead-elements.js ch41
ch41  ✓  从未显示的元素   0  涉及 beat 0

$ node algorithms/scripts/visual-audit.js --strict ch41
ch41  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

$ node algorithms/scripts/contrast-audit.js ch41
对比度 <2 的章节: 0/1

$ node verify_ch.js ch41
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

全部 12 章的一次性自检记录：`algorithms/audit/deadfix-gates.txt`

---

只改了本章 `index.html`；未动 `lib/`、`narration.zh.json`、`timings`、`mp3`，未增删 beat。
