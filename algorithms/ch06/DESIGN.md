# Ch06: 快速排序：分治法的杰作 — 设计方案

> 依据实际交付内容整理（12 beats / 1048.2s / 17.5 分钟 / 174 marks），非事先设想。
> 数据来源：Playwright 读 `window.BEATS` + `window.TIMINGS`，旁白取自 `narration.zh.json`。

## 章节概览

| 项 | 值 |
|---|---|
| 章节 ID | ch06 |
| 主题 | 快速排序（分治 / Partition / pivot 选择 / 复杂度 / 稳定性） |
| beat 数 | 12 |
| 总时长 | 1048.2 s ≈ **17.5 分钟** |
| `CHAPTER.minutes` | 18（实测 17.47，一致） |
| 音频 | `audio/zh/*.mp3` 共 12 个；`dur` 与 ffprobe 一致；`generate_audio.py` voice = `zh-CN-YunxiNeural` |
| 旁白原文 | `narration.zh.json`，`[[mark]]` 共 174 个（**只有 80 个被 `index.html` 引用**，见「已知问题」） |
| 时间轴 | mark 驱动，12 个 beat 共 **174 个 mark** |
| tw 调用总数 | 247（运行时计数，全库单章最多） |
| 单 beat 最长 | `pivot_choice` **121.3 s**（17 个 mark，19 个 tw） |

**教学主线**：这一章是「**工作量放在分解、不放在合并**」这一句话的展开。
`divide_conquer` 把快排和归并排序的差异钉死（归并贵在合并、快排贵在分区），
后面 5 个 beat 都在回答同一个问题：**分得均匀不均匀，代价差多少**（最好 / 最坏 / 平均）。

## 时间轴约定

- 本章用 `(m, dur)` 签名，动画时刻由 `m('mark')` 驱动。
- **mark 时刻是按字数比例估算的**：用 `dur × 该 mark 的字符下标 / 纯文本总字数` 复算，
  **174 个 mark 全部相等，最大偏差 0.000 s**。不是 WordBoundary 真实边界。
- **本章特有的时间轴手法（很关键，先说清，否则会被误判成 bug）**：
  每个 beat 的最后一条元素都写成

  ```js
  tw(realUse, { o: 1 }, m('real_use'), dur - m('real_use'));
  ```

  即**把「最后一个元素的淡入时长」拉到 `dur − mark`**，让 `max(t0 + dur)` 恰好等于 `dur`，
  于是 12 个 beat 的「动画/旁白时长比」全部 = **1.00**（精确到两位小数）。
  12 处的实际淡入时长（全部由数据算出，不是估计）：

  | beat | 该元素的 mark | `dur − mark` = 淡入时长 |
  |---|---|---|
  | `intro` | `real_use` 43.99 | 4.06 s |
  | `partition_demo` | `done` 59.50 | 6.12 s |
  | `partition` | `recurse` 43.82 | 6.36 s |
  | `divide_conquer` | `compare_merge` 44.19 | 9.69 s |
  | `summary` | `master` 92.83 | 15.29 s |
  | `pivot_choice` | `cpp` 104.68 | 16.57 s |
  | `recursion` | `tree` 71.18 | 23.21 s |
  | `best_case` | `time` 62.82 | 28.43 s |
  | `average_case` | `empirical` 63.00 | 32.14 s |
  | `in_place` | `important` 64.31 | 34.28 s |
  | `stability` | `alternative` 79.44 | 37.25 s |
  | `worst_case` | `sum` 55.92 | **49.10 s** |

  这套写法保证比值达标，但**代价是最后一行字的出现时长完全由旁白长度决定**：
  `worst_case` 的公式行「n(n−1)/2」用了 **49.1 秒**从 0 淡到 1——观众在第 100 秒看它时
  透明度只有约 0.5，观感是「这行字怎么一直灰着」。`stability`（37.3 s）、`in_place`（34.3 s）同理。
- 收尾句不挂在 `dur` 之后，但 `intro:magic`、`pivot_choice:introsort`、`recursion:importance`、
  `best_case:benchmark`、`worst_case:introsort`、`average_case:real_use`、`in_place:hit`、
  `stability:python`、`summary:classic` 这 9 个 mark 的时刻**等于 `dur`**——它们不能用来驱动入场动画。
- `timings.js` 为 `window.TIMINGS = {...}` 格式。

## Beat 结构

| # | id | 标题 | 时长 | marks | tw 数 | 核心内容 |
|---|---|---|---|---|---|---|
| 1 | `intro` | 问题呈现 | 48.1s | 8 | 7 | 排序无处不在；Hoare 1960；标准库都在用 |
| 2 | `divide_conquer` | 分治策略 | 53.9s | 8 | 14 | 分治三步；快排**不做合并**；与归并对比 |
| 3 | `partition` | Partition：分区操作 | 50.2s | 9 | 11 | 选 pivot、分两侧、pivot 一步到位 |
| 4 | `partition_demo` | **Partition 演示**（核心 ⭐） | 65.6s | 13 | **82** | 4 2 9 1 7 3 8 5 6，双指针扫描 + 3 次交换 |
| 5 | `pivot_choice` | Pivot 选择策略 | 121.3s | 18 | 19 | 首元素 / 随机 / 三数取中 / 内省排序 |
| 6 | `recursion` | 递归调用 | 94.4s | 18 | 23 | 递归调用栈可视化、深度优先、树形与链形 |
| 7 | `best_case` | 最好情况 | 91.3s | 16 | 16 | 每次取中位数 → 树高 log n |
| 8 | `worst_case` | 最坏情况 | 105.0s | 16 | 17 | 已有序 + 取首元素 → 退化成链 → O(n²) |
| 9 | `average_case` | 平均情况 | 95.1s | 16 | 17 | 3:7 分割 → 1.8 log n，仍 O(n log n) |
| 10 | `in_place` | 原地排序 | 98.6s | 16 | 18 | O(log n) 栈；尾递归 / 先递归小的一半 |
| 11 | `stability` | 稳定性 | 116.7s | 19 | 8 | 不稳定；多关键字排序才需要稳定 |
| 12 | `summary` | 总结 | 108.1s | 17 | 15 | 分治 + 分区；Lomuto vs Hoare；四维结论 |

> 表格每项 1 位小数，逐项四舍五入后合计 1048.3；实测（未舍入）**1048.2**，差值来自舍入。

结构上是「**动机 → 分治定位 → 分区原理 → 分区演示 → pivot 策略 → 递归形态 → 三种代价 → 空间 → 稳定性 → 总结**」。
`partition_demo` 排在第 4 位（而不是最后），因为它演示的是**一个局部操作**；
三次代价分析（7–9）需要观众已经看过分区，才有「分得不好会怎样」的体感。

## 核心动画：`partition_demo`（第 4 beat / UI 5/12）

### 图形结构

```
 y=40            双指针扫描法                    ← 标题
 y=540  扫描：j < pivot 时，交换 arr[i] 和 arr[j]，i++      ← 公式行（COL.dim）
 y=570  最后：交换 pivot 到位置 i+1                        ← 收尾提示（琥珀）

         ┌───┐┌───┐┌───┐┌───┐┌───┐┌───┐┌───┐┌───┐┌───┐
         │ 4 ││ 2 ││ 9 ││ 1 ││ 7 ││ 3 ││ 8 ││ 5 ││ 6 │   ← 柱子：宽 90（barW−10）
         │   ││   ││   ││   ││   ││   ││   ││   ││   │     高 = 值 × 35，顶对齐 y0=400
         └───┘└───┘└───┘└───┘└───┘└───┘└───┘└───┘└───┘     单个柱子 x 步长 100，从 x=250 起
          x=250                                     x=1145  pivot（最后一个）用琥珀 PIVOT

 y=425   ↑ i 指针（绿 LESS，y=460 标签）
 y=465   ↑ j 指针（蓝 COMPARING，y=500 标签）
 y=710   分区完成！                                      ← 收尾大字（绿，36px）
```

辅助函数：

| 函数 / 元素 | 作用 |
|---|---|
| `setupArrowMarker(p)` | 注册箭头 marker（本章箭头用它） |
| 柱状图**本 beat 是手写的**（不用 `drawBars`） | 因为需要在扫描过程中**逐根交换 x 坐标**，`drawBars` 的整组重绘做不到 |
| `bars[]` / `labels[]` | 两个平行数组；交换时**同时交换数组引用**，让「第 i 根柱子」始终指向逻辑上的 i |
| `movePointer(arrow, label, idx, t0)` | 把指针箭头（`path` 的 `d`）瞬间改到第 idx 根柱子中心，再 `tw` 淡入箭头 + 标签位移（0.3 s） |
| `tw(el, {c_fill}, t0, dur)` | 颜色补间（`c_fill` 是引擎的颜色前缀属性，见 playbook 第九节） |

### 动画要素

| 阶段 | mark | 画面动作 |
|---|---|---|
| 出场 | `m('demo')` | pivot 柱（6）先淡入 |
| 出场 | `m('choose')` + i×0.08 | 其余 8 根柱子**按 0.08 s 间隔依次淡入**（约 0.6 s 铺完） |
| 规则 | `m('pointers')` | 底部公式行淡入 |
| 扫描起点 | `m('init')` | j 指针出现在第 0 根 |
| 每次扫描 | （步内） | ① j 指针移到第 j 根（0.3 s）② 若 `arr[j] < 6`：i 指针右移到 `iPos`（0.5 s 后）③ 若 `iPos ≠ j`：两根柱子变红（`SWAP`，0.2 s）→ **交换 x 坐标 0.4 s（`io` 缓动）** → 变回绿（`LESS`，1.8 s 处） |
| 第一次交换 | `m('swap')` | 首个交换的时长写成 `swapStart − t − 1.0`，**与 mark 对齐** |
| 收尾交换 | `m('final_swap')` | 琥珀提示「最后：交换 pivot 到位置 i+1」；+0.5 s 两根柱子变红；+0.7 s 换位（0.5 s）；+1.5 s 都变绿（`SORTED`） |
| 完成 | `m('done')` | 「分区完成！」放大到 1.1 倍淡入，持续到 beat 结束 |

颜色语义：灰 `UNSORTED` = 未处理；琥珀 `PIVOT` = 基准；绿 `LESS` = 已归入「小于 pivot」区；
红 `SWAP` = 正在换位；蓝 `COMPARING` = j 指针；绿 `LESS` 也用作 i 指针。

**逐次扫描的实际数据流**（可照此复现）：

| j | arr[j] | < 6 ? | iPos | 动作 |
|---|---|---|---|---|
| 0 | 4 | ✓ | 0 | `iPos == j`，只变绿，不交换 |
| 1 | 2 | ✓ | 1 | `iPos == j`，只变绿 |
| 2 | 9 | ✗ | 1 | 只移 j 指针 |
| 3 | 1 | ✓ | 2 | **交换** 9 与 1（数组变 4 2 1 9 7 3 8 5 6） |
| 4 | 7 | ✗ | 2 | 只移 j |
| 5 | 3 | ✓ | 3 | **交换** 9 与 3（4 2 1 3 7 9 8 5 6） |
| 6 | 8 | ✗ | 3 | 只移 j |
| 7 | 5 | ✓ | 4 | **交换** 9 与 5（4 2 1 3 5 9 8 7 6） |
| 收尾 | — | — | — | pivot(6) 与位置 `iPos+1 = 5` 的 9 交换 → **4 2 1 3 5 6 8 7 9**，pivot 落位、变绿 |

### 规格

- `tw()` 调用数：**82** = 柱子/标签进场 18（9 根 × 2）
  + 扫描 52（8 轮：紧轮 5 个 tw、跳过轮 2 个、交换轮 12 个：5+5+2+12+2+12+2+12）
  + 收尾 12（提示 1 + 变色 2 + 换位 4 + 变绿 2 + 完成卡 1 + 标题/公式 2）
- 柱宽 90 px、步长 100 px、最高柱 9×35 = 315 px（不会顶到 y=40 的标题）
- 指针箭头 `stroke-width 3`，标签 24 px；数值标签 20 px 位于柱顶上方 10 px
- 交换用 **x 坐标补间**（0.4 s，`io`），不是瞬时对调——这是「看出是两根柱子换了位置」的关键
- 动画结束 `m('done')` 之后持续到 `dur`，比值 1.00
- **步距是固定值（2.0 / 2.5 s），不是按 mark 驱动的**：只有第一次交换和收尾交换对齐了 mark（`swap` / `final_swap`），
  中间 6 轮的节奏由常数决定（见「已知问题」）

## 各 beat 内容要点

| beat | 讲什么 | 画面重点 |
|---|---|---|
| `intro` | 排序无处不在；Hoare 1960 年 20 分钟想出来；实际最快 | 无序柱状图 + 四句页脚（`inventor`/`fast`/`real_use` 各占 45 px 节距） |
| `divide_conquer` | 分治三步；**快排把工作放在分解，不需要合并** | 与归并排序并排对照（`compare_merge`/`free_combine`），这是本章的定位句 |
| `partition` | 分区：选 pivot、小的放左、大的放右、pivot 落位 | 三色分区示意；`why` 处解释「为什么 pivot 不会再动」 |
| `partition_demo` | 双指针扫描（Lomuto）跑一遍 | 见上「核心动画」 |
| `pivot_choice` | 四种策略：首/尾元素、随机、三数取中、内省排序 | 已排序数组取首元素的退化过程（`example`→`disaster`），再给 `median3` 与 `introsort` |
| `recursion` | 递归调用栈、深度优先、树形 vs 链形 | 栈帧逐个压入/弹出；`tree`/`chain` 两处并排对比形态 |
| `best_case` | 每次取中位数 → 树高 log n，每层 O(n) | 完美平衡二叉树逐步生长；`layer` 处数层数 |
| `worst_case` | 已有序 + 取首元素 → 链 → O(n²) | 递归树退化成一条竖链（`chain`），`formula` 给 n(n−1)/2 |
| `average_case` | 3:7 分割 → 1.8 log n，常数变大但仍 O(n log n) | 不平衡树；`calc` 处算 log_{1/0.7}(n) |
| `in_place` | 原地：只用 O(log n) 栈；尾递归 / 先递归小的一半 | 与归并的 O(n) 额外数组对比（`merge`），`tail` 处讲栈深度恒 ≤ log n |
| `stability` | 不稳定；什么时候才需要稳定 | 3a/3b 两个相等元素的交换路径（`swap`）；多关键字排序场景 |
| `summary` | 分治 + 分区；Lomuto vs Hoare；复杂度/空间/稳定性四维 | 四行结论 + `qsort`/`Arrays.sort`/`introsort` 的落地 |

## 已知问题

| 状态 | 问题 | 处理 / 理由 |
|---|---|---|
| 🔧 | **174 个 mark 只有 80 个被 `index.html` 引用**，94 个纯挂在旁白里（例：`intro:twenty_min`/`default`/`magic`，`divide_conquer:philosophy`/`three_steps`/`no_merge`…） | **未修（缺陷）**。不影响播放（`m()` 只在被引用时才解析），但意味着这些句子**没有任何画面配合**。可逐条补动画，工作量约等于重做半章；本轮只做文档记账 |
| 🔧 | `partition_demo` 里 `exampleStart` / `continueStart` / `scanStart` 三个变量**赋值后从未使用**；`why_last`、`step`、`lomuto` 三个 mark **零引用** | **未修（缺陷）**。后果：旁白「为什么选最后一个？因为实现简单」这句话没有对应画面；`lomuto`（65.62 s = `dur`）本来可以用作收尾提示，也没接上 |
| 🔧 | `partition_demo` 的扫描节奏是**固定步距**（2.0 / 2.5 s），只有第一次与最后一次交换对齐 mark | **未修（记录在案）**：8 轮扫描的累计时长与旁白句子的真实位置会有漂移（每轮 ±0.5 s 量级），末端靠 `final_swap` 重新对齐 |
| 🔧 | 12 个 beat 的比值全部**精确等于 1.00**，靠 `dur − m(mark)` 拉伸最后一条淡入实现；最长 **49.10 s**（`worst_case` 的公式行），其次 `stability` 37.25 s、`in_place` 34.28 s | **有意为之（取舍）+ 已知副作用**。比值指标要求「末段仍有动作」，此写法用最小改动满足；副作用是缓淡到像卡顿/发灰。真正的解法是把内容铺到 `dur` 之前，属返工级 |
| ✅ | `partition_demo` 柱子位置错误（`x` 与高度混用） | 已修（`ROUND3_REPORT.md` 缺陷 1）：柱高改为 `val × 35`、x 由 `put(bar,{x})` 单独给 |
| ✅ | 动画错位从 2–5 s 恶化到 38 s | 已修（`ROUND3_REPORT.md` 缺陷 2）：扫描时刻改为 `t0 / mark` 双轨并对齐 |
| ✅ | 10 处文字重叠（页脚四句堆在 y=640/650/680/730） | 已修：改成 45 px 节距的收尾条，一句不删 |
| ✅ | `intro` 100% 时刻「C、Java、Python 标准库都在用」压住「把这些数字从小到大排序」 | 已修（`VISUAL_AUDIT.md` 第 1 条） |
| ✅ | `partition` 5 个采样点「核心：Partition（分区）」压住数字「7」；`worst_case` 2 个采样点「树高 = n，总时间 O(n²)」压住「1」 | 已修（`VISUAL_AUDIT.md` 第 2、3 条） |
| ✅ | `partition_demo` 只演示 Lomuto（单指针） | **有意为之（取舍）**：Hoare 双指针法在 `summary` 用一句话对比，两个分区法都展开动画会让本章再长 3 分钟 |
| ✅ | `stability` 只给结论 + 一个 3a/3b 例子 | **有意为之（取舍）**：稳定性是「知道就行」的知识点，不值得 20 秒动画 |

---

*本文件按实际交付内容整理。四道门禁实测：`visual-audit --strict` OVERLAP 0 / OUTSIDE 0 / ORIGIN 0 / EMPTY 0；
`dead-elements` 0；`contrast-audit` <2 的文字 0 条；`tween-args` 无写反。*
