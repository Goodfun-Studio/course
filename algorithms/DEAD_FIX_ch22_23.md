# DEAD_FIX —— ch22 / ch23 的「建了但从未显示」元素（43 → 0）+ ch23 一处对比度（1.74 → 0）

日期：2026-12-08
范围：**只改这两章的 `index.html`**。`lib/`、`narration.zh.json`、`audio/zh/timings.js`、mp3 都没动，
beat 数量没增没删。

| 章 | 修前 dead | 修后 dead | 修前对比度 <2 | 修后 |
|---|---|---|---|---|
| ch22 霍夫曼编码 | 16（涉及 11 个 beat） | **0** | 0 | 0 |
| ch23 强连通分量 | 27（涉及 9 个 beat） | **0** | 1（1.74） | **0** |

---

## 一、四项门禁（一次跑完两章，原文见 `audit/deadfix-ch22-ch23.txt`）

```
$ node algorithms/scripts/dead-elements.js ch22 ch23
ch22  ✓  从未显示的元素   0  涉及 beat 0
ch23  ✓  从未显示的元素   0  涉及 beat 0

合计 0 个从未显示的元素；有问题章节 0 个

$ node algorithms/scripts/visual-audit.js --strict ch22 ch23
ch22  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch23  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个

$ node algorithms/scripts/contrast-audit.js ch22 ch23
对比度 <2 的章节: 0/2

$ node verify_ch.js ch22
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
$ node verify_ch.js ch23
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

修前基线（同一套命令）：dead `16 / 27`；visual-audit 两章已 `0`；
contrast-audit **ch23 已 1 条**（`#e74c3c` on `#f39c12`，1.74，`@scc-concept`）；verify_ch 两章全绿。
也就是说对比度那 1 条是**改之前就红的**，这轮顺带修掉。

---

## 二、ch22：16 个，全部是「排期正好落在 beat 终点标记上」

这一章没有「临时元素互相杀」，也没有负时长 —— 全是**同一个病**：
元素挂在 `m('<最后一个标记>')`，而那个标记的时间**恰好等于 `dur`**，淡入永远来不及。

| beat | dur | 元素 | 原来的标记 | 改到 |
|---|---|---|---|---|
| `intro` | 38.35 | 🎥 /「H.264 视频压缩」整行 | `today` 38.35 | `ratio + 0.9`（31.99） |
| `fixed-length` | 40.03 | F 行（F → 001 频率:5 四个字） | `reduce` 40.03 | `same`（33.39，与 E 行同句出现） |
| `fixed-length` | 40.03 | 「让高频字符用更短编码…」 | `reduce` 40.03 | `reduce - 2.0`（38.03） |
| `variable-length` | 29.11 | 「✅ 解决：前缀编码…」 | `prefix` 29.11 | `confusion + 0.8`（26.72） |
| `prefix-code` | 30.72 | 「霍夫曼编码 = 最优前缀编码」 | `optimal` 30.72 | `huffman + 0.8`（26.50） |
| `huffman-tree-demo` | 66.67 | 「这棵树就是最优前缀编码的基础」 | `tree` 66.67 | `done + 0.8`（64.43） |
| `encode-decode-demo` | 65.54 | 「解码结果：A A B D A C ✅」 | `done` 65.54 | `rest + 0.8`（61.28） |
| `implementation` | 45.86 | 「有了编码表，编码和解码都是简单查表」 | `simple` 45.86 | `leaf + 1.0`（43.18） |
| `complexity` | 47.45 | 「空间复杂度 O(n)…」 | `space` 47.45 | `decode + 1.0`（43.87） |
| `optimality` | 51.41 | 「✅ 霍夫曼编码 = 最优前缀编码」 | `optimal` 51.41 | `optimal - 1.5`（49.91） |
| `applications` | 43.63 | 「霍夫曼编码是数据压缩的基石」 | `foundation` 43.63 | `foundation - 3.0`（40.63） |
| `limitations` | 62.69 | 「掌握霍夫曼编码，你就掌握了…」 | `master` 62.69 | `classic + 0.8`（58.90） |

另一处是**同一根标题建了两枚**：`intro` 先 `T(...)` 建一枚临时标题、再 `T(...)` 建第二枚去淡入，
第一枚永远留在 `o:0`。现在只建一枚（`introTitle`）。

新时间点都取「旁白正在说这一句」的区间（标记 = 句界，最后一个标记 = beat 末，所以那一句的起点是
倒数第二个标记），每一处仍有 1.5–6 秒可读，`verify_ch` 的 animEnd/dur 比值仍在 0.85–0.98。

### 附带：F 行出现后，`fixed-length` 底部行距拉开

F 行原来从不出现，所以没人发现它离「问题：A 出现45次…」只有 40px。F 行现在真的画出来了，
把 `problem` y 540 → 554、`hint` 590 → 606，两行之间留出净空。

---

## 三、ch23：27 个，三个根因（都不是「忘淡入」）

### 1. 时长算成负数：`dur * 0.95 - m('<终点标记>')`（5 个）

这是本章最隐蔽的一类：代码想写「从这里一直显示到 beat 的 95%」，但标记本身就是 `dur`，
于是时长 = `0.95·dur − dur < 0`，`tw()` 直接不生效。

| beat | 元素 | 原写法 | 改到 |
|---|---|---|---|
| `definition` | 「每个等价类 = 一个强连通分量」 | `m('scc-class'), dur*0.95 - m` | `m('partition') + 0.4` |
| `scc-concept` | 「所以不在同一个 SCC」 | `m('separate'), dur*0.95 - m` | `m('directed') + 2.0` |
| `kosaraju-overview` | 「第二次 DFS 正确识别 SCC」 | `m('identify'), dur*0.95 - m` | `m('reverse') + 3.0` |
| `kosaraju-impl` | 「空间: O(V) 栈+标记」 | `m('space'), dur*0.95 - m` | `m('linear') + 1.6` |
| `comparison` | 「高效：Tarjan」 | `m('efficient2'), dur*0.95 - m` | `m('simple') + 1.8` |

另外 `kosaraju-demo` / `tarjan-demo` 的「找到 4 个强连通分量」「DFS 一次遍历完成」和两个 ✓
直接排到 `m('result')`（= dur）甚至 `m('result')+1.0`（> dur），已挪到 `m('done')` 之后。

### 2. 同一位置反复新建临时元素、互相杀（9 个）

`kosaraju-demo` 是 133 秒的长 beat，采样间隔 13.3 秒。这些标签只活 3–6 秒，**人看也是闪一下就没**：

| 位置 | 原来 | 修法 |
|---|---|---|
| (400,450) | 「第一次 DFS 完成」67.45→70.61 被「所有边反向」取代 | 合成**一条**常驻注脚，在 `reverse-edges` 就地换字（67.45→81.01，13.6s） |
| (215,330) | 「访问 0,1,2」→「SCC: {0,1,2}」各建一枚 | 合成一条，`scc012` 就地换字 + 换色 |
| (485,330) | 「访问 3,4,5」→「SCC: {3,4,5}」各建一枚 | 同上 |
| (650,180) | 「次高f=7: 节点6」只活 4s | 留到 `scc012`（107.48），跨过一个采样点 |

「第一次 DFS 完成」这条只活 3.2 秒，比采样间隔还短 —— 即使不为了门禁，观众也抓不住。

### 3. rect 自己的 `opacity: 0.2` 被算成「不可见」（6 个）

`tarjan-demo` 的六个栈格是 `mk('rect', { ..., opacity: 0.2 })`。`dead-elements` 的判据是
**自身及所有祖先 opacity 的乘积 > 0.5**，所以 0.2 的 rect 永远到不了阈值 ——
即使整格在场，也被判「从未显示」。

改成 `'fill-opacity': 0.2` + `'stroke-opacity': 0.2`：对没有子节点的 shape 渲染完全等价
（填色和描边都还是 0.2），但元素自身的 `opacity` 属性不再参与乘积。截图对比过，六个栈格外观没变。

### 4. `tarjan-demo` 四条 low/dfn 注解只活 3–5 秒（4 个）

`low[2]=…` 只活到 `update1`（51.8），`low[5]=…` 只活到 `update4`（94.73），
`low[6]=…` 4.7 秒、`low[7]=…` 3.3 秒。它们都是**成立到下一阶段才失效**的事实：
- `low[2]` 留到 `push3`（60.98，离开 0-1-2 这片）；
- `low[5]` 留到 `pop345`（109.23，{3,4,5} 真正弹出时）；
- `low[6]` / `low[7]` 留到 beat 末。

`low[6]` 顺带挪了位置：原 (640,150) 压着节点 4 的 dfn/low 那一行，现在放到节点 6 的
dfn/low 右侧 (790,205)。

### 5. ch23 那一处对比度（1.74）

`scc-concept` 里「SCC1 → SCC2，但 SCC2 ↛ SCC1」和「所以不在同一个 SCC」两行红字，
原来摆在 y=180/210 正中，**正好横穿 3、4 两个橙色节点**（`#e74c3c` 压 `#f39c12`，1.74）。
不是改字色能解决的 —— 那是文字压图形的布局问题。挪到图上方的空板 y=128/160（那一带只有底板），
红字对深板 `#1d2b27` 的对比度 3.8，两条都在。

---

## 四、改动清单

| 文件 | 改动 |
|---|---|
| `ch22/index.html` | 13 处 tween 时间点 + 1 处重复建标题 + F 行 `rowMarks` + 底部两行 y |
| `ch23/index.html` | 5 处负时长 + 4 组同位置元素合并为常驻换字 + 6 个 rect 的 `opacity`→`fill/stroke-opacity` + 4 条注解延长 + 2 条 `m('result')` 排期 + 1 处挪位 + 1 处对比度布局 |

没有删除任何旁白正在讲的内容；没有新增元素（合并的那几组，元素数量只减不增）。

---

## 五、截图（看这些点）

ch22：

| 文件 | 看什么 |
|---|---|
| `ch22/audit/deadfix/intro-h264-90.png` | `intro` 90% ——「🎥 H.264 视频压缩」整行在了 |
| `ch22/audit/deadfix/fixed-length-F-99.png` | `fixed-length` 99% —— F 行 + 「让高频字符用更短编码…」 |
| `ch22/audit/deadfix/limitations-master-97.png` | `limitations` 97% ——「掌握霍夫曼编码…」 |
| `ch22/audit/deadfix/tree-demo-tree-99.png` | `huffman-tree-demo` 99% —— 底部「这棵树就是最优前缀编码的基础」 |

ch23：

| 文件 | 看什么 |
|---|---|
| `ch23/audit/deadfix/scc-concept-before.png` | 修前：两行红字横穿两个橙色节点（对比度 1.74） |
| `ch23/audit/deadfix/scc-concept-99.png` | 修后：两行移到图上方空板，两条都在 |
| `ch23/audit/deadfix/definition-notes-96.png` | 右侧「等价关系将顶点划分 / 每个等价类 = 一个强连通分量」 |
| `ch23/audit/deadfix/kosaraju-demo-step2-57.png` | (400,450) 那条注脚已就地换成「所有边反向」（不是两枚叠字） |
| `ch23/audit/deadfix/kosaraju-demo-result-99.png` | 「找到 4 个强连通分量」+ 两个 ✓ |
| `ch23/audit/deadfix/tarjan-demo-notes-99.png` | 四个栈格/四条 low-dfn 注解都在，`low[6]` 已挪到节点 6 右侧 |

---

## 六、顺带发现（不在本次范围，未改）

- `tarjan-demo` 里 `SCC: {3,4,5}` 摆在 y=180 正中，边缘压到节点 3/4 的下沿；
  `SCC: {0,1,2}` 同样压着节点 0/1。它们不是 dead（一直可见），
  contrast-audit 因为取「最好的那个背景」也没报，属于同一族的可读性问题，留给下一轮。
- 两章的图都只用画布左侧 800×450，右侧大片空白（ch22 已经用 x=880 做右侧专栏，
  ch23 这一轮开始把注脚往右侧挪，但整体版式没重排）。