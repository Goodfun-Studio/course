# Ch21: 字典树（Trie）— 设计方案

> 依据实际交付内容整理（14 beats / 624.4 s / 10.4 分钟），非事先设想。
> 数据来源：`window.BEATS` + `window.TIMINGS` 运行时读取（Playwright），旁白取自 `narration.zh.json`。

## 章节概览

| 项 | 值 |
|---|---|
| 章节 ID | ch21 |
| 主题 | 字典树（Trie）：前缀共享的多叉树 |
| beat 数 | **14** |
| 总时长 | **624.4 s ≈ 10.4 分钟**（`TIMINGS` 各 beat `dur` 求和） |
| `CHAPTER.minutes` | 11（≈ 与实测相符） |
| marks 总数 | **121**（非整数，来自词级时间戳） |
| 音频 | 14 个 mp3，`ffprobe` 合计 **610.4 s**；`dur` = 实测 + 1.0s 尾，`TIMINGS` 合计 **624.4 s** |
| 时间轴 | mark 驱动；marks 为非整数 → 音频 WordBoundary 词级时间戳 |
| 前置章节 | ch17 KMP（同为「前缀信息换时间」） |
| 后续章节 | ch22 霍夫曼编码（边/路径标号）、ch23 图遍历（DFS 收集） |

**教学主线**：字符串的「前缀」是天然可共享的结构——把单词拆成逐字符的边，
相同前缀就只有一条路径。插入 / 查找 / 前缀查询全都是一次 O(m) 下坡走。
全章围绕一句：**共享前缀，是空间与时间同时省下来的地方**。

## 时间轴约定

- `TIMINGS` 的 `dur` 与 `marks` 都是小数（`insert-demo.apple = 14.24`、`search-demo.appl_search = 24.86`），
  14 个 beat 的 `dur` = `ffprobe` 实测 + 1.0s 尾，mark 来自 edge-tts WordBoundary 词级时间戳（非等距估算）。
  `[[mark]]` 位于其标记句子的**末尾**，`m(k)` = 该句子**结束**的时刻。
- 接线约定：有实质内容的 mark 补真变化；纯话题句用轻提示（路线图条 / 标题强调线）+ 注释；
  同一 mark 多步窗口内错开、不跨下一个 mark；高亮/提示条时间取 `Math.max(m(mark), 实体显现时刻)` 钳位。
- 动画写成 `tw(el, to, m('mark'), dur)`，第 3 位是**开始时刻**。
- `insert-demo` / `search-demo` 用「一个 mark 推进一个字符」的节奏：
  `m('apple') + 1`、`m('apple') + 2` … 这种 `mark + k` 的偏移在 `application`（8 个节点）、
  `banana`（6 个节点）里用来错开节点出现，避免整条路径同时炸出来。
- `engine` 不支持 `text` 内容补间：换掉「插入: "xxx"」这类标签一律是
  `tw(old, {o:0}, …)` 出一条 + 新建一条淡入，不是原地改字。

**验收（标准 B）实测**：`verify_ch.js ch21` 比值 **0.83–0.99**、覆盖 **0.831–0.989**，14 个 beat 全「合格」；
比值不达标 0 / 覆盖不达标 0 / demo 无变色 0 / JS 错误无。

## Beat 结构

| UI页码 | beat# | ID | 标题 | dur | marks | 核心内容 |
|---|---|---|---|---|---|---|
| 1/14 | 0 | `intro` | 问题引入 | 31.17 s | 6 | 搜索补全、拼写纠错——前缀匹配的场景 |
| 2/14 | 1 | `structure` | 字典树结构 | 41.7 s | 9 | 每条边一个字符；存 apple 再存 app 复用前三个节点 |
| 3/14 | 2 | `operations` | 三个核心操作 | 46.84 s | 10 | insert / search / startsWith 的差别（是否查 isEnd） |
| 4/14 | 3 | `insert-demo` | ⭐ 插入操作演示 | 68.2 s | 13 | 5 个单词依次插入，看路径复用与分叉 |
| 5/14 | 4 | `search-demo` | ⭐ 搜索操作演示 | 52.31 s | 11 | 命中 / 路径存在但非单词 / 路径不存在 / 前缀命中 |
| 6/14 | 5 | `implementation` | 代码实现 | 59.8 s | 14 | TrieNode（children + isEnd）+ 三个方法 |
| 7/14 | 6 | `complexity` | 复杂度分析 | 43.82 s | 8 | 时间 O(m)，空间最好/最坏 O(n×m) vs 共享 |
| 8/14 | 7 | `optimization` | 空间优化 | 46.96 s | 9 | 压缩（Radix）、数组 vs 哈希存子节点 |
| 9/14 | 8 | `autocomplete` | 应用：自动补全 | 37.74 s | 7 | 定位前缀节点 + DFS 收集 + O(m+k) |
| 10/14 | 9 | `spellcheck` | 应用：拼写检查 | 43.55 s | 8 | 编辑距离 + 剪枝 DFS |
| 11/14 | 10 | `applications` | 更多应用场景 | 30.28 s | 5 | IP 路由（压缩 Trie）、词频、敏感词过滤、DNA |
| 12/14 | 11 | `comparison` | Trie vs 哈希表 | 40.65 s | 7 | O(1) 精确 vs O(m) 前缀/排序；冲突 vs 共享 |
| 13/14 | 12 | `variants` | 高级变体 | 35.73 s | 7 | 后缀树、三向 Trie、AC 自动机 |
| 14/14 | 13 | `finish` | 总结 | 45.69 s | 7 | 共享前缀 + 三个操作 + 取舍 |

结构是「**场景 → 结构 → 操作 → 插入演示 → 搜索演示 → 代码 → 复杂度 → 优化 → 两个应用 → 更多应用 → 对比 → 变体**」，
两个演示（68.2 s + 52.31 s）占全章 19.3%，是本章的重心：
结构在图上长出来，比任何文字定义都直观。

## 核心动画：`insert-demo`（第 4 个，UI 4/14）

### 图形结构

根在正上方，五个单词的插入路径按「先向下、再向右」的方向生长：

```
                        (●) 根                     (400,130)
              ┌──────────┴──────────┐
          a(300,200)              b(?,?)  ← m('new_branch') 才出现
              │                    └─ a ─ n ─ a ─ n ─ a ★
          p(250,270)                            （banana 分支）
              │
          p(200,340) ★  ← app / application / apply 的岔口
        ┌─────┴─────┐
   l(150,410)     l(250,410)
        │             │
   e(100,480) ★    i(300,480) ─ c ─ … ─ n ★   （application 支）
                        （apply 支另从 p 起：p → l → y ★）

  ★ = isEnd 节点（`END_NODE_COLOR` 填色）       每行 y 递增 70 px
  插入: "apple"  ← 左上角标签，随当前单词改写
```

- `drawNode(parent, x, y, label, isEnd)` → `{g, circle, text}`：`<circle r=25>`，
  `isEnd` 时填 `END_NODE_COLOR`，否则 `NODE_COLOR`；描边 `TEXT_COLOR`，字 `#fff` 20 px。
- `drawEdge(parent, x1, y1, x2, y2, label, color)` → `{g, line, text}`：线 + 边中点上方 10 px 的字符标签。
  **标签颜色单独处理**：默认边色 `EDGE_COLOR = #2c3e50` 在深板只有 1.34 对比度，
  所以 `fill: color === EDGE_COLOR ? TEXT_INK : color` —— 线不动、文字换浅墨（见「已知问题」）。
- 颜色分工：橙 `HIGHLIGHT` = apple 路径（新建）、绿 `SUCCESS` = 复用后的新分支、紫 `PATH_COLOR` = 搜索路径。

### 动画要素

| 环节 | mark | 时刻 | 画面动作 |
|---|---|---|---|
| 根节点 | —— | 0 | 根 `●` 直接淡入（`tw(root.g,{o:1},0)`） |
| 五个单词提示 | `m('words')` | 10.16 | 左上角「插入: "apple"」 |
| apple | `m('apple')` | 15.24 | a→p→p→l→e 五节点 + 五条边按 `+0/1/2/3/4` 秒依次长出（橙色） |
| 标记结尾 | `m('mark')` | 20.32 | e 节点填 `END_NODE_COLOR` |
| app（复用） | `m('reuse')` → `m('app')` | 25.4 → 30.48 | 标签换成 "app"；p2 节点变 ★（不新建任何节点） |
| application | `m('app_prefix')` → `m('application')` | 35.57 → 40.65 | p2 右侧长 l→i→c→…（绿边），`+k` 逐字符出现 |
| apply | `m('ap_prefix')` → `m('apply')` | 45.73 → 50.81 | 因为 l 已存在，只补 p→l→y |
| banana（新分支） | `m('new_branch')` → `m('banana')` | 55.89 → 60.97 | 根下开出全新的 b 分支，6 个节点 |
| 收束 | `m('compact')` | 66.05 | 「相同前缀共享路径，树的结构很紧凑」 |

**同步要点**：`m('reuse')`（25.4 s）时必须**一个新节点都不出现**，
只有 `标记结尾` 落在已有的 p2 上 —— 这是全章最需要「看见」的一句话：
「再插入 app，前面的 a、p、p 已经存在，直接复用」。同理 `m('ap_prefix')` 处 apply 只补 `p→l→y`。

### 规格

- `tw()` 调用数：**42 处**（beat 源码 125 行）；节点出现都是 `tw(node.g, {o:1}, m(...)+k)`
- 颜色：蓝 `NODE_COLOR` 普通节点 / 深色 `END_NODE_COLOR` 单词结尾 / 橙 `HIGHLIGHT` 新建路径 /
  绿 `SUCCESS` 复用后分支 / 紫 `PATH_COLOR` 搜索路径
- 几何：节点 `r=25`，层距 70 px（> 50 px 要求），同层水平间距 ≥ 50 px；
  边标签在中点上移 10 px，避开圆与圆之间的空隙
- 画布利用：树只占左侧 400×550 一块，右下留白 —— 见「已知问题」的版面一条

## 各 beat 内容要点

| beat | 讲什么 | 画面重点 |
|---|---|---|
| `intro` | 搜索补全、拼写纠错背后是 Trie；它擅长前缀匹配 | 四张场景卡 + 一句「前缀匹配」 |
| `structure` | 多叉树、每条边一个字符；节点 = children 映射 + isEnd；存 apple 再存 app 复用 | 一棵小树逐步长出，`m('reuse')` 只标记 p2 |
| `operations` | insert（没路就建，结尾标 isEnd）/ search（走完还要查 isEnd）/ startsWith（走通即可） | 三块卡片并列，`m('partial')` 强调 startsWith 不看 isEnd |
| `insert-demo` | 五个单词依次插入（见上「核心动画」） | 树的生长 + 当前单词标签 + ★ 结尾标记 |
| `search-demo` | 四种结果：命中 / 路径存在但不是单词（appl）/ 路径不存在（orange）/ 前缀命中 | 搜索路径逐节点高亮（紫），结论行给出 true/false 及理由 |
| `implementation` | TrieNode（children、isEnd）+ insert / search / startsWith 三段代码 | 代码逐段点亮，`m('no_child')` 指出提前返回 false 的那一行 |
| `complexity` | 时间 O(m)（每个字符常数检查）；空间最好共享、最坏 O(n×m) | 两行对照 + 「实际空间效率仍高」的结论 |
| `optimization` | 压缩 Trie（Radix）把单子节点路径压成一条边；数组 vs 哈希存子节点 | 把 apple 的五节点压成一条边的对比图 |
| `autocomplete` | 先定位前缀节点，再 DFS 收集 isEnd 单词；O(m+k) | 搜索框 + 建议列表（浅色卡片上用深字） |
| `spellcheck` | 编辑距离 ≤ 阈值 + DFS 剪枝找候选词 | 树上一个「剪枝半径」示意 + 候选列表 |
| `applications` | IP 路由（压缩 Trie）、词频统计、敏感词过滤、DNA 模式 | 四张卡片逐条点亮 |
| `comparison` | 哈希 O(1) 但无前缀能力；Trie O(m) 但有前缀与字典序 | 两列对照，`m('exact')` / `m('prefix_ops')` 给出选型规则 |
| `variants` | 后缀树（O(m) 查任意子串）、三向 Trie（每节点 ≤3 子）、AC 自动机（Trie + 失败指针） | 三张卡片 + 一句「多模式匹配」 |
| `finish` | 树形结构、共享前缀、逐字符匹配；三个操作解决前缀问题 | 要点逐行 + 收束句 |

## 已知问题

### 已修（本轮 QA 中真实修过）

| 状态 | 问题 | 处理 |
|---|---|---|
| ✅ | **对比度 101 条**（升级后脚本）/ 87 条（开工时脚本），最差 **1.00**：`#e74c3c` 字写在 `#e74c3c` 圆上（「标记结尾」@insert-demo） | 根因 A1：`TEXT_COLOR → TEXT_INK` **26 处**；根因 A2：`drawEdge()` 把同一个 color 同时当线色和标签色，默认 `#2c3e50` 在深板上 1.34 → 标签改为 `color === EDGE_COLOR ? TEXT_INK : color`（线不动） |
| ✅ | **`autocomplete` 的搜索框「🔍 app」是白底浅字，对比度 1.05** —— 工具照不到（只取「最好的背景」，板底 12.01 直接过关；且 `#fff` 三字母简写不被识别为候选背景） | 手工专项体检发现，给文字加 `fill: TEXT_COLOR` → `#2c3e50` on `#fff` ≈ **10.9** |
| ✅ | **`insert-demo` 的「标记结尾」压在两条边标签上**（同一行横向交叠 4 px、80 px²，低于旧 120 px² 阈值所以上一轮没报），画面上「标记结尾」与两个 `l` 糊成一片 | 从 `(200,370)` 居中改为 `(162,340)` 右对齐，停在 p2 圆周外 13 px；`--strict` 模式的 6 条命中归零 |
| ✅ | **工具自身误判**：ch21 上 12 条「字色 = 块色」是 `contrast-audit` 用 **bbox** 判圆形命中 —— 节点旁的边标签（如 `a`、`p`）正好落在圆 bbox 的**四角**，其实不在圆上（600% 放大截图可证） | 逐条核几何证明是误判；patch 改成真圆/真椭圆判定（`dx²+dy² > 1` 即不算命中）。**patch 已落到 `algorithms/scripts/contrast-audit.js`**（当前 HEAD 该分支已含此判定），打上后 ch21 = 0，其余 43 章数字逐章不变 |

修后门禁：`contrast-audit` 101 → 0（circle-aware 口径）/ `visual-audit --strict` 6 → **0** /
`dead-elements` 0 / `tween-args` 无写反 / `verify_ch` 14 beat 全合格。

### 未修（缺陷）

| 状态 | 问题 | 说明 |
|---|---|---|
| ⚠️ | 版面偏左：树只占 `x∈[80,400]`，标题居中在 `x:400`（舞台宽 1600） | 右半屏基本空白；改需重排 14 个 beat 的坐标 |

### 刻意取舍

| 取舍 | 理由 |
|---|---|
| `insert-demo` 插 5 个词（apple / app / application / apply / banana），不插更多 | 这 5 个词恰好覆盖了「全新路径 / 纯复用 / 复用 + 长尾 / 复用 + 短分歧 / 全新分支」五种情形，再加词只会让图更挤 |
| `application` 的 8 个节点用 `+k` 秒逐个出现，而不是同刻全出 | 旁白逐个念字符；同刻全出会让人觉得「一瞬间长了 8 个节点」，看不出是逐字符走的 |
| `search-demo` 只走 4 条路径，不做「搜索整个词表」 | 四种结果（命中/非词/不存在/前缀）已覆盖 search 与 startsWith 的全部分支；遍历词表是 autocomplete 的事 |
| `optimization` 只讲思路（压缩路径、数组 vs 哈希），不给 Radix Tree 代码 | 压缩 Trie 是独立数据结构，讲清「为什么能压」比给半成品实现更有价值 |
| `spellcheck` 只画剪枝示意，不逐字符演编辑距离矩阵 | 编辑距离矩阵是另一章的量（Levenshtein DP），本章只需说明「超过阈值就剪枝」 |

---

*本文件按实际交付内容整理；门禁出处：`ch21/CONTRAST_FIX.md`、`ch21/VISUAL_AUDIT.md`、`ch21/SUMMARY.md`。*
