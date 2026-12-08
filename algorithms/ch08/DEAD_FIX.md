# ch08 · 修掉「建了但从未显示」的元素

> 判据工具：`node algorithms/scripts/dead-elements.js ch08`
> 每 beat 采 10 个时刻；报「仍在 DOM、可见内容非空、但从未有哪一刻有效 opacity > 0.5」的元素。
> **修复前 3 → 修复后 0**（本轮合计 12 章：33 → 0）

三处都是**时间排到 beat 之外**（不是忘了淡入），这一章是「排期越界」最集中的一章：

| beat | 旁白总长 | 原来的取值 | 结果 |
|---|---|---|---|
| `bellman_ford_idea` | 17.06 s | `visual` 在 **17.0** | 容器在旁白说完的同一刻才开始淡入 |
| `comparison` | 22.75 s | `choice` 22.0、`recommendation` **24.0** | 后者整个落在 beat 之外（beat 已换，永远不会画） |
| `summary` | 17.98 s | `power` 17.0、`emoji` **19.0** | 同上，「简单但强大」+ 🎯 从没出现过 |

## 逐条

| beat | 元素 | 为什么从没显示 | 怎么修 |
|---|---|---|---|
| `bellman_ford_idea` | `<text>`「n 个节点 → 最多 n-1 条边连接」 | 排期 17.0 = 旁白总长，淡入来不及过半 | 13 秒档（why/reason）之后提前到 15.8，收尾前还有 1.2 秒可读 |
| `comparison` | `<text>`「无负权边 → Dijkstra | 有负权边 → Bellman-Ford」 | 排期 24.0 > beat 22.75 —— 落在 beat 之外 | 旁白 choice 标记 17.66 → `choice` 18.2、`recommendation` 20.6 |
| `summary` | `<text>`「🎯」 | 排期 19.0 > beat 17.98 —— 落在 beat 之外 | `power` 17.0→15.2、`emoji` 19.0→16.4（旁白在 ~15s 说到这句） |

三处都**不是死代码**：文字内容跟旁白逐句对得上（「为什么是 n-1 次？因为最短简单路径最多经过 n-1 条边」「没有负权边就优先 Dijkstra」），
只是排期越界。所以一律是「挪时间」而不是「删」。

## 门禁（四项，原文）

```
$ node algorithms/scripts/dead-elements.js ch08
ch08  ✓  从未显示的元素   0  涉及 beat 0

$ node algorithms/scripts/visual-audit.js --strict ch08
ch08  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

$ node algorithms/scripts/contrast-audit.js ch08
对比度 <2 的章节: 0/1

$ node verify_ch.js ch08
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

全部 12 章的一次性自检记录：`algorithms/audit/deadfix-gates.txt`

## 截图

| 文件 | 看什么 |
|---|---|
| `ch08/screenshots/deadfix_bellman-nminus1_16.png` | 修复点：`bellman_ford_idea` 16.6s ——「n 个节点 → 最多 n-1 条边连接」已经在了 |

---

只改了本章 `index.html`；未动 `lib/`、`narration.zh.json`、`timings`、`mp3`，未增删 beat。
