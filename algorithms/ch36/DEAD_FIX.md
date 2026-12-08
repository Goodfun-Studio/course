# ch36 · 修掉「建了但从未显示」的元素

> 判据工具：`node algorithms/scripts/dead-elements.js ch36`
> 每 beat 采 10 个时刻；报「仍在 DOM、可见内容非空、但从未有哪一刻有效 opacity > 0.5」的元素。
> **修复前 3 → 修复后 0**（本轮合计 12 章：33 → 0）

三处三种成因：

1. `quick-reject`：「包围盒相交 ⇒ 继续检测」是**规则**，却被当成第一组线框的注解一起 5.35 秒清掉。
2. `sweep-line-demo`：「检测 A-B / 检测 B-C, A-C / 移除 A」是随扫描线推进的读数，每 0.5 秒新建一枚再退场。
3. `summary`：🎯 排在 12.5 秒，beat 只有 11.5 秒 —— 落在外面。

## 逐条

| beat | 元素 | 为什么从没显示 | 怎么修 |
|---|---|---|---|
| `quick-reject` | `<text>`「包围盒相交 ⇒ 继续检测」 | 跟着第一组线框 5.35 秒一起淡出，有效寿命 0.8 秒 | 规则不随例子退场：删掉那条淡出，让它和后面 7.25 秒的「包围盒不交 ⇒ 直接跳过」凑成一正一反 |
| `sweep-line-demo` | `<text>`「检测 A-B」 | 每次新建一枚、下一拍 0.38 秒后淡出（0.5 秒寿命） | 改成一个 `checkLine` 换文字（A-B → B-C,A-C → 移除 A），与左侧活动集合同步 |
| `summary` | `<text>`「🎯」 | 排期 12.5 > beat 11.5，落在 beat 之外 | 尾巴三行一起前移：foundation 9→8.4、next 11→9.9、🎯 12.5→10.8（11.5 秒时已满不透明） |

`quick-reject` 那一条特别要说明：**「包围盒相交 ⇒ 继续检测」不是这组线框的属性，是一条判据**。
第二组（不相交）例子进来时它仍然成立，所以留在场上，正好和「不相交 ⇒ 直接跳过」并列 —— 画面上是一张规则对照，
比原来「跟着例子消失」更对。这不属于「为了归零硬撑时间」。

## 门禁（四项，原文）

```
$ node algorithms/scripts/dead-elements.js ch36
ch36  ✓  从未显示的元素   0  涉及 beat 0

$ node algorithms/scripts/visual-audit.js --strict ch36
ch36  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

$ node algorithms/scripts/contrast-audit.js ch36
对比度 <2 的章节: 0/1

$ node verify_ch.js ch36
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

全部 12 章的一次性自检记录：`algorithms/audit/deadfix-gates.txt`

## 截图

| 文件 | 看什么 |
|---|---|
| `ch36/screenshots/deadfix_first-60_00_intro.png` | 首：`intro` 9s |
| `ch36/screenshots/deadfix_summary-end_11.png` | 修复点：`summary` 11.2s —— 🎯 在 beat 结束前已经站稳 |
| `ch36/screenshots/deadfix_last-end_11_summary.png` | 尾：`summary` 收尾 |
| `ch36/screenshots/deadfix_sweep-checkAB_64.png` | 修复点：`sweep-line-demo` 6.4s ——「检测 A-B」随扫描线出现 |
| `ch36/screenshots/deadfix_sweep-removeA_94.png` | 修复点：`sweep-line-demo` 9.4s —— 同一元素切到「移除 A」 |

---

只改了本章 `index.html`；未动 `lib/`、`narration.zh.json`、`timings`、`mp3`，未增删 beat。
