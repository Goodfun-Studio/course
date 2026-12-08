# ch24 对比度 / 窄条相交修复

只改了 `algorithms/ch24/index.html`。没碰 `lib/`、`narration.zh.json`、`timings`、`mp3`，没增删 beat，没动 `FIX_REPORT_V2.md`。

## 1. 根因

这块板是深色板：`lib/engine.css` 里 `--board: #1d2b27`、`--chalk: #ece8dc`。
但本章把浅色板的墨色 `#2c3e50` 硬编码成文字色（`const TEXT_COLOR = '#2c3e50'`），
`#2c3e50` on `#1d2b27` 的 WCAG 对比度是 **1.34** —— 字在板子上等于没有。
修复前 `contrast-audit` 报 **64 处**，最差 1.34。

`lib/book.css` 文件头注释里那段浅色板是模板示例，没生效也不是坏的，没有动。

## 2. 改法

### 2.1 墨色常量（一条常量覆盖 60 处）

```js
const BACKGROUND  = '#ecf0f1';   // 浅灰（浅底卡片背景）
const TEXT_COLOR  = '#ece8dc';   // 板上墨色（文字 / 结构线 / 箭头）
const INK_ON_CARD = '#2c3e50';   // 浅底卡片、白色节点圈上的深色字
```

`TEXT_COLOR` 原来同时被用作**文字 fill**和**结构色**（节点圈 stroke、边 stroke、箭头 polygon fill、
`tw(..., { c_stroke: TEXT_COLOR })` 还原路径高亮）。深色板上这些线条同样看不见（截图里边的箭头几乎是黑的），
所以常量整体翻成 chalk，而不是新增一个浅色常量去逐处替换——那样线条仍然是黑的。

深墨只保留在**浅底**上，共 7 处改为 `INK_ON_CARD`：
- `drawNode()` 节点圆圈里的字母（圈是 `#ffffff` 白底）
- `maxflow` beat 的浅灰卡片两行（卡片底 `BACKGROUND`）
- `mincut` beat 的定理卡片两行
- `variants` beat 两张卡片各一行

### 2.2 白圈用 6 位十六进制

`drawNode(..., '#fff')` → `'#ffffff'`（10 处）。
`contrast-audit` 只把 `/^#[0-9a-f]{6}$/` 的填充当候选背景，`#fff` 会被跳过，
于是圈里的字母（`A/B/C/D/u/v`，深墨 `#2c3e50`）被误算成"深墨 on 板底 = 1.34"。
渲染结果完全一样，只是让审计能看见真实背景（白圈上的深墨是 12.6，本来就是合格的）。

## 3. 窄条相交：ford-fulkerson-demo 的双套流量标签（除根）

**病根**：`drawNetwork()` 给每条边建了一套 `flow/capacity` 标签（8 个），而 beat 里又在
`label1_1 / label1_2 / … / label4_3` 手工**新建**了第二套、第三套数字，画在同一根边上；
`drawNetwork` 那套从来没被隐藏，于是同一根边同时挂两套数字。中间交叉的 `A→D` / `B→C` 两边标签
横向只差 4–7px，糊成「2/10/3/2」。

**改法**：全片只留一套标签。

1. `updateEdgeLabel()` 之前是坏的——`tw(e, to, t0, dur, ease)` 的第 4 个参数是**时长**，
   原代码把回调塞在第 4 位（`tw(label, { o: 0 }, 0.3, () => {…})`），dur 成了函数 → 数字永远不更新。
   改成 `tw` 淡出 + `prog` 换字 + `tw` 淡入：

   ```js
   function updateEdgeLabel(edge, flow, capacity, at = 0) {
     const label = edge.label, text = `${flow}/${capacity}`;
     tw(label, { o: 0 }, at, 0.25);
     prog(q => { if (q >= 1 && label.textContent !== text) label.textContent = text; }, at, 0.26, lin);
     tw(label, { o: 1 }, at + 0.26, 0.3);
   }
   ```

2. `drawNetwork()` 里给 8 个标签定了落点 `LABEL_AT`（位置在 engine 的 transform 状态里，
   要用 `put(label, {x, y})` 摆，写 `setAttribute('x'/'y')` 是无效的——这也是上一轮"只是挪了位置"没生效的原因）：

   ```js
   const LABEL_AT = { SA:[165,185], SB:[165,315], AC:[350,132], AD:[321,199],
                      BC:[321,301], BD:[350,368], CT:[535,185], DT:[535,315] };
   ```

   8 个落点两两不同行相交，也压不到 `S/A/B/C/D/T` 节点字母。

3. 四次增广里的 12 个 `labelN_M` 手工标签和 `tw(labelN_M, {o:0/1})` 全部删除，
   改成 `updateEdgeLabel(network.edges['SA'], 3, 7, at1)` 这类调用——**只改数字，不新增元素**。

### 证据（同一根边只有一套数字）

| 修复前 | 修复后 |
| --- | --- |
| `audit/ford-fulkerson-demo-before-40.png` | `audit/ford-fulkerson-demo-after-40.png` |
| `audit/ford-fulkerson-demo-before-60.png` | `audit/ford-fulkerson-demo-after-60.png` |
| — | `audit/ford-fulkerson-demo-after-100.png` |

修复前 40%/60% 帧：`A→C` 边上同时挂着 `3/3` 和 `0/4`，中间交叉处糊成 `0/3`+`0/2`。
修复后：8 条边各一个标签，60% 帧读作 `S→A 3/7`、`S→B 2/5`、`A→C 0/4`、`A→D 3/3`、
`B→C 0/2`、`B→D 2/4`、`C→T 0/7`、`D→T 5/5`；100% 帧 `7/7 3/3 4/4 3/5 1/2 2/4 5/7 5/5`，
与「当前流量: 10」自洽（源点出 7+3，汇点入 5+5）。

## 4. 顺手修掉的两处（同章、同类问题，不改字数与字号）

- `implementation`：代码块 26 行从 y=140 每行 22px 排到 y≈690，注释「BFS保证找到最短增广路径」
  原来压在 y=530 的代码上（正是 strict 报的那 1 条 OVERLAP），挪到 y=760 的代码块下方。
- `mincut`：注释「这个定理保证了…正确性」原来 y=520 压在四个节点圈（底边 y≈510）上，
  挪到 y=560；`maxflow` 浅灰卡片描边原用 `TEXT_COLOR`，翻成 chalk 后白卡白边看不见，改 `INK_ON_CARD`。

## 5. 硬门禁（原文）

（三项指标的不回退证据见 5 节末尾）

```
$ node algorithms/scripts/contrast-audit.js ch24 ch27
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
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

修复前基线：`contrast-audit ch24` = **64 条**（最差 1.34）；`visual-audit --strict ch24` = **OVERLAP 9**。
原始输出留档在 `audit/gate-1-contrast.txt`、`audit/gate-2-strict.txt`、`audit/gate-3-verify.txt`。

三项指标逐 beat 对比（修复前 `audit/gate-0-verify-before.txt` vs 修复后 `audit/gate-3-verify-full.txt`，
`diff` 只差章节名那一行）：比值、覆盖率、变色次数**逐 beat 完全一致，没有回退**。

## 6. 复核用截图

`audit/summary-after.png`（原来最差的那句「应用广泛：网络、匹配、图像、物流」1.34 → 现在可读）、
`audit/mincut-after.png`、`audit/after-residual-100.png`。
