# ch18 DEAD_FIX —— 「建了但从未显示」的元素

工具：`node algorithms/scripts/dead-elements.js ch18`（每个 beat 采 10 个时刻，判「曾经有效 opacity > 0.5」且「结束时 ≤ 0.05」且仍在 DOM 里）

**修前 20 个（13 个 beat 里 12 个中招）/ 修后 0 个。**

两类根因：
1. `T(p, '标题', { …, o: 0 })` 之后**没有 tw** —— 12 个 beat 的标题（除 intro 外全部）永远不显示；
2. `tw(…, m(mark))` 里的 mark **正好等于 beat 时长**（`satisfies`/`today`/`wrong_strategy`/`right` 都是最后一个标记），淡入落在旁白结束之后，画面早停了。

## 逐条清单与修法

| beat | 元素 | 修前 | 修法（给的时刻） |
|---|---|---|---|
| intro | 「核心问题：如何选择最多的不冲突活动？」 | `m('today')` = 46.5 = dur | 改为 `m('question')` = 25.5 —— 这句本来就是旁白 `[[question]]`「怎样安排才能开最多的会议呢？」在问的 |
| problem-definition | 「问题定义」 | 无 tw | `0` |
| greedy-concept | 「贪心算法思想」 | 无 tw | `0` |
| wrong-strategy-1 | 「策略1：选择开始时间最早的」 | 无 tw | `0` |
| wrong-strategy-1 | 「直觉：越早开始，留给后面的时间越多」 | 无 tw | `m('intuition')` = 14.7 |
| wrong-strategy-1 | 「❌ 错误策略」 | `m('wrong_strategy')` = 51.9 = dur | `m('wrong_strategy') - 2.5` = 49.4 |
| wrong-strategy-2 | 「策略2：选择持续时间最短的」 | 无 tw | `0` |
| wrong-strategy-2 | 「直觉：短活动占用少，能选更多」 | 无 tw | `m('fit_more')` = 10.2 |
| wrong-strategy-2 | 「❌ 错误策略」 | `m('wrong_strategy')` = 47.4 = dur | `- 2.5` = 44.9 |
| correct-strategy | 「策略3：选择结束时间最早的」 | 无 tw | `0` |
| correct-strategy | 「关键：越早结束，给后续留的空间越大」 | 无 tw | `m('space')` = 12.6 |
| correct-strategy | 「✓ 正确策略」 | `m('right')` = 46.5 = dur | `- 2.5` = 44.0 |
| greedy-demo | 「贪心算法演示」 | 无 tw | `0` |
| greedy-demo | 「排序后（按结束时间）：」 | 无 tw（旁边的顺序串本来就会显示） | `m('order')` = 16.8，与顺序串同时出现 |
| algorithm | 「算法实现」 | 无 tw | `0` |
| proof | 「正确性证明（交换论证）」 | 无 tw | `0` |
| applications | 「实际应用」 | 无 tw | `0` |
| greedy-vs-dp | 「贪心算法 vs 动态规划」 | 无 tw | `0` |
| variants | 「活动选择的变体」 | 无 tw | `0` |
| summary | 「总结」 | 无 tw | `0` |

**没有删任何一条**：20 个全是标题/旁白正在讲的判断句，一律补淡入，没有为了归零而删内容。

另外把三个 beat 的「❌/✓ 策略」结论行从 y=590 下移到 645：它们原来不显示，现在显出来就贴在「只选了1个活动 / 最优解…」那一行下面，拉开 55px 才不显拥挤。

## 门禁原文

```
$ node algorithms/scripts/dead-elements.js ch16 ch17 ch18
ch16  ✓  从未显示的元素   0  涉及 beat 0
ch17  ✓  从未显示的元素   0  涉及 beat 0
ch18  ✓  从未显示的元素   0  涉及 beat 0

合计 0 个从未显示的元素；有问题章节 0 个
```

```
$ node algorithms/scripts/visual-audit.js ch16 ch17 ch18 --strict
ch16  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch17  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch18  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个
```

```
$ node algorithms/scripts/contrast-audit.js ch16 ch17 ch18

对比度 <2 的章节: 0/3
```

```
$ node verify_ch.js ch18
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

（13 个 beat 全绿：intro 0.81 / problem-definition 1.00 / greedy-concept 0.95 / wrong-strategy-1 1.00 / wrong-strategy-2 1.00 / correct-strategy 1.00 / greedy-demo 1.00 / algorithm 1.00 / proof 1.01 / applications 1.00 / greedy-vs-dp 1.01 / variants 1.01 / summary 1.00）

## 截图

- `audit/problem-definition-100pct.png` —— 标题「问题定义」（修前不存在）
- `audit/wrong-strategy-1-100pct.png` —— 标题 +「直觉：越早开始…」+ 结论行「❌ 错误策略」三处同框（修前三处都不存在）
- `audit/summary-100pct.png` —— 标题「总结」+ 七条要点
- `audit/greedy-demo-40pct.png` —— 标题「贪心算法演示」+「排序后（按结束时间）：」与顺序串同步出现
