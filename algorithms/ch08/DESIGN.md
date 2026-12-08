# Ch08: Bellman-Ford 负权边最短路径 — 设计方案

> 依据实际交付内容整理（13 beats / 293.4s / 4.9 分钟 / 56 marks），非事先设想。
> 数据来源：Playwright 读 `window.BEATS` + `window.TIMINGS`，旁白取自 `narration.zh.json`。

## 章节概览

| 项 | 值 |
|---|---|
| 章节 ID | ch08 |
| 主题 | Bellman-Ford（负权边、n−1 轮全边松弛、负权环检测） |
| beat 数 | 13 |
| 总时长 | 293.4 s ≈ **4.9 分钟** |
| `CHAPTER.minutes` | 10（实测 4.89，**差 2.0 倍**） |
| 音频 | `audio/zh/*.mp3` 共 13 个；`dur` 与 ffprobe 一致；voice = `zh-CN-YunxiNeural` |
| 旁白原文 | `narration.zh.json`，`[[mark]]` 共 56 个（本轮 `demo_iteration` 新增 `update_bd`/`update_be`/`update_de`/`update_df`/`update_ef`，`demo_convergence` 的 `round_2/round_3` 重新对位） |
| 时间轴 | mark 驱动，13 个 beat 共 **56 个 mark**；演示三 beat 全部 mark 驱动 |
| tw 调用总数 | 165（运行时计数） |
| 定位 | ch05（Dijkstra）的**反例章**：负权边为什么让贪心失效 |

**教学主线**：先立 Dijkstra 的失效（`intro` → `negative_weight` → `why_dijkstra_fails`），
再给新方法（`bellman_ford_idea` 的「无差别松弛 n−1 轮」），
然后三轮成本：演示（`demo_setup`/`demo_iteration`/`demo_convergence`）、负权环检测（`negative_cycle`）、
复杂度与选型（`complexity`/`comparison`）。落点是 `comparison` 的两句选型建议。

## 时间轴约定

- 本章用 `(m, dur)` 签名，动画时刻由 `m('mark')` 驱动。
- **mark 时刻是按字数比例估算的**：用 `dur × 该 mark 的字符下标 / 纯文本总字数` 复算，
  **旧 51 个 mark 全部相等，最大偏差 0.000 s**。不是 WordBoundary 真实边界。
  > 本轮例外：`demo_setup` / `demo_iteration` / `demo_convergence` 因为旁白改写重新走了
  > `edge-tts` + WordBoundary（`scripts/resynth_beat.py ch08 …`），这三个 beat 的 17 个 mark
  > 是**实测值**；其余 10 个 beat 仍是比例估算。
- **本章特有写法：mark 被当作「时钟重置点」用**（这点必须看代码才能明白）：

  ```js
  let t = m('round_1_start');   // 1.41
  ... 边1、边2 ...
  t = m('update_b');            // 5.88  ← 直接跳过去
  ... 边3、边4 ...
  t = m('update_c');            // 10.36
  ...
  t = m('negative_edge') - 2.0; // 17.06
  ```

  也就是说 `m('update_b')` **不是「B 被更新的那一刻」**（B 在 1.41+0.5 ≈ 1.9 s 就被改成 4 了），
  而是「下一段动画的起点」。mark 名字与它触发的画面动作不对应，读文档时容易误解。
- 8 条边的松弛用**固定步距**（1.0 / 1.4 / 1.5 s）在段内累加，段与段之间靠 mark 重新对齐。
  所以段内每多一条边，累积漂移就多一点；段长 4 条边时最长可漂 ~1 s。
- **本章是全库「排期越界」最集中的一章**：修 DEAD 之前有 3 个元素被排在 beat 之外
  （`bellman_ford_idea` 17.0 s / beat 17.06 s、`comparison` 24.0 s / beat 22.75 s、`summary` 19.0 s / beat 17.98 s），
  已修（`ch08/DEAD_FIX.md`）。
- `timings.js` 为 `window.TIMINGS = {...}` 格式。

## Beat 结构

| # | id | 标题 | 时长 | marks | tw 数 | 核心内容 |
|---|---|---|---|---|---|---|
| 1 | `intro` | Bellman-Ford 算法简介 | 16.8s | 3 | 7 | Dijkstra 不能处理负权边，「倒贴油费的路」 |
| 2 | `negative_weight` | 负权边的现实意义 | 20.5s | 4 | 11 | 外汇套利（取对数 → 负权环）、化学反应与时间旅行建模 |
| 3 | `why_dijkstra_fails` | 为什么 Dijkstra 失效 | 21.3s | 4 | 6 | 直达 5 vs 绕路 −2；贪心一旦定稿不再改 |
| 4 | `bellman_ford_idea` | Bellman-Ford 核心思想 | 17.1s | 3 | 8 | 每条边无差别松弛，重复 n−1 轮 |
| 5 | `relaxation` | 松弛操作 | 22.9s | 4 | 7 | 公式 `dist[v]=min(dist[v], dist[u]+w)`；与 Dijkstra 的差别是「全试」 |
| 6 | `iteration_logic` | 迭代逻辑 | 21.4s | 5 | 15 | 每轮最多延长一条边 → n−1 轮覆盖最长简单路径 |
| 7 | `demo_setup` | 演示：初始化 | 18.5s | 4 | 8 | 6 节点有向图（含 2 条负权边），A=0 其余 ∞；最多 5 轮（n−1） |
| 8 | `demo_iteration` | **演示：松弛迭代**（核心 ⭐） | 49.0s | 9 | **44** | 第 1 轮**八条边逐条**松弛：B=4 C=2 D=7→−3 E=6→−2 F=1→−3，五个节点被更新 |
| 9 | `demo_convergence` | 演示：收敛 | 22.7s | 4 | 26 | 第 2 轮再扫一遍**一个值也不会变**（第 1 轮后即收敛），跑到第 5 轮确认 |
| 10 | `negative_cycle` | 负权环检测 | 19.2s | 4 | 7 | 第 n 轮还能更新 ⇒ 有负权环，最短路径不存在 |
| 11 | `complexity` | 复杂度分析 | 23.4s | 4 | 9 | O(VE) vs Dijkstra 的 O((V+E)logV) |
| 12 | `comparison` | 算法对比 | 22.8s | 4 | 14 | 贪心 vs DP；选型建议 |
| 13 | `summary` | 总结 | 18.0s | 4 | 7 | 四步口诀 + 「负权图的标准解法」 |

> 表格每项 1 位小数，逐项四舍五入后合计 293.6；实测（未舍入）**293.4**，差值来自舍入。

结构上是「**失效场景 → 现实意义 → 反例 → 新思路 → 公式 → 为什么是 n−1 轮 → 演示 ×3 → 负权环 → 代价 → 选型 → 总结**」。
把「为什么是 n−1 轮」（`iteration_logic`）放在演示**之前**是本章的设计要点：
不先给这个理由，观众看完 4 轮演示只会记住「重复很多次」而不是「为什么这个次数够了」。

## 核心动画：`demo_iteration`（第 8 beat / UI 9/13）

### 图形结构

```
 y=60            第 1 轮松弛                    ← 标题
 y=250        B (550,250)      E (1050,300)
                ↗ 4 ↘ 3      ↗ 2   ↘ 1
  A (300,400) ──2──────────→ D (800,400) ──4──→ F (1050,500)
        ↘ 2                  ↘ −5 ↗        ↘ −1 ↗
           C (550,550)

 距离徽章：每个节点正上方 60px（60×30 圆角框），初始「∞」（红 `INF_COLOR`），
           更新后变靛蓝 `PRIMARY`，并做一次 scale 1→1.4→1 的弹跳。
 边：带箭头（`drawArrow` + marker），默认灰 `EDGE_DEFAULT` + opacity 0.7；
     被松弛时变琥珀 `EDGE_TRYING` 加粗到 5，决定后变绿 `EDGE_SELECTED` 或 `resetEdge` 退回灰。
```

图数据（`ch08/index.html:39–49`，**有向边，含 2 条负权边**）：

| 边 | 权重 | 边 | 权重 |
|---|---|---|---|
| A→B | 4 | B→E | 2 |
| A→C | 2 | D→E | 1 |
| B→D | 3 | D→F | 4 |
| C→D | **−5** | E→F | **−1** |

辅助函数：

| 函数 | 作用 | 产生的 tw |
|---|---|---|
| `drawGraph(parent, options)` | 先画边（含箭头 marker）再画节点；返回 `g` / `_edgeElements` / `_nodes` | 外部 1 |
| `drawDistanceLabels(parent)` | 每个节点上方的距离徽章（rect + text） | 外部 1 |
| `updateDistance(labelGroup, key, dist, t0)` | `prog()` 在 t0 改文字与颜色 → scale 1.4（0.2 s）→ scale 1（0.3 s） | **3** |
| `highlightEdge(edgeEls, from, to, color, t0, dur=0.4)` | 把 `"from-to"` 这条边改色 + 加粗 + opacity 1 | 1 |
| `resetEdge(edgeEls, from, to, t0)` | 退回默认灰 + 细 3 + opacity 0.7 | 1 |

### 动画要素

| 时刻 | 画面动作 |
|---|---|
| 0 / 0 / 0.2 s | 标题、整张图、6 个徽章淡入；A 的徽章写 `0` |
| 1.41 s（`round_1_start`） | **边 1 A→B**：琥珀 → +0.5 s B=`4` → +0.9 s 变绿 |
| +1.4 s（2.81） | **边 2 A→C**：琥珀 → +0.5 s C=`2` → +0.9 s 变绿 |
| 5.88 s（`update_b`，时钟重置） | **边 3 B→D**：琥珀 → +0.6 s 退回灰（代码判断「不更新」） |
| +1.0 s（6.88） | 时钟跳到 `m('update_c')` = 10.36 |
| 10.36 s（`update_c`） | **边 4 C→D**：琥珀 → +0.5 s D=`−3` → +0.9 s 变绿 |
| +1.5 s（11.86） | **边 5 B→E**：琥珀 → +0.6 s 退回灰 |
| 17.06 s（`negative_edge` − 2.0） | **边 6 D→E**：琥珀 → +0.5 s E=`−2` → 变绿；+1.4 s **边 7 D→F**：F=`1`；+1.4 s **边 8 E→F**：F=`−3` |
| `negative_edge` + 2.0（21.06） | 结论行「第 1 轮结束，3 个节点被更新」 |

颜色语义：琥珀 = 正在试这条边；绿 = 这条边让某个距离变小了；退回灰 = 试了但没变小。

### 规格

- `tw()` 调用数：**41** = 标题 1 + 图 1 + 徽章 1 + A 初始化 3
  + 8 条边（5 条「松成功」× 5 tw = 25，3 条「没变」× 2 tw = 6，共 31）… 实测合计 41
  （其中每条「松成功」= 1 琥珀 + 3 徽章 + 1 变绿）
- 图占 x∈[265, 1085]、y∈[215, 585]；结论行 y=750，与图下沿 585 之间留 165 px
- 徽章字号 20 px、节点标签 24 px、边权 18 px
- 真实结束（无 tail）21.8 s / dur 23.3 s = 0.93
- **第 1 轮的实际结果**（按画布权重手算，可与画面对账）：

  | 节点 | A | B | C | D | E | F |
  |---|---|---|---|---|---|---|
  | 初值 | 0 | ∞ | ∞ | ∞ | ∞ | ∞ |
  | 本轮后 | 0 | 4 | 2 | **−3** | **−2** | **−3** |

## 各 beat 内容要点

| beat | 讲什么 | 画面重点 |
|---|---|---|
| `intro` | Dijkstra 不能处理负权边；BF 专治这个，还能检测负权环 | 三句话三个 mark：缺陷 → 例子 → 解法 |
| `negative_weight` | 负权边真实存在：外汇套利（汇率取对数 → 负权环）、化学 / 时间旅行建模 | `arbitrage` 处把「套利」和「负权环」并置，为第 10 beat 埋线 |
| `why_dijkstra_fails` | 直达 5 vs 绕路 −2；贪心定稿后不再改 | 两条路径并排对比；`greedy_stuck`/`better_path` 是本章的核心反例 |
| `bellman_ford_idea` | 不管三七二十一，每条边都试，重复 n−1 轮 | 全边示意图（环形箭头提示「每轮遍历所有边」） |
| `relaxation` | 松弛公式；差别是「全试」而不是「只试已定稿节点的邻居」 | 公式居中，`dijkstra_selective` 处左右对照 |
| `iteration_logic` | 每轮最多延长一条边 → n−1 轮覆盖最长简单路径 | 轮次与边量的对照（`round_1`/`round_2`/`final`） |
| `demo_setup` | 6 节点有向图（2 条负权边），A=0 其余 ∞ | 图 + 6 个 ∞ 徽章；`rounds` 处说明「最多 5 轮（n−1）」 |
| `demo_iteration` | 第 1 轮逐条边松弛 | 见上「核心动画」 |
| `demo_convergence` | 第 2 轮起不再有更新（第 1 轮后即收敛） | 第 2 轮「一个距离也没变」→「跑到第 5 轮依旧不变 → 收敛」；末行给出真值 A=0 B=4 C=2 D=−3 E=−2 F=−3 |
| `negative_cycle` | 第 n 轮还能更新 ⇒ 负权环，最短路径不存在 | 一个三元负环反复绕（`paradox`），`detection` 处给判定法 |
| `complexity` | O(VE) 时间、O(V) 空间；比 Dijkstra 慢 | `tradeoff` 处给「慢但能吃负权」的取舍句 |
| `comparison` | 贪心 vs DP；无负权用 Dijkstra，有负权或查套利用 BF | 两列对照表 + 一句选型建议（`choice`） |
| `summary` | 四步口诀 | 初始化 / n−1 轮全边松弛 / 第 n 轮检测环 / 结论 |

## 已知问题

| 状态 | 问题 | 处理 / 理由 |
|---|---|---|
| ✅ | `demo_iteration` 里 **B→D（3）与 B→E（2）被当作「不更新」跳过**（代码注释写「B 还是无穷」，但此时 B 已经是 4） | **已修（本轮）**。修前：只演示了 6 条边，B→D / B→E 走 `resetEdge()` 一闪而过，屏上写「不更新」。修后：八条边按源码顺序逐条真的松弛。真值（`scripts/demo-truth.js ch08`）：A→B **B=4**；A→C **C=2**；B→D **D=7**；C→D **D=−3**；B→E **E=6**；D→E **E=−2**；D→F **F=1**；E→F **F=−3** —— **八条边全部改小了距离，没有一条是空跑**。屏上读数由 `scripts/demo-screen-check.js ch08` 逐点断言（含 B→D 那一步 D 必须是 7） |
| ✅ | 同一 beat 的结论行写「**3 个节点被更新**」（实际 5 个） | **已修**：结论行改为「第 1 轮结束：B、C、D、E、F **五个**节点被更新」，旁白同步重写成「B、C、D、E、F 五个节点都被更新过」。这一轮从 ∞ 变成确定值的确实是 5 个（A 是起点不计） |
| ✅ | `demo_setup` 写「共需 **4 轮**松弛（n−1 = 5）」，自相矛盾：本章 6 个节点，n−1 = **5** | **已修**：改成「最多 **5** 轮松弛（n−1，n = 6 个节点）」，旁白同步改成「6 个节点最多要跑 5 轮松弛」 |
| ✅ | `demo_convergence` 宣称「第 2 轮通过 B 更新 E、通过 D 更新 F」，第 3 轮「距离继续优化」——**实际第 1 轮之后就已经收敛**，第 2 轮把八条边再扫一遍，一个值也不会变（E 已是 −2、F 已是 −3） | **已修（本轮自查发现，与上面同源）**：屏上改为「第 2 轮：把所有边再扫一遍 / 候选值都不更小，一个距离也没变 / 跑到第 5 轮依旧不变 → 算法收敛」，并新增一行真值「最短距离：A=0 B=4 C=2 D=−3 E=−2 F=−3」。旁白重写为「n−1 轮是保险上界，不是每轮都会变」 |
| ✅ | mark 被当作「时钟重置点」（`t = m('update_b')` 这种写法让画面与旁白脱钩） | **部分已修**：`demo_iteration` 改成 8 条边各挂自己的 mark（新增 `update_bd` / `update_be` / `update_de` / `update_df` / `update_ef`），画面完全由 mark 驱动；其他 beat 仍有固定步距 |
| 🔧 | mark 引用率低（旧 51 个里只有 16 个被引用，例 `intro:limitation`/`negative`/`solution`、`negative_weight:exist`/`forex`/`arbitrage`…） | **演示三 beat 已改善**：`demo_iteration` 的 9 个 mark、`demo_setup` 的 4 个、`demo_convergence` 的 4 个现在全部被引用；其余 10 个 beat 未动 |
| 🔧 | **mark 时刻按字数比例估算**（51/51 可复现，偏差 0.000 s） | 未修：需重跑 WordBoundary 对齐 |
| ✅ | 3 个元素被排在 beat 之外（`bellman_ford_idea` 17.0/17.06、`comparison` 24.0/22.75、`summary` 19.0/17.98）→ 整块没出现过 | 已修：一律「挪时间」不删内容（`ch08/DEAD_FIX.md`，3 → 0） |
| ✅ | 第 1 轮逐条边演示，不在第 1 轮内直接给出全部答案 | **有意为之（取舍）**：BF 的直觉来自「每条边都试一遍」，正是一次一次试的过程本身要教会观众的 |
| ✅ | 负权环只做「检测原理」，不演示「在环上无限绕」的动画 | **有意为之（取舍）**：无限绕没法在有限时长里表达；用一个三元环反复加减（`paradox`）达到同样效果 |

---

*本文件按实际交付内容整理。四道门禁实测：`visual-audit --strict` OVERLAP 0 / OUTSIDE 0 / ORIGIN 0 / EMPTY 0；
`dead-elements` 0；`contrast-audit` <2 的文字 0 条；`tween-args` 无写反。*
