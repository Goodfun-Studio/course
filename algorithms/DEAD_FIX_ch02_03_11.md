# DEAD_FIX —— ch02 / ch03 / ch11 的「建了但从未显示」元素（67 → 0）

日期：2026-12-08
范围：**只改这三章的 `index.html`**。`lib/`、`narration.zh.json`、`audio/zh/timings.js`、mp3 都没动，beat 数量没增没删。

| 章 | 修前 | 修后 |
|---|---|---|
| ch02 N-Queens 问题 | 32（涉及 11 个 beat） | **0** |
| ch03 编辑距离 | 15（base 7 / fill 8） | **0** |
| ch11 二分查找 | 20（problem 18 / demo 2） | **0** |

---

## 一、四项门禁（原文）

```
$ node algorithms/scripts/dead-elements.js ch02 ch03 ch11
ch02  ✓  从未显示的元素   0  涉及 beat 0
ch03  ✓  从未显示的元素   0  涉及 beat 0
ch11  ✓  从未显示的元素   0  涉及 beat 0

合计 0 个从未显示的元素；有问题章节 0 个

$ node algorithms/scripts/visual-audit.js --strict ch02 ch03 ch11
ch02  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch03  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch11  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个

$ node algorithms/scripts/contrast-audit.js ch02 ch03 ch11

对比度 <2 的章节: 0/3

$ node verify_ch.js ch02
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
$ node verify_ch.js ch03
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
$ node verify_ch.js ch11
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

修前基线（同一套命令）：dead `32 / 15 / 20`；visual-audit `0 / 0 / 0`；
contrast-audit **ch11 已有 3 条**（`L` 1.00、`R` 1.00、`扫描` 1.44，都在蓝底格子里）；
verify_ch 三章全绿。也就是说 contrast 那 3 条是**改之前就红的**，顺带修掉了。

---

## 二、三个根因（都是「工具看得见 / 观众看不见」的错位）

### ch02：timings 表没挂到 window，32 条里有 24 条是尺子量短了

`ch02/audio/zh/timings.js` 写的是 `const TIMINGS = {...}`（全仓 44 章里唯一一章这样写，其余是 `window.TIMINGS = {...}`）。
引擎读裸 `TIMINGS`，播放完全正常；但审计脚本读 `window.TIMINGS && TIMINGS[id].dur`，读不到就退回兜底的 **12s**：

```js
// dead-elements.js / visual-audit.js 都是这一句
dur: (window.TIMINGS && TIMINGS[b.id] && TIMINGS[b.id].dur) || 12
```

ch02 十二个 beat 里只有 `solution`（11.1s）短于 12s，其余 13.5–21.0s。
于是每个 beat 只采样到 12s，**12s 之后才按旁白淡入的元素全部被当成「从未显示」**：
`规则：…不能在同一行、列、对角`(12.3s)、`冲突，剪枝`(13.5s)、`← 回溯`(15s)、`继续搜索...`(18s)、
`放置皇后/移除皇后/solveNQueens`(code 12.9–16.5s)、`✓ 副对角线`(14.1s)、`用集合存储`(18.6s)、
`实际节点数`(13.8s)、`2000+ 节点 vs 800`(14.7s)、`启发式搜索`(12s)、`关键：找到高效的剪枝条件`(15s)……

**修法**：在 `ch02/index.html` 的行内脚本开头把表挂上去（不动 timings 文件本体）：

```js
window.TIMINGS = TIMINGS;
```

挂上之后用真实时长重测，ch02 只剩 **8 条真问题**（全是 naive 的皇后，见下）——
`dead-elements` 会把「内容相同、位置相近」的副本去重，所以 12 个皇后元素在清单里只算 8 条。

### ch02 naive：三组无效摆法是 12 个皇后元素各闪 0.2s

```js
// 修前：3 组配置 × 4 个皇后，每个只亮 0.2s 就灭
tw(q, { o: 1 }, m('calc') + 0.5 + i * 1.0, 0.2);
tw(q, { o: 0 }, m('calc') + 0.5 + i * 1.0 + 0.6, 0.3);
```

0.2s ≈ 5 帧，观众读不出摆法；采样 10 点更是必然错过。
**修法**：只做 4 个皇后，亮着整体跳到下一个错误摆法，每个配置停 1.7s（5.3s 出现 → 10.2s 收）。

```js
const queens = invalid[0].map((col, row) => drawQueen(p, row, col, 4, 360));
queens.forEach((q, row) => tw(q, { o: 1 }, tFlash + row * 0.08, 0.25));
invalid.forEach((config, i) => { if (!i) return;
  config.forEach((col, row) => tw(queens[row], { x: boardX(4) + col * CELL_SIZE + CELL_SIZE / 2 }, tFlash + i * 1.7, 0.35));
});
queens.forEach(q => tw(q, { o: 0 }, tFlash + 4.9, 0.5));
```

> 12 个元素 → 4 个：三组配置**互斥**（同一棋盘同一时刻只可能摆一组），属于同一个视觉对象的重复实例，
> 不是删内容。旁白「绝大多数配置都是无效的」讲的三个错摆法一个没少。

### ch03：高亮框峰值恰好 0.5（判据是 > 0.5）＋ 每格单闪 0.4s／2s

```js
// 修前（base）             // 修前（fill）
const hl = highlightCell(...);      const highlight = highlightCell(table, i, j, 50);
tw(hl, { o: 0.5 }, 7.6 + j*1.5, 0.3);
tw(hl, { o: 0 }, 8.0 + j*1.5, 0.3); tw(highlight, { o: 0.8 }, fillTime, 0.4);
                                   tw(highlight, { o: 0 }, fillTime + 2.0, 0.4);
```

两个问题叠在一起：
1. `base` 的 7 个框峰值就是 **0.5**，而判据是「曾超过 0.5」——差 0.001 也算没亮过；视觉上也是"没亮"。
2. `base` 亮 0.4s / `fill` 每格亮 2s，而 beat 长 37.5s / 85.4s，10 点采样必然漏（fill 9 格里漏了 7 格）。

**修法**：不逐格闪，做一个**走格子的光标框**（`base` 沿第一行再沿第一列，`fill` 从第一格扫到右下角），
opacity 0.85，全程可见；颜色跟着换（插入绿 → 删除粉）。

```js
const cur = highlightCell(table, 0, 0, 60, INSERT);
put(cur, { o: 0 }); tw(cur, { o: 0.85 }, 7.6, 0.3);
...  tw(cur, { x: j * 60, y: 0 }, 7.6 + j * 1.5, 0.3);
tw(cur, { c_stroke: DELETE }, 18.5, 0.3);            // 换到第一列
...  tw(cur, { x: 0, y: i * 60 }, 18.5 + i * 1.5, 0.3);
tw(cur, { o: 0 }, 30.5, 0.6);
```

`fill` 的 `比较 U ≠ A` 也从「2.5s 闪一下」延长到 73.6s（旁白"取最小值"那句）再收走。

> 7 个框 → 1 个、9 个框 → 1 个：它们同一时刻只该有一个亮（原来是同一视觉对象的 N 个副本）。
> 旁白讲的「第一行 0,1,2,3」「第一列」「从左到右从上到下一格一格填」全部保留，值仍然按点逐个出现。

### ch11 problem：数组的 18 个元素全部没露过面

`drawArrayElement()` 返回的每个格子自带 `<g opacity="0">`，调用方只揭开了外层容器：

```js
const arrGroup = G(p, { o: 0 });
arrValues.forEach((val, i) => { drawArrayElement(arrGroup, val, ...); });  // ← 内层 g 始终 o:0
tw(arrGroup, { o: 1 }, 8.0, 0.8);
```

结果旁白说「给定：有序数组 + 目标值」时，画面上一排**空盒子**（截图前就是全空的）。
**修法**：逐格揭开。

```js
arrElems.forEach((elem, i) => tw(elem.g, { o: 1 }, 8.0 + i * 0.06, 0.3));
```

### ch11 demo：M 指针 / 状态栏写在 clockRun 的窄窗口里，跳时间就永远不注册

```js
// 修前
clockRun(t => {
  if (t >= 8 && t < 8.5) tw(midPtr, { o: 1 }, 8.0, 0.4);      // ← 只在"恰好走过"时才注册
  if (t >= 8.5 && t < 16) { ...tw(midPtr, { o: 0 }, 14.0, 0.3); }
}, 70, { tail: true });
clockRun(t => { if (t >= 16 && t < 16.5) tw(midPtr, { x: ..., o: 1 }, 16.0, 0.4); }, ...);
```

两个后果：
- 时间被跳到窗口之外（拖进度、审计采样）→ 这两条 tween 根本没进 `TW`，`M` 整段不出现（与引擎注释里
  「f 必须是 t 的纯函数，seek / ?beat=N&t=S 要能还原同一帧」的约定相反）。
- 即使注册上了，`TW` 在 `runBeat` 里只排序一次，**后注册的 tween 排在后面**：`o:0@14` 排在 `o:1@16` 之后，
  于是一到 16s 之后 M 就被这条"更早"的 tween 按回去了（实测 t=20.8s 时 M 的 opacity 是 0，而旁白正在说「mid=8」）。

**修法**：把 demo 里所有时间写死的 `tw` 提到顶层、按 t0 升序注册，`clockRun` 只留文案；
文案也改成 `tw(statusText, { _text: … }, t0)`（引擎支持的「到点设文字」tween），
拖到 66s 时状态栏也不会空着。

顺带修掉 3 条对比度：`drawPointer` 的标签原来在格子里（格子也是 `#3498db`）——
蓝 `L`/`R` 压在蓝格子上 1.00，橙 `扫描` 1.44。改成指针落在数组**上方**的板底上（箭头朝下指格），
`L`/`R` 的标签再往两边推 17px（两只指针最后会落在同一格，居中会叠成一个字）。

---

## 三、逐条对照

### ch02（32 → 0）

| 元素 | 根因 | 处置 |
|---|---|---|
| `规则：…同一行、列、对角`(intro 12.3s)、`冲突，剪枝`、`← 回溯`、`继续搜索...`、`放置皇后`/`(row, col)`/`solveNQueens`/`(row + 1)`/`移除皇后`/`// 回溯`/`}`×3、`✓ 副对角线`、`用集合存储，O(1) 检查`、`实际节点数：~ 2000`、`8 皇后：2000+ 节点 vs 800`、`探索不到 0.03%`、`启发式搜索`、`优先尝试冲突少的位置`、`关键：找到高效的剪枝条件`、`回溯从这里出发` | 尺子量短了（12s 兜底），它们本来就按旁白在 12.3–19s 淡入 | 不改画面，把 `window.TIMINGS` 挂上，让工具量真实时长 |
| `♛`×8（naive 三组无效摆法，去重前 12 个元素） | 各闪 0.2s（≈5 帧），采样与观感都抓不到 | 4 个皇后常亮、跳三组配置，各停 1.7s |

### ch03（15 → 0）

| 元素 | 根因 | 处置 |
|---|---|---|
| `rect` 50×50 ×4（base 第一行） | 峰值 opacity 恰好 0.5（判据 >0.5）+ 亮 0.4s | 合并成 1 个走格子的光标框，0.85 全程可见 |
| `rect` 50×50 ×3（base 第一列） | 同上 | 同一光标继续沿第一列走，描边换 `DELETE` |
| `rect` 41×41 ×7（fill 漏采的格子） | 每格亮 2s，85s beat 里 10 点采样必漏 | 合并成 1 个光标框，52.2→75.8s 全程跟随 |
| `比较 U ≠ A`（fill） | 亮 2.5s，采样没落在窗口里 | 延长到「取最小值」那句（73.6s）再收 |

### ch11（20 → 0）

| 元素 | 根因 | 处置 |
|---|---|---|
| `rect` 55×55 ×9 + 数字 `2 5 8 12 16 23 38 45 56` ×9（problem） | `drawArrayElement` 内层 `<g>` 是 `o:0`，只揭开了外层容器 → 旁白讲数组时画面是空盒子 | 逐格 `tw(elem.g, { o: 1 }, 8.0 + i*0.06, 0.3)` |
| `polygon`（箭头）+ `M`（demo） | `tw(midPtr,{o:1},8.0)`、`tw(midPtr,{…,o:1},16.0)` 写在 `clockRun` 窄窗口里；且 `o:0@14` 后注册会把 `o:1@16` 覆盖掉 | 全部 tw 提到顶层按 t0 升序；文案改 `_text` tween；`L`/`R` 标签 ±17px 防叠字 |

**没有为了归零删掉任何旁白在讲的内容。** 减少的元素数都是「同一视觉对象的重复实例」：
ch03 的高亮框（同一时刻只该有一个亮）、ch02 的皇后（三组配置互斥）。

---

## 四、截图（`algorithms/audit/dead-ch02-03-11/`）

| 文件 | beat / 时刻 | 看什么 |
|---|---|---|
| `ch02-naive-queens-55.png` | naive 55% | 4 个皇后常亮，错误摆法看得清（原来 0.2s 一闪） |
| `ch02-naive-diagonal-70.png` | naive 70% | 第三组配置 `[0,1,2,3]`：四个皇后全在主对角线上 |
| `ch03-base-cursor-60.png` | base 60% | 光标框停在第一列第 2 格，描边已换成「删除」粉 |
| `ch03-fill-cursor-75.png` | fill 75% | 光标跟着填表走，前面格子留值 |
| `ch03-fill-92.png` | fill 92% | 表填满，右下角答案框 = 2 |
| `ch11-problem-array-45.png` | problem 45% | **数组终于出现**（修前是一排空盒子） |
| `ch11-naive-scan-40.png` | naive 40% | `扫描` 标签在数组上方的板底上（原来压在蓝格子上 1.44） |
| `ch11-demo-round1-20.png` | demo 20% | L/M/R 三个指针都在上方，M 已出现在 5 号格 |
| `ch11-demo-round2-30.png` | demo 30% | M 移到 8 号格（56 变绿=找到）—— 修前这一刻 M 是不显示的 |
| `ch11-demo-end-95.png` | demo 95% | L、R 落在同一格时标签分列两侧，状态栏有字 |

`for c in ch02 ch03 ch11; do verify_ch $c; done` 全绿；`visual-audit --strict` 三章 0。

---

## 五、顺带发现（留给后面的人）

1. **`window.TIMINGS` 全仓只有 ch02 是 `const TIMINGS`**：`grep -l "^const TIMINGS" ch*/audio/*/timings.js` 只命中 ch02。
   已在这一章的行内脚本里补上挂载。其它章不用改。
2. **`dead-elements.js` 每 beat 只采 10 点**（`SAMPLES = 10`）。beat 里任何亮 < 2–3s 的闪光都**大概率被漏判**，
   而亮 0.5s 以下的东西观众也确实看不见——这次的教训是别再用「闪一下」表达信息，改成常驻/走格子的元素。
   另外「曾超过 0.5」这个阈值让 `tw(el, { o: 0.5 })` 永远算没亮过（ch03 的 7 个框就是这么来的）。
3. **`clockRun` 里注册 tween 是雷**：窄窗口 `if (t >= a && t < a + 0.5) tw(...)` 一旦被跳过，
   元素就永久缺席；而且 `runBeat` 之后 `TW` 不再重排，后注册的 tween 会把先前的状态覆盖回去。
   ch11 demo 已改成「tw 提顶层按 t0 升序 + clockRun 只改文案」。
4. **本仓还有 2 份 `DEAD_FIX.md`**（根目录 ch15/28/30/42、`algorithms/` ch39/44）。这份没有覆盖它们，
   单独命名为 `DEAD_FIX_ch02_03_11.md`。
