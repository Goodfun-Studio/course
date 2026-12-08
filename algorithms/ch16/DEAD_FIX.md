# ch16 DEAD_FIX —— 「建了但从未显示」的元素

工具：`node algorithms/scripts/dead-elements.js ch16`（beat 内采 10 个时刻，判「曾经有效 opacity > 0.5」且「结束时 ≤ 0.05」且仍在 DOM 里）

**修前 6 个 / 修后 0 个。**

| beat | 元素 | 修前 | 判定 | 修法 |
|---|---|---|---|---|
| recursive | `<rect>` 162×27 | 从未显示 | 该显示却没显示 | 高亮条 1（`for neighbor in graph[node]:`）原先只在 `m('neighbors')` 亮 0.2 约 1 秒就熄灭，采样跨过去了。改为**从 `m('mark')` 亮起并留到片尾**（旁白 `[[mark]]` → `[[neighbors]]` 讲的就是这两行，讲完不该立刻抹掉），亮度保持 0.2 不遮挡代码 |
| recursive | `<rect>` 315×27 | 从未显示 | 同上 | 高亮条 2（`if neighbor not in visited:` / 递归调用块）改为从 `m('neighbors')` 亮起并留到片尾 |
| dfs-demo | `<rect>` 108×40 + `<text>`「G」 | 从未显示 | **死代码（重复副本）** | 栈顶格位只有 y=604 一个，D/E/F/G 各自新建了一份框：G 那一份压在 F 的位置上、只在片尾亮 1.3 秒（72.1s→74.1s，采样点在 71.1s / 79.0s，两次都错过），而旁白 `[[f]]`「C 入栈，访问 C 的邻居 F，然后是 G」**从没说 G 入栈**。改为 D/E/F/G **共用同一个栈顶格位**（`setTop()/popTop()`，只换标签），不再新建重叠副本 —— 现在「调用栈: A / C / G」是正确的栈状态，见 `audit/dfs-demo-93pct.png` |
| components | `<rect>` 162×23 | 从未显示 | 该显示却没显示 | 高亮条 1 原先只亮 `m('complete')` 后 1 秒；`dur=42.24`，采样点 25.3s / 29.6s 都错开。改为讲到 `[[complete]]` 亮起并留到片尾 |
| components | `<rect>` 135×23 | 从未显示 | 同上 | 高亮条 2 同样改为 `m('count')` 亮起并留到片尾 |

判据说明：`dead-elements` 的「曾显示」阈值是 0.5，而这类高亮条本身设计成 0.2 的半透明色块 —— 只要它**中途熄灭到 0**，就同时满足「从未 > 0.5」和「结束时 ≤ 0.05」，必然被报出来。所以修法不是「调亮」（0.5 的色块会糊住代码），而是**不要在讲解中途抹掉重点行**。

## 连带修复（同一批文件、同一轮门禁暴露出来的）

1. **concept / tree-traversal 的文字与底同色（对比度 1.00）**
   卡片原本写的是静态 `opacity: 0.2` + `tw(box, { o: 1 })`，而 `render()` 是按状态值写 `opacity` 属性的 —— `o:1` 把 0.2 覆写成不透明，卡片变成实心色块，而卡片标题又用了**同一个 color**：
   `「深度优先」#f39c12 on #f39c12` = 1.00、`「回溯」#f1c40f on #f1c40f` = 1.00、`「后进先出」#3498db on #3498db` = 1.00，`tree-traversal` 的「前序/中序/后序遍历」同病。
   改为 `tw(box, { o: 0.2 })`（真·20% 淡染），标题就浮在淡底上了。见 `audit/concept-100pct.png`。
2. **comparison 的 2 处 strict 窄条相交**
   `「拓扑排序、环检测、路径搜索」×「最短路径、层序遍历」同一行横向交叠 32px` —— 数据列原来 `anchor:start`、列心 300/550，最长一行 13 个字（22 号）直接压到 BFS 列上。
   改为列心 `[90, 350, 640]`、数据列 `anchor:middle`、单元格 20 号字。见 `audit/comparison-100pct.png`。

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
$ node verify_ch.js ch16
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

## 截图

- `audit/concept-100pct.png` —— 「深度优先 / 回溯 / 后进先出」三个卡片标题现在看得见（修前是同色压同色，1.00）
- `audit/recursive-100pct.png` —— 两处代码高亮条现在跟着旁白停在 `for neighbor…` / `if neighbor not in visited:` 上
- `audit/dfs-demo-93pct.png` —— 调用栈 A / C / G，栈顶 G 是原来那份「从未显示」的框
- `audit/components-100pct.png` —— 两处连通分量关键行高亮
- `audit/comparison-100pct.png` —— 最后一行「拓扑排序、环检测、路径搜索」与 BFS 列完全分开
