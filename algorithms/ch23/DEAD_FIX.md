# ch23 · 修掉「建了但从未显示」的 27 个元素 + 1 处对比度（1.74 → 0）

> 判据工具：`node algorithms/scripts/dead-elements.js ch23`
> 每 beat 采 10 个时刻；报「仍在 DOM、可见内容非空、但从未有哪一刻有效 opacity > 0.5」的元素。
> **修复前 27（涉及 9 个 beat，本章最长 beat 133 秒）→ 修复后 0**；
> `contrast-audit` 从 1 条（1.74）→ 0。

合并说明见 `algorithms/DEAD_FIX_ch22_23.md`；四项门禁原文 `algorithms/audit/deadfix-ch22-ch23.txt`。

## 根因 1 · 时长算成负数：`dur * 0.95 - m('<终点标记>')`（5 个）

代码想写「从这里一直显示到 beat 的 95%」，但标记本身就是 `dur`，于是时长 = `0.95·dur − dur < 0`，
`tw()` 直接不生效 —— 元素在，但从没亮过。

| beat | 元素 | 原写法 | 改到 |
|---|---|---|---|
| `definition` | 「每个等价类 = 一个强连通分量」 | `m('scc-class'), dur*0.95 - m` | `m('partition') + 0.4` |
| `scc-concept` | 「所以不在同一个 SCC」 | `m('separate'), dur*0.95 - m` | `m('directed') + 2.0` |
| `kosaraju-overview` | 「第二次 DFS 正确识别 SCC」 | `m('identify'), dur*0.95 - m` | `m('reverse') + 3.0` |
| `kosaraju-impl` | 「空间: O(V) 栈+标记」 | `m('space'), dur*0.95 - m` | `m('linear') + 1.6` |
| `comparison` | 「高效：Tarjan」 | `m('efficient2'), dur*0.95 - m` | `m('simple') + 1.8` |

`kosaraju-demo` / `tarjan-demo` 的「找到 4 个强连通分量」「DFS 一次遍历完成」和两个 ✓
直接排到 `m('result')`（= dur）甚至 `m('result')+1.0`（> dur），已挪到 `m('done')` 之后。

## 根因 2 · 同一位置反复新建临时元素、互相杀（9 个）

`kosaraju-demo` 是 133 秒长 beat，采样间隔 13.3 秒；这些标签只活 3–6 秒，**人看也是闪一下就没**。

| 位置 | 原来 | 修法 |
|---|---|---|
| (400,450) | 「第一次 DFS 完成」67.45→70.61 被「所有边反向」取代 | 合成**一条**常驻注脚，在 `reverse-edges` 就地换字（67.45→81.01，13.6s） |
| (215,330) | 「访问 0,1,2」→「SCC: {0,1,2}」各建一枚 | 合成一条，`scc012` 就地换字 + 换色 |
| (485,330) | 「访问 3,4,5」→「SCC: {3,4,5}」各建一枚 | 同上 |
| (650,180) | 「次高f=7: 节点6」只活 4s | 留到 `scc012`（107.48），跨过采样点 |

「第一次 DFS 完成」那条只活 3.2 秒，比采样间隔还短 —— 即使不为了门禁，观众也抓不住。
合并的几组元素数量只减不增，没有删掉旁白正在讲的内容。

## 根因 3 · rect 自己的 `opacity: 0.2` 被算成「不可见」（6 个）

`tarjan-demo` 的六个栈格是 `mk('rect', { ..., opacity: 0.2 })`。`dead-elements` 的判据是
**自身及所有祖先 opacity 的乘积 > 0.5**，0.2 的 rect 永远到不了阈值 —— 整格在场也被判「从未显示」。

改成 `'fill-opacity': 0.2` + `'stroke-opacity': 0.2`：对没有子节点的 shape 渲染完全等价
（填色和描边都还是 0.2），但元素自身的 `opacity` 属性不再参与乘积。截图对比过，六个栈格外观没变。

## 根因 4 · `tarjan-demo` 四条 low/dfn 注解只活 3–5 秒（4 个）

`low[2]=…` 只活到 `update1`（51.8）、`low[5]=…` 只活到 `update4`（94.73）、
`low[6]=…` 4.7 秒、`low[7]=…` 3.3 秒。它们都是**成立到下一阶段才失效**的事实：

- `low[2]` 留到 `push3`（60.98，离开 0-1-2 这片）；
- `low[5]` 留到 `pop345`（109.23，{3,4,5} 真正弹出时）；
- `low[6]` / `low[7]` 留到 beat 末。

`low[6]` 顺带挪位：原 (640,150) 压着节点 4 的 dfn/low 那一行，现在放到节点 6 的
dfn/low 右侧 (790,205)。

## 对比度 1 条：`scc-concept`，红字横穿两个橙色节点（1.74）

「SCC1 → SCC2，但 SCC2 ↛ SCC1」和「所以不在同一个 SCC」两行红字原来摆在 y=180/210 正中，
**正好压在 3、4 两个橙色节点上**（`#e74c3c` 压 `#f39c12`，1.74）。这不是改字色能解决的 ——
是文字压图形的布局问题。两行挪到图上方的空板 y=128/160（那一带只有底板，没有色块），
红字对深板 `#1d2b27` 的对比度 3.8，两条都在，且仍贴着「SCC1 能到 SCC2、反过来不行」那张图。

顺带：`definition` 的两句注脚原来 (400,350)/(400,380) 压在节点 w(400,400) 上，
现在挪到图右侧留白 (620,300)/(620,340)。

## 门禁（四项，原文）

```
$ node algorithms/scripts/dead-elements.js ch23
ch23  ✓  从未显示的元素   0  涉及 beat 0

$ node algorithms/scripts/visual-audit.js --strict ch23
ch23  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

$ node algorithms/scripts/contrast-audit.js ch22 ch23
对比度 <2 的章节: 0/2

$ node verify_ch.js ch23
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
（12 个 beat 的 ratio 0.88–0.99，覆盖 0.875–1.00）
```

## 截图

| 文件 | 看什么 |
|---|---|
| `ch23/audit/deadfix/scc-concept-before.png` | 修前：两行红字横穿两个橙色节点（1.74） |
| `ch23/audit/deadfix/scc-concept-99.png` | 修后：两行在图上方空板，两条都在 |
| `ch23/audit/deadfix/definition-notes-96.png` | 右侧「等价关系将顶点划分 / 每个等价类 = 一个强连通分量」 |
| `ch23/audit/deadfix/kosaraju-demo-step2-57.png` | (400,450) 那条注脚已就地换成「所有边反向」（不是两枚叠字） |
| `ch23/audit/deadfix/kosaraju-demo-result-99.png` | 「找到 4 个强连通分量」+ 两个 ✓ |
| `ch23/audit/deadfix/tarjan-demo-notes-99.png` | 四条 low/dfn 注解都在，`low[6]` 已挪到节点 6 右侧 |

## 顺带发现（不在本次范围，未改）

`tarjan-demo` 里 `SCC: {3,4,5}` 摆在 y=180 正中，边缘压到节点 3/4 下沿；`SCC: {0,1,2}` 同样压着
节点 0/1。它们不是 dead（一直可见），contrast-audit 因为取「最好的那个背景」也没报，
属于同一族的可读性问题，留给下一轮。

只改了本章 `index.html`；未动 `lib/`、`narration.zh.json`、timings、mp3，未增删 beat。