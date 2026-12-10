# Ch38: 布隆过滤器（Bloom Filter）— 设计方案

> 依据实际交付内容整理（12 beats / 551.8s / 9.2 分钟），不是事先设想。
> 数据来源：Playwright 读 `window.BEATS` + `window.TIMINGS` 运行时取值，旁白取自 `narration.zh.json`，
> 时长与 `audio/zh/*.mp3` 的 ffprobe 实测逐一核对。

## 章节概览

| 项 | 值 |
|---|---|
| 章节 ID | ch38 |
| 主题 | 布隆过滤器：位数组 + 多哈希，用可控误判换空间 |
| beat 数 | 12 |
| 总时长 | 551.8 s ≈ **9.2 分钟**（12 个 mp3 实测合计 551.9 s，差值 0.1 s，无尾部留白） |
| 音频 | 12 个真实 mp3（edge-tts `zh-CN-YunxiNeural`） |
| 时间轴 | **mark 驱动**，12 个 beat 共 **161 个 mark**（本章是本批里 mark 最密的章之一） |
| 补间总数 | 158 条 `tw()`；单 beat 最多 `query_demo` **31** 条 |
| 封面标称 | `CHAPTER.minutes = 10`（实测 9.2 分钟，偏差 0.8 分钟） |
| 前置 | ch12 哈希表、ch11 位运算 |
| 后续 | ch39 二分图匹配（同为「用一点不可靠换极大效率」的工程取舍） |

**教学主线**：**判断「一定不存在」可以 100% 可靠，判断「存在」只能给概率**。
位数组 + k 个哈希，用 1% 的空间换掉哈希表的 8GB；代价是假阳性（且只能删了重来）。

## 时间轴约定

- 本章**使用 mark 驱动**：`tw(el, to, m('mark'))`，mark 来自 `timings.js` 的 `marks` 表，
  共 161 个。旁白里的 `[[mark]]` 与代码里的 `m('mark')` 一一对应。
- **收尾 mark 的坑（本章本轮修过 4 处）**：`timings.js` 里每个 beat 的最后一个 mark
  **恰好等于 `dur`**（12 个 beat 全是这样）。挂在它上面的淡入要等旁白讲完才开始 → 永不出现。
  本章为此加了 `closing()` 助手（第 36–37 行）：

  ```js
  const LAST_LEAD = 2;
  const closing = (m, dur, key) => Math.min(m(key), dur - LAST_LEAD);
  ```

  四个 beat 的收尾走了它：`intro`（`tradeoff`）、`problem`（`no_false_negative`）、
  `structure`（`choice`）、`implementation`（`test3`）。其余指向 `dur` 的 mark
  在代码里**没有任何引用**（见「已知问题」第 1 条）。
- **可达性**：`m(key)` 拿到的是 `timings.js` 里的绝对值；`closing` 只对「收尾那一句」生效，
  **不要**把它套在中间 mark 上（会把顺序打乱）。
- **本期最大的一次对比度整改（106 处）**：本章原先把深色板当浅色板用 ——
  浅色板的墨色 `#2c3e50` 直接画在深板上，WCAG 对比度只有 **1.34**。修法是新增两个墨色：
  `INK = '#ece8dc'`（主文字）、`INK2 = '#9aaba3'`（次级文字/旁注），**只用于画在板上的文字**；
  `DARK` 保留原用途（它同时是描边色和浅色卡片上的墨色），全章只剩 2 处 `fill: DARK`。
  现在 `fill: INK` 17 处、`fill: INK2` 12 处，`contrast-audit` 报 0。
- **音频时长来源**：`dur` 全部等于 ffprobe 实测（12/12 差值 ≤0.1 s）。

**验收标准（标准 B）**：本章实测比值 0.82–0.97（最低 `applications`），覆盖 0.822–0.974，JS 错误 0。

**2026-12-10 接线更新**：本轮把 `marks-audit` 报出的 **50 个未接线 mark** 全部挂上真实词界，
覆盖 `intro`/`problem`/`insert_demo`/`query_demo`/`false_positive`/`parameters`/`applications`/`pros_cons`/
`variants`/`summary` 十个 beat。手法约定：

- 叙事性 mark → `pulse()`（1.05–1.11）或轻量注脚；实质内容 mark → 真实信息动画
  （位数组逐格点亮、`_text` 就地换字、行级高亮）。
- 同一 mark 窗口内的多步动画在该窗口内错峰，不跨入下一 mark。
- 收尾 mark（= `dur`）一律走 `closing()`，不在 `dur` 上硬挂淡入。
- **不重新生成音频、不跑 `generate_timings.py`**（其 `pos_ratio * duration` 比例公式会覆盖真实词界）。

接线后七项门禁全过：marks-audit 本章消失、ship-check 10/10、verify_ch 0/0/0 无 JS 错误、
visual-audit --strict 全 0、dead-elements 0、contrast-audit 0、tween-args 0。

## Beat 结构

| # | beat | ID | 标题 | dur | marks | `tw()` 数 | 核心内容 |
|---|---|---|---|---|---|---|---|
| 1 | 1/12 | `intro` | 问题引入 | 42.9s | 10 | 6 | 黑名单 / 缓存穿透 / 爬虫去重 / 垃圾邮件 / 区块链 |
| 2 | 2/12 | `problem` | 问题定义 | 46.2s | 13 | 12 | 哈希表 100% 准但 1 亿 URL ≈ 8GB |
| 3 | 3/12 | `structure` | 数据结构 | 31.9s | 9 | 11 | m 位的位数组 + k 个哈希函数 |
| 4 | 4/12 | `insert_demo` | 插入过程动画 | 41.2s | 14 | 23 | "apple" → h1=2 / h2=7 / h3=15 三位置置 1 |
| 5 | ⭐ 5/12 | `query_demo` | **查询过程动画** | 60.4s | 20 | 31 | "banana" 一位为 0 ⇒ 一定不存在；"cherry" 全 1 ⇒ 可能存在 |
| 6 | 6/12 | `false_positive` | 误判率分析 | 43.3s | 10 | 9 | 误判为什么发生；公式与最优 k |
| 7 | 7/12 | `parameters` | 参数选择示例 | 39.7s | 11 | 4 | 三组实例（1亿/1% → 120MB/7 个哈希） |
| 8 | 8/12 | `applications` | 应用场景 | 44.6s | 13 | 5 | Redis / 爬虫 / 垃圾邮件 / 区块链 SPV / HBase |
| 9 | 9/12 | `pros_cons` | 优缺点分析 | 57.0s | 18 | 15 | 省空间、快、可并行；假阳性、不可删、不可枚举 |
| 10 | 10/12 | `variants` | 变体和改进 | 45.1s | 13 | 4 | Counting / Cuckoo / Scalable / Blocked |
| 11 | 11/12 | `implementation` | 代码实现 | 54.7s | 18 | 31 | 构造函数 / add / contains / 三个测试 |
| 12 | 12/12 | `summary` | 总结 | 44.9s | 12 | 7 | 位数组 + 哈希、省空间、无假阴性、参数可控 |

结构是「**场景 → 问题 → 结构 → 插入 → 查询 → 误判率 → 参数 → 应用 → 优缺点 → 变体 → 代码 → 总结**」。
两页演示（第 4、5）合计 101.5 s，把「置位」与「读位」分成两页讲 —— 因为**它们回答的是两个不同的问题**：
插入要讲「k 个位置都置 1」，查询要讲「只要有一位是 0 就否决」。

## 核心动画：`query_demo`（第 5 beat，UI 5/12）

### 图形结构

两个查询并排（左繁右简），位数组横贯在下，箭头从哈希值指向被查的位：

```
查询："banana"                      查询："cherry"
  h1("banana") = 2                    h1("cherry") = 3
  h2("banana") = 7                    h2("cherry") = 7
  h3("banana") = 15                   h3("cherry") = 12
  位置 2 为 0 ⇒ 一定不存在 ✓          所有位都是 1 ⇒ 可能存在 ⚠
        已插入：apple（位置 3, 7, 12）

  ┌───┬───┬───┬───┬───┬───┬───┬───┬───┬───┬───┬───┬───┬───┬───┬───┐
  │ 0 │ 0 │ 0 │ 1 │ 0 │ 0 │ 0 │ 1 │ 0 │ 0 │ 0 │ 0 │ 1 │ 0 │ 0 │ 0 │
  └───┴───┴───┴───┴───┴───┴───┴───┴───┴───┴───┴───┴───┴───┴───┴───┘
    0   1   2   3   4   5   6   7   8   9  10  11  12  13  14  15
```

- 位数组：16 个方格（0–15），`1` 用高亮色（橙/红框），`0` 用灰底白字；
  下标 0–15 在方格下方，14px。
- 两栏查询：左栏（banana）绿系，右栏（cherry）黄系；每栏三行 `hᵢ(串) = 位置`。
- 箭头：从每个 `hᵢ` 值指向位数组对应格，**这是本章最容易压字的一处**（见「已知问题」第 5 条）。
- 结论行：`位置 2 为 0 ⇒ 一定不存在 ✓` / `所有位都是 1 ⇒ 可能存在 ⚠`。
- 注解：`已插入：apple（位置 3, 7, 12）` 交代位数组里为什么是这三位为 1。

### 动画要素

| 旁白标记 | 时刻 | 应发生的视觉变化 |
|---|---|---|
| `m('query')` | 1.50s | 标题与位数组就位 |
| `m('state')` | 7.07s | 位数组当前状态（3/7/12 为 1） |
| `m('result')` | 10.06s | 查询结论区起始 |
| `m('banana')` | 13.28s | 左栏「查询："banana"」 |
| `m('hash')` | 15.84s | 三行 `hᵢ` 计算 |
| `m('positions')` | 21.20s | 三个位置数值 |
| `m('check')` | 22.91s | 箭头指向 2 / 7 / 15 |
| `m('pos2')` | 24.19s | 位置 2 高亮 |
| `m('not_exist')` | 28.26s | 「一定不存在 ✓」 |
| `m('certain')` / `m('accurate')` | 31.69 / 34.04s | 「100% 准确」的说明 |
| `m('cherry')` | 36.19s | 右栏「查询："cherry"」 |
| `m('all_one')` | 42.39s | 三位全 1 的三条箭头 |
| `m('should_exist')` → `m('never_inserted')` | 44.11 → 47.96s | 「但 cherry 从未插入」的反转 |
| `m('false_positive')` | 49.25s | 打出「假阳性」概念 |
| `m('coincidence')` | 53.31s | 巧合解释（三位恰好被 apple 占） |
| `m('maybe')` | 56.31s | 「只能说可能存在 ⚠」 |
| `m('control')` | 60.38s | 收尾（= `dur`，代码未引用，见已知问题） |

同步要求：右栏的「翻转」是本页的灵魂 —— **`all_one`（全 1）之后必须让观众先以为「存在」，
再由 `never_inserted` 推翻**。两个 mark 相隔 3.85 s，这段时间画面不能提前给出「假阳性」字样。

### 规格

- `tw()` 调用数：31；颜色 6 种：`PRIMARY`（左栏/香蕉）、`WARNING`（右栏/警示）、`SUCCESS`（✓ 结论）、
  `DANGER`（✗ 与假阳性）、`INK`/`INK2`（正文与旁注）、位数组高亮色。
- 数据写死：`apple → [3,7,12]`、`banana → [2,7,15]`、`cherry → [3,7,12]`（**cherry 与 apple 三位全同**，
  这正是「假阳性」的教学点）。
- 复现要点：先画 16 格位数组与下标 → 左栏三行 `hᵢ` + 三支箭头 + 结论 →
  右栏同样三行 + 三支箭头 + 「全 1」 + 反转结论。箭头起点是 `hᵢ` 行的右侧，终点是格中心，
  中间的避让要靠调 `x`（没有自动布线路由）。

## 各 beat 内容要点

| beat | 讲什么 | 画面重点 |
|---|---|---|
| `intro` | 五个真实场景：URL 黑名单、缓存穿透、爬虫去重、垃圾邮件、区块链轻节点 | 五行（emoji + 一行说明）依次淡入；**第 5 行挂在 `tradeoff` 上，本轮改用 `closing()` 提前 2 s** |
| `problem` | 哈希表 100% 准，但 1 亿 URL ≈ 8GB，内存成本高 | 左侧「传统方案」方框 + 四条优缺点（✓ 100% 准确 / ✗ 空间大 / ✗ 8GB / ✗ 成本高） |
| `structure` | 位数组 m 位 + k 个哈希函数，把元素映射到 k 个位 | 位数组 + h₁/h₂/h₃ 三行映射 + 参数说明（m、k、n 的关系） |
| `insert_demo` | "apple" 经三个哈希得 2/7/15，把三位从 0 置 1 | 位数组 + 三个哈希值 + 三格依次变色 + O(k) 复杂度 |
| `query_demo` | "banana" 一位为 0 → 一定不存在；"cherry" 全 1 → 可能存在（假阳性） | 见「核心动画」 |
| `false_positive` | 误判为什么会发生 + 公式 + 最优 k | 定义 → 原因 → 公式 → 最优 `k = (m/n)ln2` → 实用取值 |
| `parameters` | 三组实例：1 亿 URL/1% → 120MB/7；1000 万/0.1% → 18MB/10；100 万/5% → 800KB/4 | 三组卡片纵向排列（间距 150px，因为每组自身高约 110px），底部一句「误判率越低，空间越大」 |
| `applications` | Redis 缓存穿透、爬虫去重、垃圾邮件、区块链 SPV、HBase | 五行（emoji + 标题 + 说明） |
| `pros_cons` | 省空间 / 快 / 可并行 / 保护隐私 vs 假阳性 / 不可删 / 不可枚举 / 参数固定 | 优点与缺点两栏逐条对照（18 个 mark，本章最密的一页） |
| `variants` | Counting（支持删除，空间 ×3–4）/ Cuckoo / Scalable / Blocked | 四种变体，每种一行名 + 一行说明 + 一行代价 |
| `implementation` | 类结构：构造函数（m、k、种子）/ `add` / `contains` + 三个测试 | 代码逐段点亮，`test1/2/3` 对应「存在/不存在/假阳性」 |
| `summary` | 位数组 + 哈希、空间效率、无假阴性有假阳性、参数可控 | 五条结论 + 「核心思想：用小概率误判换取巨大空间节省」 |

## 验收检查清单

### 全局（2026-12-08 复跑，只读）

- [x] `node verify_ch.js ch38` → 比值不达标 0 / 覆盖不达标 0 / demo 无变色 0 / JS 错误无
- [x] `node algorithms/scripts/visual-audit.js --strict ch38` → OVERLAP 0 / OUTSIDE 0 / ORIGIN 0 / EMPTY 0
- [x] `node algorithms/scripts/dead-elements.js ch38` → 从未显示的元素 0（本轮修复前 5）
- [x] `node algorithms/scripts/contrast-audit.js ch38` → 对比度 < 2.0 的文字 0 条（修复前 106 处）
- [x] `node algorithms/scripts/tween-args.js ch38` → 无 `t0`/`dur` 写反
- [x] `timings.js` 为 `window.TIMINGS`，每 beat 含 `dur` / `marks` / `cues`；mp3 12 == beat 12
- [x] 收尾 mark 已提前 2 s（`closing()`，4 个 beat）

### 核心动画 beat（`query_demo`）

- [x] 16 格位数组与下标齐全，`apple` 三位（3/7/12）为 1
- [x] 左栏「位置 2 为 0」与右栏「全 1」对照成立（cherry 与 apple 三位全同 → 假阳性）
- [x] 反转顺序正确：先 `all_one` 后 `never_inserted`，不提前泄露结论
- [x] 覆盖 0.943、比值 0.94
- [ ] 箭头不压文字 —— **不成立**，见「已知问题」第 5 条

## 已知问题

### 缺陷（未修）

| # | 问题 | 事实与证据 | 状态 |
|---|---|---|---|
| 1 | 8 个 beat 的收尾 mark 无任何画面变化 | `false_positive.practical`、`parameters.efficient`、`applications.avoid_io`、`pros_cons.only_fp`、`variants.cache_friendly`、`summary.master` 这 6 个名字在 `index.html` 里**完全搜不到**；另有 `insert_demo.fast`、`query_demo.control` 两个名字只在**别的 beat** 里被引用（同名 mark 在别的 beat 里用了，形成 grep 假阳性）。这 8 页的最后一句只推进旁白 | 未修（覆盖仍达标，但等于空标记） |
| 2 | 12 个 beat 的最后一个 mark 都等于 `dur` | 其中 4 个已由 `closing()` 提前 2 s；剩下 8 个即问题 1 的空标记（无引用，所以没有「永不淡入」的后果） | 未修（不影响播放） |
| 3 | 画面只占左半幅 | 静态扫到的最大 x 坐标是 **630**（舞台 1600 宽），所有标题 `anchor:'middle'` 都居中在 x=400 而非 800 —— 大屏上整章偏左，右侧大片留白 | 未修（布局问题，非越界） |
| 4 | `false_positive` 覆盖 0.850、`applications` 比值 0.82 为全章最低 | 两页末尾分别有 6.3 s / 8 s 静止 | 未修（达标但偏空） |
| 5 | `query_demo` 的箭头穿过文字 | 85% 截图：`h2("banana")=7`、`h3("banana")=15` 两行被斜向箭头穿过；「位置 2 为 0 — 一定不存在」那行也被箭头压住。`visual-audit` 只查文字与文字，查不到「线压字」 | 未修 |

### 本轮已修（106 处对比度 + 4 个收尾 mark）

| 问题 | 处理 |
|---|---|
| **106 处文字对比度不足**：浅色板的墨 `#2c3e50` 画在深板上，WCAG 1.34 | 新增 `INK`（#ece8dc）/`INK2`（#9aaba3），只用于板上文字；`DARK` 保留原用途。现 `fill: INK` 17 处、`INK2` 12 处、`DARK` 仅 2 处，`contrast-audit` 0 |
| **4 个 beat 的收尾 mark == `dur`**（`intro`/`problem`/`structure`/`implementation`），淡入永不发生 | 加 `closing(m, dur, key) = Math.min(m(key), dur - 2)`，4 处改用它 |
| 5 个元素从未显示 | 上一轮修（见 `dead-elements` 复跑 0） |
| `implementation` 的动画比值曾只有 0.02 | 提交 `d10a138` 修到 1.01（现在 0.97） |
| `parameters` 里「下一组标题压住上一组尾行」 | 组间距 130 → **150**（每组自身高约 110px，代码注释留下了原因） |
| `parameters` 里 `m` 变量被解构成内存字符串，遮蔽了 mark 函数 `m()` | 改名（提交 `1966630`），这是本章最隐蔽的一个 bug |
| `index.html` 语法错误 `'}]}],'` | 提交 `d9a6545` 修好，否则整页不加载 |
| 时间标记与旁白错位 | 提交 `41d055c` |

### 有意为之的取舍

| 取舍 | 理由 |
|---|---|
| 误判率只给公式与最优 k，不做概率推导 | 推导需要 `(1-1/m)^{kn}` 的极限，画面收益低于读数成本；本章定位是「会用 + 知道代价」 |
| 位数组固定 16 位、只演示 3 个元素 | 16 位能在一屏内画下格与下标，且 3 个位置足以演示「假阳性」（cherry 恰好撞上 apple 的三位） |
| `parameters`/`applications`/`variants` 三页几乎纯文字（4–5 条补间） | 这三页是「清单型」内容，逐条淡入已经够；强行加动画会变成闪烁 |
| 变体四页压成一页（Counting/Cuckoo/Scalable/Blocked） | 每个变体的机制都能单独开一章，本章只给「名字 + 一句说明 + 一句代价」 |

---

*本文档按实际交付内容整理；门禁复跑结果见上文清单，历史修复见 `DELIVERY_SUMMARY.md`、`ROUND2_VERIFICATION_REPORT.md`、`VERIFICATION_REPORT.md`、`VISUAL_AUDIT.md` 与仓库提交 `931e126`、`d10a138`、`1966630`、`d9a6545`、`41d055c`。*
