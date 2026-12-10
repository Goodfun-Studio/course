# Ch23: 强连通分量（SCC）— 设计方案

> 依据实际交付内容整理（12 beats / 955.9 s / 15.9 分钟），非事先设想。
> 数据来源：`window.BEATS` + `window.TIMINGS` 运行时读取（Playwright），旁白取自 `narration.zh.json`。

## 章节概览

| 项 | 值 |
|---|---|
| 章节 ID | ch23 |
| 主题 | 强连通分量：Kosaraju（两次 DFS）+ Tarjan（一次 DFS + low 值） |
| beat 数 | **12** |
| 总时长 | **955.9 s ≈ 15.9 分钟**（`TIMINGS` 各 beat `dur` 求和；本批 13 章里最长） |
| `CHAPTER.minutes` | 12（**实际 15.9 分钟，比声明长 33%**，见「已知问题」） |
| marks 总数 | **165** |
| 音频 | 12 个 mp3，`ffprobe` 合计 **955.9 s**，与 `TIMINGS` **逐 beat 一致** |
| 时间轴 | mark 驱动；marks 为非整数 → 音频 WordBoundary 词级时间戳 |
| 前置章节 | ch19 并查集（同为「等价关系划分」）、ch21 Trie（树结构） |
| 后续章节 | ch24 最大流（同为图 `V+E` 线性算法） |

**教学主线**：有向图里「互相可达」是等价关系，于是顶点可以划分成等价类 —— 每个类就是一个 SCC。
求法两条：Kosaraju **两次 DFS + 反图**（好理解，要建反图）；Tarjan **一次 DFS + low 值 + 栈**（省一趟，逻辑更绕）。
全章围绕一句：**SCC 是「环的最大闭包」，缩点之后图一定变成 DAG**。

## 时间轴约定

- `TIMINGS` 的 `dur` 与 `marks` 都是小数（`tarjan-demo.root3 = 102.72`、`kosaraju-demo.reverse-edges = 74.07`），
  12 个 beat 的 `dur` 与 `ffprobe` 实测**逐 beat 相等**。
- 动画写成 `tw(el, to, m('mark'), dur)`。**第 3 位是开始时刻、第 4 位是时长** ——
  本章曾把两者写反（`tw(x, {o:1}, 0.3, m('mark'))` 把 `m(mark)` 当时长），
  全库统计 **89 处**（ch23 + ch27），表现为「动画在奇怪的时刻闪一下、然后不动」。
- mark 是**句界**，最后一个 mark 常等于 `dur`。本章踩过两种由此而来的坑：
  ① `tw(x, {o:1}, m('last'), dur*0.95 - m('last'))` —— 时长算成**负数**（`0.95·dur − dur < 0`），
  `tw()` 直接不生效，元素永远不亮；② 把元素挂在 `m('result')`（= dur）甚至 `m('result')+1.0`（> dur）上。
- 长 beat（`kosaraju-demo` 133.33 s、`tarjan-demo` 149.79 s）里，只在两个采样点之间活 3–5 秒的临时标签
  既骗过门禁、也骗不过人眼；本章把它们改成**一条常驻注脚就地换字**。

**验收（标准 B）实测**：`verify_ch.js ch23` 比值 **0.88–0.99**、覆盖 **0.875–0.990**，12 个 beat 全「合格」；
比值不达标 0 / 覆盖不达标 0 / demo 无变色 0 / JS 错误无。
其中最长的 `kosaraju-demo`（133.33 s）覆盖率 0.65 → **0.929**、`tarjan-demo`（149.79 s）0.990（Round 5 修）。

**2026-12-10 接线更新**：本轮把 `marks-audit` 报出的 **46 个未接线 mark** 全部挂上真实词界，
覆盖 `intro`/`definition`/`scc-concept`/`kosaraju-overview`/`kosaraju-demo`/`kosaraju-impl`/
`tarjan-overview`/`tarjan-demo`/`tarjan-impl`/`comparison`/`applications`/`condensation` 十二个 beat。
手法约定：

- 两个演示 beat（`kosaraju-demo` 26、`tarjan-demo` 29）按「DFS 顺序 → 反向图 → 反向完成序」组织，
  结果类 mark 提前 2 s 揭示、在 `m(key)` 处 `pulse()`，避免挂在 `dur` 上。
- `tarjan-impl`（9 mark）逐行代码脉动：`lineEls[2]`=arrays、`lineEls[6]`=init、
  `lineEls[13]`=case1、`lineEls[15]`=case2、`lineEls[23]`=pop。
- 反证法三步注（`condensation`）：假设有环 → 所有顶点互相可达 → 应合并，矛盾！
- **不重新生成音频、不跑 `generate_timings.py`**。

接线后七项门禁全过：marks-audit 本章消失、ship-check 10/10、verify_ch 0/0/0 无 JS 错误、
visual-audit --strict 全 0、dead-elements 0、contrast-audit 0、tween-args 0。

## Beat 结构

| UI页码 | beat# | ID | 标题 | dur | marks | 核心内容 |
|---|---|---|---|---|---|---|
| 1/12 | 0 | `intro` | 问题引入 | 46.37 s | 8 | 网页互链、互相关注、循环依赖——都是 SCC |
| 2/12 | 1 | `definition` | 强连通定义 | 58.02 s | 9 | 互相可达 = 强连通；自反/对称/传递 ⇒ 等价类 |
| 3/12 | 2 | `scc-concept` | SCC 概念 | 55.9 s | 10 | 「极大」的含义 + 8 顶点图例：4 个 SCC |
| 4/12 | 3 | `kosaraju-overview` | Kosaraju 概述 | 57.44 s | 8 | 原图 DFS 记完成时间 → 反图按降序 DFS |
| 5/12 | 4 | `kosaraju-demo` | ⭐ Kosaraju 演示 | 133.33 s | 26 | 8 顶点全流程：完成时间 1–8、反图、4 个 SCC |
| 6/12 | 5 | `kosaraju-impl` | Kosaraju 实现 | 73.35 s | 13 | 栈存完成序 + 建反图 + 二次 DFS；O(V+E) |
| 7/12 | 6 | `tarjan-overview` | Tarjan 概述 | 58.72 s | 7 | dfn / low / 栈；`low == dfn` 即 SCC 根 |
| 8/12 | 7 | `tarjan-demo` | ⭐ Tarjan 演示 | 149.79 s | 29 | 同一张图，一次 DFS、六格栈、两次弹栈 |
| 9/12 | 8 | `tarjan-impl` | Tarjan 实现 | 90.64 s | 14 | 三个数组 + 栈；邻居在栈中 vs 不在栈中 |
| 10/12 | 9 | `comparison` | 算法对比 | 63.19 s | 13 | 两趟 vs 一趟、反图 vs 无、简单 vs 高效 |
| 11/12 | 10 | `applications` | 应用场景 | 70.24 s | 13 | 循环依赖、反馈环路、社区发现、PageRank 陷阱、GC |
| 12/12 | 11 | `condensation` | 缩点与 DAG | 98.9 s | 15 | 缩点后必为 DAG（反证）+ 拓扑排序等性质 |

结构是「**概念 → 等价关系 → 图例 → Kosaraju（讲/演/码）→ Tarjan（讲/演/码）→ 对比 → 应用 → 缩点**」。
两个演示加起来 **283 s（占 29.6%）**，都跑同一张 8 顶点图，观众可以逐节点对照两种算法。

## 核心动画：`tarjan-demo`（第 8 个，UI 8/12）

选它而非 `kosaraju-demo`：Tarjan 的「栈 + low 值」是全章唯一无法用一句话说清的东西，
而 `low == dfn` 那一刻必须**看得见**。

### 图形结构

8 顶点图 + 左侧 6 格栈 + 每个节点右上方两行 `dfn=` / `low=`：

```
     0(dfn0,low0)   1(dfn1,low0)          3(dfn3,low3)   4(dfn4,low3)
     (150,150)      (270,150)             (400,150)      (520,150)
        ↖  1←0        │  ↑2←1               ↖            ↖
         2(210,250)   │                    5(460,250)     6(640,200)
           └──→0      └──→3                  └──→3 5→3      │
                                                             7(640,320)

  栈  ┌────┐  50,400 起，每格 45 px
      │ 5  │   ← push 顺序：0 → 1 → 2 → 3 → 4 → 5
      │ 4  │   ← pop345 一次弹掉 {3,4,5}
      │ 3  │   ← pop012 再弹 {0,1,2}
      └────┘
```

- `drawNode(parent, x, y, label, color)` → 圆 + 节点号；`drawEdge(parent, x1,y1,x2,y2, color)` → 带箭头 `<line>`。
- 状态色：`NODE_DEFAULT` 未访问 / `NODE_VISITED` 已访问（在栈中）/ `NODE_CURRENT` 当前 low 被更新 /
  `NODE_SCC1`、`NODE_SCC2`、`NODE_SCC3` 已弹栈的三个 SCC 配色。
- `drawStackBox(parent, x, y, label, color)` → 一个 45 px 高的栈格（内容用 `tw(text, {text:'0'}, t, 0)` 填字）。
- `drawInfoBox(parent, x, y, label, value)` → 右下的统计信息框。

### 动画要素

| 环节 | mark | 时刻 | 画面动作 |
|---|---|---|---|
| 图的骨架 | `m('demo')` / `m('eight')` | 5.33 / 8.88 | 8 个节点先淡入，9 条边再淡入（分两步，避免一次糊满） |
| 栈标题 + 节点 0 | `m('start0')` | 16.58 | 左侧「栈」出现；节点 0 变已访问色，出 `dfn=0`、`low=0` |
| 入栈 | `m('push0')` | 18.06 | 第 1 格淡入、填「0」 |
| 0→1→2 | `visit1` 24.27 → `push1` 25.75 → `visit2` 31.97 → `push2` 33.45 | 24.3–33.5 | 逐个节点转已访问色、出 dfn/low、入栈（栈到 3 格） |
| 回边 2→0 | `m('back2')` | 40.56 | `low[2]` 变 `NODE_CURRENT`（变成 0） |
| 非根 2 | `m('not-root2')` | 47.96 | 注脚「low[2]=0 ≠ dfn[2]=2」，一直留到 `push3`（60.98，13 s） |
| 回填 low[1] | `m('update1')` | 51.8 | `low[1]` 变 `NODE_CURRENT` |
| 3→4→5 | `visit3` 59.5 → `push3` 60.98 → `visit4` 67.2 → `push4` 68.68 → `visit5` 74.89 → `push5` 76.38 | 59.5–76.4 | 同节奏入栈，栈满 6 格 |
| 回边 5→3 | `m('back5')` | 83.48 | `low[5]` 变 `NODE_CURRENT`（变成 3）；注脚「low[5]=3 ≠ dfn[5]=5」留到 `pop345` |
| 回填 low[4] | `m('update4')` | 94.73 | `low[4]` 变色 |
| **根 3** | `m('root3')` | 102.72 | 「low[3]=3 = dfn[3]=3 → 根！」+ 节点 3/4/5 一起变 `NODE_SCC2` |
| 弹栈 {3,4,5} | `m('pop345')` | 109.23 | 三格栈依次 `o:0`，右上出现「SCC: {3,4,5}」 |
| 回填 low[1] | `m('update1-2')` | 113.08 | `low[1]` 再变 `NODE_SCC3` |
| **根 0** | `m('root0')` | 121.08 | 同 3 的套路（`low[0]=0 = dfn[0]=0 → 根！`） |
| 弹栈 {0,1,2} | `m('pop012')` | 127.59 | 三格栈清空 |
| 独立点 | `m('scc6')` / `m('scc7')` | 138.54 / 143.28 | 6、7 各自成 SCC（无回边） |
| 结论 | `m('done')` / `m('result')` | 146.53 / 149.79（= dur） | 「Tarjan 完成！找到 4 个强连通分量」；原挂 `m('result')` = dur ⇒ 永不显示，已前移到 `done` 之后 |

> 时序核对：`root3`(102.72) 早于 `pop345`(109.23)，与旁白「是 SCC 的根！」→「弹出栈，直到 3」一致；
> 屏幕上的动作顺序（变 SCC 色 → 清栈 → 出现 SCC 标签）与旁白句子顺序同向，无需重排。

### 规格

- `tw()` 调用数：**76 处**（beat 源码 194 行），本批 13 章里最多的单个 beat
- 颜色：6 种状态（未访问 / 在栈 / 当前更新 / 三个 SCC 色）+ 边色 + 栈底色
- 几何：节点 `r=22`，层距 100 px，左右两簇 x 相距 130 px；栈格 `y = 400 + i*45`，
  与图区（y ≤ 320）留 80 px 净空；dfn/low 文字在节点右上 `(+40,-35)` / `(+40,-15)`
- 文字：`dfn=/low=` 16 px，注脚 14–18 px，标题 36 px

## 各 beat 内容要点

| beat | 讲什么 | 画面重点 |
|---|---|---|
| `intro` | 网页互链、社交互关、模块循环依赖 | 三张场景卡 + 「两种线性算法」的预告 |
| `definition` | 强连通 = 互相可达；满足自反/对称/传递 ⇒ 等价关系 ⇒ 可划分 | 三性质逐条出现，`m('partition')` 引出「等价类」 |
| `scc-concept` | 「极大」= 不能再加顶点；8 顶点图 ⇒ 4 个 SCC；SCC1 能到 SCC2 但不反过来 | 8 节点图 + 四色分区；`m('separate')` 强调「不同 SCC」 |
| `kosaraju-overview` | 两次 DFS：原图求完成时间 → 反图按降序 DFS | 两个步骤卡 + 「为什么反图就对了」的洞察 |
| `kosaraju-demo` | 8 顶点全流程：完成时间 1–8 → 反边 → 降序 DFS 出 {7}{6}{0,1,2}{3,4,5} | 图 + 完成时间标注 + 反图 + 常驻注脚（就地换字） |
| `kosaraju-impl` | 栈存完成序、遍历边建反图、按栈序二次 DFS；O(V+E) | 三段代码 + 复杂度行 |
| `tarjan-overview` | dfn / low / 栈三件套；`low == dfn` ⇒ 根 ⇒ 弹栈到它 | 三件套卡片 + 「一次 DFS 抵两次」的对比句 |
| `tarjan-demo` | 一次 DFS 走完，两次弹栈得到四个 SCC（见上「核心动画」） | 图 + 6 格栈 + dfn/low |
| `tarjan-impl` | 三数组（dfn/low/onStack）+ 栈；邻居「未访问递归 / 在栈内取 dfn / 不在栈内忽略」 | 代码 + 三数组示意，`m('reason')` 解释为什么查 onStack |
| `comparison` | 两趟 vs 一趟、要反图 vs 不要、直观 vs 高效、复杂度相同 | 四维对照表逐行点亮 |
| `applications` | 循环依赖、电路反馈环、社区发现、PageRank 陷阱、GC 循环引用 | 五张卡片 + 每种场景「为什么是环」一句话 |
| `condensation` | 每个 SCC 缩成一个点 ⇒ 必为 DAG（反证：若有环则该合并） | 原图 → 缩点图的对照，`m('contradiction')` 打出反证 |

## 已知问题

### 已修（本轮 QA 中真实修过）

| 状态 | 问题 | 处理 |
|---|---|---|
| ✅ | **`tw()` 的 `t0` 与 `dur` 写反**：`tw(x, {o:1}, 0.3, m('mark'))` 把标记时刻当成了时长。全库 **89 处**（ch23 + ch27），表现为「元素在固定 0.3 s 时刻闪一下」或「等一个不可能的时长才动」 | 统一改成 `tw(x, to, m(mark), dur)` 顺序；修完 `tween-args.js` 无写反 |
| ✅ | **27 个「建了但从未显示」的元素**（9 个 beat 中招），四类根因：① `dur*0.95 − m(last_mark)` 算成**负时长**（5 个，`tw()` 静默不生效）；② 同一位置反复新建临时标签、互相顶掉（9 个，`kosaraju-demo` 里只活 3.2 s 的「第一次 DFS 完成」比采样间隔还短）；③ `rect` 自身 `opacity: 0.2` 让「有效 opacity 乘积」永远 < 0.5（6 个栈格）；④ `tarjan-demo` 四条 low 注解只活 3–5 s（4 个） | ① 改挂 `pair` 标记之后（如 `m('partition')+0.4`）；② 合成**一条常驻注脚就地换字**；③ 改 `fill-opacity` / `stroke-opacity`（渲染等价、不参与 opacity 乘积）；④ 每个 low 注解留到「该事实失效」的那一刻（`low[2]`→`push3`、`low[5]`→`pop345`、`low[6]`/`low[7]`→片末）。**没有删任何一条旁白正在讲的内容** |
| ✅ | **对比度 105 条**，最差 1.34（`#2c3e50` on `#1d2b27`）；另有 1 条 1.74（`scc-concept` 红字横穿两个橙色节点） | 新增 `TEXT_LIGHT #ece8dc`（29 处正文/标题/表头）、`TEXT_MUTED #9aaba3`（代码注释）、`drawStackBox` 内标签 2 处；`TEXT_COLOR` 保留给描边与浅色卡片 |
| ✅ | **`kosaraju-demo` 覆盖率 0.65**（要求 ≥ 0.7）：动画在 ~87 s 就停了，而 beat 长 133.33 s | 移除负时长的 `summaryLabel`；把稳态信息延伸，覆盖率 0.65 → **0.85** |
| ✅ | `tarjan-demo` 的 `low[6]` 注解压在节点 4 的 dfn/low 行上 | 移到节点 6 的 dfn/low 右侧 `(790,205)` |

修后门禁：`dead-elements` 27 → **0** / `contrast-audit` 105+1 → **0** /
`visual-audit --strict` OVERLAP 0 / `tween-args` 无写反 / `verify_ch` 12 beat 全合格。

### 未修（缺陷）

| 状态 | 问题 | 说明 |
|---|---|---|
| ⚠️ | `CHAPTER.minutes = 12`，实际 955.9 s = **15.9 分钟**（比声明长 33%，本批 13 章里偏差最大） | 目录页/进度条按它估时；改动影响站点文案，需单独确认 |
| ⚠️ | 版面偏左：8 个节点集中在 `x∈[150,640]`，标题居中在 `x:400`（舞台宽 1600） | 右半屏基本空白；改需重排 12 个 beat |

### 刻意取舍

| 取舍 | 理由 |
|---|---|
| 两个算法用**同一张 8 顶点图**（0→1→2→0、3→4→5→3、3→6、6→7） | 观众可以逐节点对照「Kosaraju 的第二次 DFS 从哪开始」与「Tarjan 的栈何时弹出」；换图则失去可比性 |
| `kosaraju-demo` 133 s、`tarjan-demo` 150 s，是本批最长的两个 beat | SCC 求解的每一步都依赖上一步的状态（完成时间 / low 值），删减任何一步都会让后文失去依据；宁可长，不能跳 |
| `tarjan-demo` 只演「有回边」的那一簇，6、7 两个独立点一带而过 | 独立点不构成 SCC 判断的难点，真正要讲的是 `low == dfn` 的判根与弹栈 |
| `condensation` 用反证讲「一定是 DAG」，不画缩点后的拓扑排序全过程 | 拓扑排序是别的章的内容；这里只需把「有环就会合并」这个反证说透 |
| `applications` 五个场景各一句话，不展开 GC/PageRank 的实现 | 本章能给的增量是「SCC 是这些问题的公共骨架」，具体机制属各自领域 |

---

*本文件按实际交付内容整理；门禁出处：`ch23/DEAD_FIX.md`、`ch23/CONTRAST_FIX.md`、`ch23/ROUND5_FINAL.md`、`ch23/FINAL_VERIFICATION.md`。*
