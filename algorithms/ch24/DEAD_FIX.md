# ch24 最大流（Ford-Fulkerson）：建了但从未显示的 14 个元素 → 0

日期：2026-12-08
范围：只改 `ch24/index.html`。
`lib/`、`narration.zh.json`、`audio/zh/timings.js`、mp3 未动；未增删 beat，未改任何 beat 的时长与旁白对应关系（`factor` 与每处 `(t += …)` 的累加次序原样保留）。

**14 → 0**（其中 11 个是全片每一页的大标题）

---

## 一、四项门禁原文

```
$ node algorithms/scripts/dead-elements.js ch24 ch27
ch24  ✓  从未显示的元素   0  涉及 beat 0
ch27  ✓  从未显示的元素   0  涉及 beat 0

合计 0 个从未显示的元素；有问题章节 0 个
```

```
$ node algorithms/scripts/contrast-audit.js ch24 ch27
（ch24 无输出行 = 0 条）

对比度 <2 的章节: 0/2
```

```
$ node algorithms/scripts/visual-audit.js --strict ch24 ch27
ch24  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch27  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个
```

```
$ node verify_ch.js ch24
  intro                     | 0.90 ✓ | 0.890 ✓ |   -  ✓ | 合格
  network                   | 0.90 ✓ | 0.901 ✓ |   -  ✓ | 合格
  maxflow                   | 0.90 ✓ | 0.890 ✓ |   -  ✓ | 合格
  residual                  | 0.90 ✓ | 0.895 ✓ |   -  ✓ | 合格
  augmenting                | 0.90 ✓ | 0.903 ✓ |   -  ✓ | 合格
  ford-fulkerson-demo       | 0.94 ✓ | 0.950 ✓ |  16  ✓ | 合格
  implementation            | 1.00 ✓ | 0.993 ✓ |   -  ✓ | 合格
  complexity                | 0.90 ✓ | 0.901 ✓ |   -  ✓ | 合格
  mincut                    | 0.90 ✓ | 0.899 ✓ |   -  ✓ | 合格
  applications              | 0.90 ✓ | 0.894 ✓ |   -  ✓ | 合格
  variants                  | 0.90 ✓ | 0.899 ✓ |   -  ✓ | 合格
  summary                   | 0.90 ✓ | 0.908 ✓ |   -  ✓ | 合格
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

（ch24 的 `visual-audit` 在两轮修「9/1 条窄条相交」之后是 0，这一轮没有把它弄回去：上面是 `--strict` 的原文。）

---

## 二、这 14 个是什么

`dead-elements.js` 修复前的清单（14 个，涉及 12 个 beat）：

| beat | 元素 | 内容 |
|---|---|---|
| intro | text | 最大流（Ford-Fulkerson） |
| network | text | 流网络的定义 |
| maxflow | text | 最大流问题 |
| residual | text | 残余网络（Residual Network） |
| augmenting | text | 增广路径（Augmenting Path） |
| ford-fulkerson-demo | text | 瓶颈容量: 3 |
| ford-fulkerson-demo | text | 更新残余网络 |
| ford-fulkerson-demo | text | 瓶颈容量: 2 |
| implementation | text | Edmonds-Karp 实现 |
| complexity | text | 复杂度分析 |
| mincut | text | 最大流-最小割定理 |
| applications | text | 最大流的应用 |
| variants | text | 最大流的变体 |
| summary | text | 总结 |

前 11 个是**每一页的大标题**；后 3 个只出现在演示那一 beat。

---

## 三、根因（两个，都是本仓已见过的类型）

### 1. 标题只有创建、没有第二条 tw（11 个）

每一 beat 都是这样开的：

```js
T(p, '流网络的定义', { x: 400, y: 80, size: 40, weight: 700, fill: TEXT_COLOR, o: 0 });
```

`o: 0` 建好，之后再没有一句 `tw(title, { o: 1 }, …)`。元素在 DOM 里、坐标也对，只是永远透明——
三个既有门禁（verify_ch / visual-audit / contrast-audit）都只看「可见元素」，所以一条都抓不到。

改法（全库同款，见 ch17/ch19）：把标题接住，然后亮它。

```js
const title = T(p, '流网络的定义', { …, o: 0 });
tw(title, { o: 1 }, 0, 0.5);
```

### 2. 演示那一 beat：一轮一套临时元素，亮不到 2 秒就淡出（2 个）

`factor = 1.895`、`dur = 43.82`，旁白按「第一次增广 → 第四次增广」推进，代码里每一轮各建一套
`augN Title / pathN Text / bottleneckN / residual1`，然后在本轮结束时一起 `tw(..., { o: 0 })`：

| 元素 | 淡入 | 淡出 | 采样点（10 点，4.38s 一格） |
|---|---|---|---|
| 瓶颈容量: 3 | 4.5×factor = 8.53s | 6.5×factor = 12.32s | 8.76s→o≈0.4（<0.5），13.15s 已退场 |
| 瓶颈容量: 2 | 10.5×factor = 19.90s | 11.5×factor = 21.80s | 17.53s 未进，21.91s 已退 |
| 更新残余网络 | 7.5×factor = 14.21s | **同一时刻** 7.5×factor = 14.21s | —— |

`更新残余网络` 是更干脆的一类：`o:1` 与 `o:0` 排在同一个时刻（同一句 `t * factor`），淡入和淡出同时开始，
等于一次都没亮过。这跟 ch30 那批「把 tw 钉在 `m(mark) == dur` 的时刻」是同一类错——元素等旁白讲完才出现。

**不是忘了淡入，是一次只活 1.9 秒**：画面上确实闪过，但采样点在采样间隔（43.82 / 10 = 4.38s）里，
长于 2 秒的东西都抓得到，短于它的就漏。人也一样：一眨眼就没了。

---

## 四、怎么改的

1. **11 个标题**：`const title = T(…)` + `tw(title, { o: 1 }, 0, 0.5)`，进 beat 就亮。
2. **演示 beat 的三行状态改一条常驻、就地换字**（同 ch15 队列 / ch01 计数器 / ch34 读数行的做法）：
   - `第一次增广 / 路径 / 瓶颈容量` 三行**全片只建一次**，之后 `tw(el, { _text: … }, t)` 换字，
     不再「建一套新的 + 把上一套淡出」。三行进 DOM 的顺序、y 坐标、字号、颜色与原设计一致。
   - `更新残余网络` 从第一轮起一直挂着（每一轮都要更新残余网络），到收尾三行进场
     （「无法找到更多增广路径 / ✓ 算法结束 / 总流量: 10」）时才让出 y=570 这一行。
   - 顺带：新一轮路径出来时先把瓶颈改成 `瓶颈容量: …`，等这一步真的算出来再写数字——
     新路径刚亮的那 3.8 秒里不再挂着上一轮的 `3`。
3. 每处 `(t += 1.0) * factor` 的累加次序**一个没动**，所以配乐/旁白的对点、`verify_ch` 的
   ratio（0.94 / 0.90）与改之前完全一致。

没有删掉任何旁白正在讲的内容：14 个元素全在，都变成了能看见的。

---

## 五、截图（前 / 后）

`ch24/audit/`：

| 文件 | 说明 |
|---|---|
| `before-ch24-ford-fulkerson-demo-30.png` | **修前** t=13.1s：左侧整块空白——「第一次增广 / 路径 / 瓶颈容量」已经退场、「第二次增广」还没到，「更新残余网络」从来没出现过 |
| `after-ford-fulkerson-demo-30.png` | **修后** 同一时刻：三行状态与「更新残余网络」都在，且数值与旁白对齐 |
| `before-ch24-ford-fulkerson-demo-80.png` / `after-ford-fulkerson-demo-80.png` | 第四次增广（收尾前）：前图缺「更新残余网络」 |
| `before-ch24-network-90.png` / `after-network-90.png` | 修前**整页没有标题**，修后「流网络的定义」在 y=80 |

前图是拿一份「只回滚我这一轮改动」的副本拍的（`shoot-beat.js` 的 `ROOT` 指向 `/tmp/algo_before`，
同一份副本上 `dead-elements` 复测仍是 14、`contrast-audit` 仍是原来的读数，说明拍到的确实是修前状态）。

---

## 六、边界

- 只改 `ch24/index.html`；`lib/`、`narration.zh.json`、`audio/zh/timings.js`、mp3 全部未动。
- 未增删 beat、未改 beat 名与 id。
- `ch24/FIX_REPORT_V2.md` 不是我的，未改。
- 同批的 ch27 单独写在 `ch27/DEAD_FIX.md`。