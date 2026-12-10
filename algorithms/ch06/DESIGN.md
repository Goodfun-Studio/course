# Ch06: 快速排序：分治法的杰作 — 设计方案

> 依据实际交付内容整理（12 beats / 1060.2s / 17.67 分钟 / 174 marks），非事先设想。
> 数据来源：Playwright 读 `window.BEATS` + `window.TIMINGS`，旁白取自 `narration.zh.json`。

## 章节概览

| 项 | 值 |
|---|---|
| 章节 ID | ch06 |
| 主题 | 快速排序（分治 / Partition / pivot 选择 / 复杂度 / 稳定性） |
| beat 数 | 12 |
| 总时长 | 1060.2 s ≈ **17.67 分钟** |
| `CHAPTER.minutes` | 18（实测 17.67，一致） |
| 音频 | `audio/zh/*.mp3` 共 12 个，**WordBoundary 重新合成**；`dur` = ffprobe 实测 + 全章统一尾 1.00 s；voice = `zh-CN-YunxiNeural` |
| 旁白原文 | `narration.zh.json`，`[[mark]]` 共 174 个，**174 个全部被 `index.html` 引用** |
| 时间轴 | mark 驱动，12 个 beat 共 **174 个 mark**，时刻来自 edge-tts **WordBoundary 真实词边界** |
| tw 调用总数 | 259（静态计数） |
| 单 beat 最长 | `pivot_choice` **122.25 s**（18 个 mark，32 个 tw） |

**教学主线**：这一章是「**工作量放在分解、不放在合并**」这一句话的展开。
`divide_conquer` 把快排和归并排序的差异钉死（归并贵在合并、快排贵在分区），
后面 5 个 beat 都在回答同一个问题：**分得均匀不均匀，代价差多少**（最好 / 最坏 / 平均）。

## 时间轴约定

- 本章用 `(m, dur)` 签名，动画时刻由 `m('mark')` 驱动。
- **mark 时刻是真实词边界**：`generate_audio.py` 用 edge-tts 的 `WordBoundary` 事件
  拿到每个词的起止时间，按 `[[mark]]` 在旁白中的字符位置映射到对应词；
  `generate_timings.py` 用 ffprobe 量每个 mp3 的实测时长，加**全章统一** `TAIL = 1.00 s`
  作为 `dur`（不做逐 beat 手调）。旁白 `narration.zh.json` 一字未动。
- **每个 beat 的最后一条元素**都写成

  ```js
  tw(last, { o: 1 }, m('last_mark'), dur - m('last_mark'), out);
  ```

  让 `max(t0 + dur)` 恰好等于 `dur`，12 个 beat 的「动画/旁白时长比」全部 = **1.00**。
  与旧版不同，淡入时长不再被拉到几十秒：12 处的实际淡入时长（全部由数据算出）：

  | beat | 收尾 mark | mark 时刻 | `dur − mark` = 淡入时长 |
  |---|---|---|---|
  | `intro` | `magic` | 46.73 | 2.32 s |
  | `divide_conquer` | `practical` | 52.60 | 2.28 s |
  | `partition` | `power` | 49.11 | 2.07 s |
  | `partition_demo` | `lomuto` | 64.31 | 2.31 s |
  | `pivot_choice` | `introsort` | 119.94 | 2.31 s |
  | `recursion` | `importance` | 93.08 | 2.31 s |
  | `best_case` | `benchmark` | 89.56 | 2.69 s |
  | `worst_case` | `introsort` | 103.74 | 2.28 s |
  | `average_case` | `real_use` | 93.88 | 2.26 s |
  | `in_place` | `hit` | 97.45 | 2.14 s |
  | `stability` | `python` | 115.28 | 2.41 s |
  | `summary` | `classic` | 106.84 | 2.28 s |

- **场景分组 + `hide()`**：`pivot_choice`（18 mark）与 `recursion`（18 mark）等密集 beat
  不把元素堆在一块面板上，而是分成场景组（`gS1`–`gS4`、`gLines`/`gTree`/`gStack`/`gDfs`），
  场景切换时 `hide(旧组, m('新场景mark'))`，避免同线重叠与视觉拥堵。
- **公式逐词出现**：`pivot_choice:math`、`worst_case:formula`、`average_case:height`/`calc`、
  `best_case:why` 等数学推导 mark 不整行淡入，而是逐项 `T()` + `tw()` 分步出现。
- **纯旁白 mark 只给轻提示**（如柱子变色 / `pulse` 标题），并加注释说明，不抢画面。
- 一个 mark 驱动多步动画时，在窗口内错开（如 `+0.8` / `+1.4` / `+2.8` / `+3.0`），
  不跨进下一个 mark。
- `timings.js` 为 `window.TIMINGS = {...}` 格式，`cues: []`。

## Beat 结构

| # | id | 标题 | 时长 | marks | tw 数 | 核心内容 |
|---|---|---|---|---|---|---|
| 1 | `intro` | 问题呈现 | 49.1s | 8 | 10 | 排序无处不在；Hoare 1960；标准库都在用 |
| 2 | `divide_conquer` | 分治策略 | 54.9s | 8 | 9 | 分治三步；快排**不做合并**；与归并对比 |
| 3 | `partition` | Partition：分区操作 | 51.2s | 9 | 11 | 选 pivot、分两侧、pivot 一步到位 |
| 4 | `partition_demo` | **Partition 演示**（核心 ⭐） | 66.6s | 13 | 25 | 4 2 9 1 7 3 8 5 6，双指针扫描 + 3 次交换 |
| 5 | `pivot_choice` | Pivot 选择策略 | 122.3s | 18 | 32 | 首元素 / 随机 / 三数取中 / 内省排序 |
| 6 | `recursion` | 递归调用 | 95.4s | 18 | 28 | 递归调用栈可视化、深度优先、树形与链形 |
| 7 | `best_case` | 最好情况 | 92.3s | 16 | 30 | 每次取中位数 → 树高 log n |
| 8 | `worst_case` | 最坏情况 | 106.0s | 16 | 25 | 已有序 + 取首元素 → 退化成链 → O(n²) |
| 9 | `average_case` | 平均情况 | 96.1s | 16 | 23 | 3:7 分割 → 1.8 log n，仍 O(n log n) |
| 10 | `in_place` | 原地排序 | 99.6s | 16 | 26 | O(log n) 栈；尾递归 / 先递归小的一半 |
| 11 | `stability` | 稳定性 | 117.7s | 19 | 21 | 不稳定；多关键字排序才需要稳定 |
| 12 | `summary` | 总结 | 109.1s | 17 | 19 | 分治 + 分区；Lomuto vs Hoare；四维结论 |

> 表格每项 1 位小数，逐项四舍五入后合计 1060.3；实测（未舍入）**1060.2**，差值来自舍入。

结构上是「**动机 → 分治定位 → 分区原理 → 分区演示 → pivot 策略 → 递归形态 → 三种代价 → 空间 → 稳定性 → 总结**」。
`partition_demo` 排在第 4 位（而不是最后），因为它演示的是**一个局部操作**；
三次代价分析（7–9）需要观众已经看过分区，才有「分得不好会怎样」的体感。

## 核心动画：`partition_demo`（第 4 beat / UI 5/12）

### 图形结构

```
 y=70             Partition 演示：双指针扫描              ← 标题
 y=430  ───────────────────────────────────────────   ← 基线（柱子自下而上）

         ┌────┐┌────┐┌────┐┌────┐┌────┐┌────┐┌────┐┌────┐┌────┐
         │ 4  ││ 2  ││ 9  ││ 1  ││ 7  ││ 3  ││ 8  ││ 5  ││ 6  │   ← 柱子：高 = 值 × 30
         └────┘└────┘└────┘└────┘└────┘└────┘└────┘└────┘└────┘     pivot（最后一个，6）用琥珀 PIVOT
 y=458   索引刻度 0…8
 y=468-567   ↑ i 指针（绿）/ ↑ j 指针（蓝），随扫描移动
 y=615       为什么选最后一个？实现简单…                    ← why_last 提示
 y=668       i：小于区的末尾　　j：扫描指针                  ← 指针图例
 y=721       规则：arr[j] < pivot → 与 arr[i+1] 交换…      ← 规则行
 y=774       最后：把 pivot 6 换到 i+1 = 位置 5              ← final_swap 提示
 y=827       分区完成：6 左边都比它小，右边都比它大          ← done 大字
 y=872       Lomuto 分区法：最容易理解的分区算法            ← 收尾提示
```

辅助函数：

| 函数 / 元素 | 作用 |
|---|---|
| `drawBars` 未用（本 beat 手写柱子） | 因为需要在扫描过程中**逐根平移 x 坐标**，整组重绘做不到 |
| `bars[]` / `labs[]` | 柱子与数值标签；交换时**平移 x 坐标**，让「看出是两根柱子换了位置」 |
| `mkPtr(color, label)` | 指针箭头 + 标签，`moveTo(idx, t0)` 把箭头移到第 idx 根 |
| `swapVals(a, b, t0)` | 按**值**交换两个元素的位置（柱子 + 标签一起平移 0.6 s） |
| `flash(el, t0)` | 柱子变红提示正在交换 |
| `tw(el, {c_fill}, t0, dur)` | 颜色补间（`c_fill` 是引擎的颜色前缀属性） |

### 动画要素

| 阶段 | mark | 画面动作 |
|---|---|---|
| 出场 | 1.0 s 起 | 9 根柱子按 0.7 s 间隔依次淡入（旁白读数字时） |
| 索引 | `m('demo')` | 索引刻度 0…8 按 0.08 s 间隔淡入 |
| 选 pivot | `m('choose')` | pivot 柱（6）变琥珀 + 「pivot = 6」标签 |
| 为什么是最后 | `m('why_last')` | 「为什么 pivot 选最后一个？」提示行 |
| 规则 | `m('pointers')` | 双指针公式行淡入 |
| 扫描 | `m('init')` → `m('scan')` | i / j 指针随扫描移动；`arr[j] < pivot` 时柱子变红、换位、变绿 |
| 继续 | `m('continue')` / `m('step')` | 扫描继续的轻提示 |
| 收尾交换 | `m('final_swap')` | pivot 落到位置 i+1，整段变绿 |
| 完成 | `m('done')` | 「分区完成！」淡入 |
| 收尾 | `m('lomuto')` | Lomuto 命名提示，淡入时长 = `dur − mark` |

颜色语义：灰 `UNSORTED` = 未处理；琥珀 `PIVOT` = 基准；绿 `LESS` = 已归入「小于 pivot」区；
红 `SWAP` = 正在换位；绿 `SORTED` = 分区完成。

### 规格

- 柱宽 100 px、步长 112 px、最高柱 9×30 = 270 px（不会顶到 y=70 的标题）
- 交换用 **x 坐标补间**（0.6 s，`io`），不是瞬时对调
- 动画结束 `m('lomuto')` 之后持续到 `dur`，比值 1.00

## 各 beat 内容要点

| beat | 讲什么 | 画面重点 |
|---|---|---|
| `intro` | 排序无处不在；Hoare 1960 年 20 分钟想出来；实际最快 | 无序柱状图 + 四句页脚；`magic` 处柱子整体变绿收束 |
| `divide_conquer` | 分治三步；**快排把工作放在分解，不需要合并** | 与归并排序并排对照（`no_merge`/`direct`/`free_combine`），这是本章的定位句 |
| `partition` | 分区：选 pivot、小的放左、大的放右、pivot 落位 | 三色分区示意；`split`/`power` 处给出分区力量感 |
| `partition_demo` | 双指针扫描（Lomuto）跑一遍 | 见上「核心动画」 |
| `pivot_choice` | 四种策略：首/尾元素、随机、三数取中、内省排序 | 四场景切换（`gS1`–`gS4`）：简单策略 → 有序退化 → 随机 → 三数取中；`math` 逐词给公式 |
| `recursion` | 递归调用栈、深度优先、树形 vs 链形 | 场景组切换（`gLines`/`gTree`/`gStack`/`gDfs`）；`tree` 处长出平衡二叉树 |
| `best_case` | 每次取中位数 → 树高 log n，每层 O(n) | 完美平衡二叉树逐步生长（16 → 7/8 → 3,3/4,3）；`why` 逐词给公式 |
| `worst_case` | 已有序 + 取首元素 → 链 → O(n²) | 递归树退化成一条竖链（`chain`），`formula` 逐词给 n(n−1)/2 |
| `average_case` | 3:7 分割 → 1.8 log n，常数变大但仍 O(n log n) | 不平衡树；`height`/`calc` 逐词算 log_{1/0.7}(n) |
| `in_place` | 原地：只用 O(log n) 栈；尾递归 / 先递归小的一半 | 与归并的 O(n) 额外数组对比（`merge`），`tail` 处讲栈深度恒 ≤ log n |
| `stability` | 不稳定；什么时候才需要稳定 | 年龄/姓名两人表格（`age`）；`java`/`python` 收在标准库实现 |
| `summary` | 分治 + 分区；Lomuto vs Hoare；复杂度/空间/稳定性四维 | 四行结论 + `qsort`/`Arrays.sort`/`introsort` 的落地 |

## 已知问题和修复

| 状态 | 问题 | 处理 / 理由 |
|---|---|---|
| ✅ | **99 个 mark 未接线**（12 个 beat 全中，全库最差） | **已修**：`index.html` 全部重写，174 个 mark 全部由 `m()` 驱动；密集 beat 用场景分组 + `hide()`，数学 mark 逐词出现 |
| ✅ | **mark 时刻是字数比例估算**，不是真实词边界 | **已修**：`generate_audio.py` 改用 edge-tts `WordBoundary`；`generate_timings.py` 用 ffprobe 实测 + 全章统一尾 1.00 s |
| ✅ | `partition_demo` 的 `exampleStart`/`continueStart`/`scanStart` 未使用；`why_last`/`step`/`lomuto` 零引用 | **已修**：三个变量删除，三个 mark 全部接上画面 |
| ✅ | 12 个 beat 比值靠 `dur − m(mark)` 拉伸最后一条淡入，最长 49.1 s，观感发灰 | **已修**：内容铺到 `dur` 之前，淡入时长全部回到 2–3 s 量级 |
| ✅ | `partition_demo` 柱子位置错误（`x` 与高度混用） | 已修（`ROUND3_REPORT.md` 缺陷 1） |
| ✅ | 动画错位从 2–5 s 恶化到 38 s | 已修（`ROUND3_REPORT.md` 缺陷 2） |
| ✅ | 10 处文字重叠（页脚四句堆在 y=640/650/680/730） | 已修：改成 45 px 节距的收尾条，一句不删 |
| ✅ | `partition_demo` 只演示 Lomuto（单指针） | **有意为之（取舍）**：Hoare 双指针法在 `summary` 用一句话对比，两个分区法都展开动画会让本章再长 3 分钟 |
| ✅ | `stability` 只给结论 + 一个例子 | **有意为之（取舍）**：稳定性是「知道就行」的知识点，不值得 20 秒动画 |

---

*本文件按实际交付内容整理。门禁实测：`visual-audit --strict` OVERLAP 0 / OUTSIDE 0 / ORIGIN 0 / EMPTY 0；
`dead-elements` 0；`contrast-audit` <2 的文字 0 条；`tween-args` 无写反；`verify_ch` 比值/覆盖/demo 全合格。*