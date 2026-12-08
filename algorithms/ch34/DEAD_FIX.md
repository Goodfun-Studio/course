# ch34 · 修掉「建了但从未显示」的元素

> 判据工具：`node algorithms/scripts/dead-elements.js ch34`
> 每 beat 采 10 个时刻；报「仍在 DOM、可见内容非空、但从未有哪一刻有效 opacity > 0.5」的元素。
> **修复前 3（master 清单记 4；同一处读数行，现场复测 3 —— beat 内 10 枚标签全部重构，不存在漏网的第四枚） → 修复后 0**（本轮合计 12 章：33 → 0）

`build-fail`（构建 fail 指针）里的「当前处理节点」读数行，是最典型的**十枚元素轮流闪**：

```js
const stepS1 = T(p, 's → root', { x: 360, y: 550, … , o: 0 });
tw(stepS1, { o: 1 }, 23.58, 0.5);
tw(stepS1, { o: 0 }, 28.82, 0.3);        // 这一步说完就退场
// … stepH1 / stepS2 / stepSH / stepHE / stepSA / stepSHE / stepHER / stepSAY 共 10 枚，同一坐标
```

beat 长 105.4 秒，采样间隔 10.5 秒；每一步的读数只活 5~6 秒 —— 十枚里必然有一半落在两点之间。
肉眼看：这行字在整段演示里一直在闪。

**而且这行字本身就是坏的**：读数摆在 `x=360`，前缀「当前处理节点：」（`x=200`，size 24）自己就宽约 168px，
两者**横向叠住 7px** —— `visual-audit --strict` 在基线时对本章报了 4 条 OVERLAP，全是这一处
（40% / 60% / 80% / 100% 四个采样点各一条）。

## 逐条

| beat | 元素 | 为什么从没显示 | 怎么修 |
|---|---|---|---|
| `build-fail` | `<text>`「s → root」×2、「sa → root」×1（10 枚读数中的 3 枚） | 每步新建一枚、5 秒就被下一步退场；105 秒 beat 的采样间隔 10.5 秒，必然漏 | 改成一个读数元素 `stepVal`，每步 `tw(stepVal, { _text: …, c_fill })`；十步连续、不闪，最后停在「say → root」 |
| `build-fail` | （顺带）「当前处理节点：」×「sh → h / she → he / say → root」 | 读数 `x=360` 与前缀（200 + ~168 宽）横向交叠 7px，strict 报 4 条 OVERLAP | 读数挪到 `x=386`，与前缀留 18px 净空 —— OVERLAP 4 → 0 |

这一章是「同一坐标轮流闪 + 元素互相压住」两个缺陷叠在同一处的例子；
把十枚换成一条读数之后，两个问题一起消失，不用为 OVERLAP 单独挪位置。

## 门禁（四项，原文）

```
$ node algorithms/scripts/dead-elements.js ch34
ch34  ✓  从未显示的元素   0  涉及 beat 0

$ node algorithms/scripts/visual-audit.js --strict ch34
ch34  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

$ node algorithms/scripts/contrast-audit.js ch34
对比度 <2 的章节: 0/1

$ node verify_ch.js ch34
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

全部 12 章的一次性自检记录：`algorithms/audit/deadfix-gates.txt`

## 截图

| 文件 | 看什么 |
|---|---|
| `ch34/screenshots/deadfix_first-end_00_intro.png` | 首：`intro` |
| `ch34/screenshots/deadfix_build-fail-readout_42.png` | 修复点：`build-fail` 42.5s ——「当前处理节点：  sh → h」，读数与前缀有净空 |
| `ch34/screenshots/deadfix_last-end_11_summary.png` | 尾：`summary` 收尾 |
| `ch34/screenshots/deadfix_build-fail-match_635.png` | 修复点：`build-fail` 63.5s —— 读数切到「she → he (匹配!)」并变绿，换字不换元素 |

---

只改了本章 `index.html`；未动 `lib/`、`narration.zh.json`、`timings`、`mp3`，未增删 beat。
