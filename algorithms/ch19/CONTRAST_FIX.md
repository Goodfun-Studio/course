# ch19 文字对比度修复记录

章节：第十九章 并查集（Union-Find）
审计：`node algorithms/scripts/contrast-audit.js ch19`（在 `~/course` 下跑）

> 注意：本轮中途 `contrast-audit.js` 被升级过一次（背景改成「文字中心最上层的真实颜色」，
> 并支持 `#fff` 这类简写），所以同一章的数字有两套。下表两套都贴。

## 修前 / 修后

| 指标 | 修前 | 修后 |
|---|---|---|
| contrast-audit count（升级后的脚本） | **76 条** | **0 条** |
| contrast-audit count（我开工时的脚本） | **63 条** | **0 条** |
| 最差（升级后） | **1.00**（`#e74c3c` on `#e74c3c`，「find(x)」@operations —— 字色与块色完全相同） | — |
| 最差（开工时） | 1.34（`#2c3e50` on `#1d2b27`，「解决动态连通性问题的利器」@finish） | — |
| visual-audit **--strict** OVERLAP | 0 | 0 |
| verify_ch 末行 | 0,0,0 无 JS 错误 | 0,0,0 无 JS 错误 |

## 根因 A：浅色板墨色写在深色板上（63 条）

本书跑在**深色板**上（`lib/engine.css`：`--chalk: #ece8dc`，板底 `#1d2b27` / `#22322d`），
而本章把标题、正文、代码块的 fill 全写成了浅色板墨色 `TEXT_COLOR = '#2c3e50'`。
`#2c3e50` on `#1d2b27` = **1.34**，AA 大字要求 3.0 —— 截图里标题和整段代码就是「几乎看不见」。

`lib/book.css` 里那段浅色板（`--board: #fbfaf5; --chalk: #1d1d1f;`）是文件头注释里的模板示例
（原文「Settings (uncomment to use)」），未生效、也不是坏的，**本次没有动它**。

### 改动 A：正文/标题换浅墨色（29 处）

```js
const TEXT_COLOR = '#2c3e50';      // 深色文字（只留给描边、浅色卡片上的字）
const TEXT_INK = '#ece8dc';       // 深色板上的浅墨色（= engine.css 的 --chalk）；TEXT_COLOR 是浅色板墨色，别用在深底正文上
```

| 原 fill | 新 fill | 处数（源码站点） |
|---|---|---|
| `TEXT_COLOR`（`#2c3e50`） | `TEXT_INK`（`#ece8dc`） | **29 处** |

对比度：#ece8dc on #1d2b27 = **12.01**；on #22322d = **10.98**。

有意保留 `#2c3e50` 的两处：

1. `drawArrow()` 里的 `mk('path', { fill: TEXT_COLOR })` —— 箭头 **marker 的形状填充**，不是文字。
2. `naive` beat 里 `#ecf0f1` 浅色索引框中的数字 `fill: TEXT_COLOR` —— **浅色卡片上写深字本来是对的**
   （#2c3e50 on #ecf0f1 ≈ 10.3），换成浅墨色反而看不见。

## 根因 B：卡片「15% 色底」被淡入动画覆写成实色（升级后新暴露的 17 条里的 17 条）

`operations` / `complexity` / `applications` 三个 beat 的彩色卡片，作者写的是 **15% 色底**：

```js
const box = mk('rect', { x: 80, y: y - 40, width: 640, height: 100,
                         fill: color, opacity: 0.15, rx: 12, o: 0 }, p);
tw(box, { o: 1 }, m(mark));           // ← 问题在这
```

`o` 就是 opacity：`o: 0` 起手、`tw(box, { o: 1 })` 淡入到 **1**，把 `opacity: 0.15` 覆盖掉了。
于是三张卡变成**不透明实色块**，而卡里的粗体标题用的是**同一个 color**：

- 「find(x)」红字 on 红块 → **1.00**
- 「union(x, y)」绿字 on 绿块 → **1.00**
- 「connected(x, y)」蓝字 on 蓝块 → **1.00**
- 「最小生成树 / 社交网络 / 图像处理 / 网络连通 / 游戏开发」→ 各 **1.00**（整块隐形）
- 「O(log n)」「O(α(n)) ≈ O(1)」→ **1.00**
- 描述文字（`TEXT_INK` 米白）压在实色绿/橙块上只有 **1.72 / 1.79**

截图见 `audit/contrast/before-operations-100.png`（三块实色板 + 标题消失）、
`before-applications-100.png`（五块实色板，只见描述不见标题）。

### 改动 B：淡入外层 `<g>`，rect 保住 0.15（3 处循环）

写法对齐 ch20 `dp-idea` 的做法（那边是 `const defBox = G(...); mk('rect', {...opacity:0.1}, defBox); tw(defBox, {o:1})`）：

```js
// 修后
const card = G(p, { o: 0 });
mk('rect', { x: 80, y: y - 40, width: 640, height: 100,
             fill: color, opacity: 0.15, rx: 12 }, card);
tw(card, { o: 1 }, m(mark));
```

改完（同一份源码里不动任何文字颜色）：

| 文字 | 底色 | 对比度 |
|---|---|---|
| `find(x)`（红 `#e74c3c`） | 15% 红叠板底 `#3b302a` | **3.39** |
| `union(x, y)`（绿）/`connected(x, y)`（蓝） | 各自的 15% 色底 | **4.6 ~ 7.0** |
| `O(α(n)) ≈ O(1)`（绿） | 15% 绿底 | **7.0** |
| 描述文字（`TEXT_INK`） | 各自的 15% 色底 | **9.6 ~ 10.6** |

这是**根因**修法：作者本来就要 15% 色底 + 同色粗体标题的层次，只是被 `tw` 抹平了。
如果强行按「只改文字」处理，就得把五张实色块的标题刷成深墨色 —— 画面会变成五条饱和色条，
和本书其它章（ch20/ch22 等）的浅色卡片语言不一致。**这一条超出了「只改文字 fill」的字面范围，
请 Master 复核**：不喜欢的话把那 3 处循环回退、改走「实色块 + 深墨标题」即可，见文末。

## 硬门禁（原文，当前脚本）

1) contrast-audit：

```
$ node algorithms/scripts/contrast-audit.js ch19 ch20 ch21
ch21   12 条  最差 1  #3498db on #3498db@1.00→#3498db  「a」 @insert-demo

对比度 <2 的章节: 1/3
```

→ ch19 **0 条**、ch20 **0 条**（脚本只打印有问题的章，ch21 那 12 条是圆形命中误判，
见 `../ch21/CONTRAST_FIX.md`）。

2) visual-audit（`--strict` 与普通模式都跑过）：

```
$ node algorithms/scripts/visual-audit.js --strict ch19 ch20 ch21
ch19  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch20  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch21  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个
```

3) verify_ch：

```
$ node verify_ch.js ch19
  variants                  | 0.92 ✓ | 0.925 ✓ |   -  ✓ | 合格
  finish                    | 0.81 ✓ | 0.812 ✓ |   -  ✓ | 合格
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

14 个 beat 全部「合格」；「比例」列与修前逐 beat 完全一致；「覆盖」列抖动 ±0.01~0.04
（同一份代码连跑两次就变，实测 `path-compression 0.838 / 0.950`），属采样噪声。

## 截图（同 beat 修前 / 修后）

| beat | 看什么 |
|---|---|
| `before-implementation-100.png` ↔ `after-implementation-100.png` | 整段 Python 代码从看不见到看得见 |
| `before-operations-100.png` ↔ `after-operations-100.png` | 三块实色板 → 三块 15% 色底；`find(x)/union/connected` 标题从 1.00 隐形到读得出 |
| `before-applications-100.png` ↔ `after-applications-100.png` | 五块实色板 → 五块 15% 色底；五个标题（最小生成树/社交网络/…）重新出现 |
| `before-finish-100.png` ↔ `after-finish-100.png` | 总结页六行 |

拼版：`algorithms/ch19/audit/contrast/COMPARE-ch19-contrast.png`（左 BEFORE / 右 AFTER，四组）。

## 附：本次**未**处理、需要单独立项的问题

- **边线/箭头仍是 `#2c3e50`，在深板上只有 1.34**：`drawEdge()` 默认 `color = TEXT_COLOR`、
  `drawArrow()` 的 marker `fill: TEXT_COLOR`、节点圆 `stroke: TEXT_COLOR`。它们是**形状**，
  不在「只改文字 fill」的范围内，所以没动；截图里树图的连线与箭头依旧很淡。建议下一轮统一换成
  `#9aaba3` 这类浅描边 —— 属形状配色，需单独批。
- 若 Master 否决「修卡片透明度」这条路，替代方案是同三处循环里把卡片的 `titleText` 改深墨色
  （`fill: TEXT_COLOR`），并给 `desc` 也一并改深（红/绿/蓝/橙块上深墨色都 ≥ 3.8），
  代价是画面留成五条饱和实色带。
