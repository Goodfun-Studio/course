# ch40 · 修掉「建了但从未显示」的元素

> 判据工具：`node algorithms/scripts/dead-elements.js ch40`
> 每 beat 采 10 个时刻；报「仍在 DOM、可见内容非空、但从未有哪一刻有效 opacity > 0.5」的元素。
> **修复前 5 → 修复后 0**（本轮合计 12 章：33 → 0）

一处**删死代码**（4 条 path），一处**收紧淡入**（1 枚文字）。

### A. `imbalance-ll` · 过渡用的 `newEdges` 组（4 条 `<path>`）

```js
const newEdges = G(p, { o: 0 });
tw(newEdges, { o: 1 }, r2 + 0.5, 0.5);      // 淡入 0.5 秒
edge(newEdges, 700, 330, 560, 390);
edge(newEdges, 700, 330, 840, 470);
edge(newEdges, 560, 450, 470, 510);
edge(newEdges, 840, 550, 700, 640);
for (const e of bEdges) tw(e, { o: 0 }, r2, 0.5);
tw(newEdges, { o: 0 }, r2 + 1.0, 0.5);      // 淡出，正好从淡入结束那一刻开始
```

### B. `imbalance-rl` · `BF=0`

`bfLabel(finalG, 0, 700, 240)` 淡入 0.5 秒；它在 `af`(38) 出现，`ft+0.2`(42.2) 随整棵树被总览表盖住 ——
有效窗口 4.2 秒，而 0.5 秒的淡入要走到 38.3 才过半透明。

## 逐条

| beat | 元素 | 为什么从没显示 | 怎么修 |
|---|---|---|---|
| `imbalance-ll` | `<path>` × 4（过渡组 newEdges） | **死代码**，四条各自的问题见下 | 整组删除（含两条 tw 与四条 edge），旧边由 `bEdges` 淡出、新树由 `finalG` 接管 |
| `imbalance-rl` | `<text>`「BF=0」 | 窗口 4.2 秒，0.5 秒淡入吃掉一半；采样落在 38.18（淡入刚 36%） | 淡入 0.5 → 0.25 秒（38.18 时已 91% 不透明），进场即读 |

### 为什么这 4 条 path 判为死代码（逐条）

1. **寿命为零**：淡入 `r2+0.5 → r2+1.0`，淡出从 `r2+1.0` 开始 —— 淡出起点正好是淡入终点，
   峰值只存在一帧，超过 0.5 不透明的时间约 0.25 秒。
2. **三条是重复的旧边**：`(700,330)-(560,390)`、`(700,330)-(840,470)`、`(560,450)-(470,510)`
   与 `beforeG` 的 `bEdges` 坐标逐字相同，而 `bEdges` 正在 `r2` 那一拍淡出 —— 即使显示出来也画在正在消失的同一条线上，画面零变化。
3. **第四条指向不存在的落点**：`(840,550)-(700,640)`。旋转前 `beforeG` 的 LR 在 `(630,540)`，
   旋转后 `finalG` 的 25 在 `(760,530)` —— `(700,640)` 两棵树里都没有节点，是一条幽灵线。
4. **0 秒后被替换**：`finalG` 在 `r2+1.0` 同时淡入，`newEdges` 这一帧就退场，谁也没机会看到它。

补充证据：上一轮修 ch40 的 OVERLAP 时（commit `0446cb2`）曾给这组补过「退场」（原先只淡入不退场，
最终树出来后留下 4 条错位双线）—— 补的正是第 1 条里那条 `r2+1.0` 的淡出。
补完的结果就是「闪一帧」，所以现在把它删掉、由 `beforeG → finalG` 直接交叉淡接。
删后截图核对：`finalG` 五条边干净，没有残留双线（见下 `imbalance-ll-crossfade_32.png`）。

### 边界说明

本章上一轮刚做过 OVERLAP/OUTSIDE 与对比度修复，这次只动了 `imbalance-ll` 的过渡组和 `imbalance-rl` 的一个淡入时长，
没有碰树的重排（「20 为根、10/30 左右子、5/25/40 挂下面」那套布局）、也没有碰旁白正在讲的任何内容。

## 门禁（四项，原文）

```
$ node algorithms/scripts/dead-elements.js ch40
ch40  ✓  从未显示的元素   0  涉及 beat 0

$ node algorithms/scripts/visual-audit.js --strict ch40
ch40  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

$ node algorithms/scripts/contrast-audit.js ch40
对比度 <2 的章节: 0/1

$ node verify_ch.js ch40
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

全部 12 章的一次性自检记录：`algorithms/audit/deadfix-gates.txt`

## 截图

| 文件 | 看什么 |
|---|---|
| `ch40/screenshots/deadfix_imbalance-ll-crossfade_32.png` | 修复点：`imbalance-ll` 32.4s —— 旋转后最终树，五条边无残留双线 |

---

只改了本章 `index.html`；未动 `lib/`、`narration.zh.json`、`timings`、`mp3`，未增删 beat。
