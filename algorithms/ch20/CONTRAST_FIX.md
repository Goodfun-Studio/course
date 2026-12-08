# ch20 文字对比度修复记录

章节：第二十章 最长递增子序列（LIS）
审计：`node algorithms/scripts/contrast-audit.js ch20`（在 `~/course` 下跑）

> 注意：本轮中途 `contrast-audit.js` 被升级过一次（背景改成「文字中心最上层的真实颜色」，
> 并支持 `#fff` 这类简写），所以同一章的数字有两套。下表两套都贴。

## 修前 / 修后

| 指标 | 修前 | 修后 |
|---|---|---|
| contrast-audit count（升级后的脚本） | **82 条** | **0 条** |
| contrast-audit count（我开工时的脚本） | **59 条** | **0 条** |
| 最差对比度 | **1.00 / 1.11**（升级后：`#2c3e50` on `#2ecc71@0.10→#1f3b2e`，「允许相等元素，≥ 代替 >」@variants）；开工时最差 1.34（`#2c3e50` on `#1d2b27`，「总结」@finish） | —（无 <2.0 项） |
| visual-audit --strict OVERLAP | 0 | 0 |
| verify_ch 末行 | 0,0,0 无 JS 错误 | 0,0,0 无 JS 错误 |

## 根因

本书跑在**深色板**上（`lib/engine.css`：`--chalk: #ece8dc`，板底 `#1d2b27` / `#22322d`），
而本章把标题、正文、代码行、格子标签的 fill 全写成了**浅色板**墨色 `TEXT_COLOR = '#2c3e50'`。
`#2c3e50` on `#1d2b27` = **1.34**，AA 大字要求 3.0 —— 截图里「DP 解法演示」「总结」等标题就是看不见的。

`lib/book.css` 里那段浅色板是文件头注释里的模板示例（原文「Settings (uncomment to use)」），
未生效、也不是坏的，**本次没有动它**。

## 改动（只改文字 fill：未改字号、未删字、未增删 beat、未改文案）

新增浅墨常量；本章的 `TEXT_COLOR` 换成浅墨色之后已无任何引用（没有需要保留深墨色的描边，也没有浅色卡片），
按本书统一写法保留声明，并在注释里注明「本章已无引用」：

```js
const TEXT_COLOR = '#2c3e50';      // 深色文字（浅色板墨色，别用在深底正文上）
const TEXT_INK = '#ece8dc';       // 深色板上的浅墨色（= engine.css 的 --chalk）；TEXT_COLOR 是浅色板墨色，别用在深底正文上
```

| 原 fill | 新 fill | 处数（源码站点） |
|---|---|---|
| `TEXT_COLOR`（`#2c3e50`） | `TEXT_INK`（`#ece8dc`） | **32 处** |

对比度：#ece8dc on #1d2b27 = **12.01**；on #22322d = **10.98**。

### 连带必须修的一处：`updateDPValue()` 里数字的落点

`dp-demo` 的单元格数字是运行时重写的：

```js
// 修前
const newText = T(parent, value.toString(), { x: 0, y: 0, size: 20, fill: TEXT_COLOR, anchor: 'middle' });
```

`parent` 是格子这个 `<g>`，所以 `x:0,y:0` 是**格子左上角**、不是格子中心（`drawDPTable` 建格子时用的是
`x:27.5, y:25`）。深墨色时这行字本来就看不见，没人发现；一旦换成浅墨色，`dp-demo` 里就会看到数字
**浮到上一行**（45% 处能看到一个悬空的「2」压在 nums 行下面）。所以这里一并按格子的真实中心摆回去，
并沿用原数字的颜色（dp 格是 `DP_COLOR` 紫）而不是写死浅墨色：

```js
// 修后
const oldFill = oldText.getAttribute('fill') || TEXT_INK;   // 沿用原数字的颜色
const newText = T(box, value.toString(), { x: 27.5, y: 25, size: 20, fill: oldFill, anchor: 'middle' });
```

这不是新增内容，是把本来就该显示的 dp 值显示到正确位置（修前 `dp-demo` 后 5 格是**空白绿格**，
数字全丢；修后 2/2/3/4/4 落在各自格子里）。

### 为什么本章没有「必须保留深字」的位置

本章**没有浅色卡片**：`dp-idea` / `greedy-idea` 里的 `defBox` / `transBox` / `baseBox` / `ansBox`、
`applications` / `variants` 的卡片，全都是 `fill: <彩色>, opacity: 0.1` 叠在深板上的**半透明色块**，
等效底色仍是深板（对比度 10.9 以上），所以正文一律换成浅墨色。

有意没动的地方：

- 格子里本来就亮的数字：`drawArray` / `drawDPTable` 的 `#ece8dc`、`#fff`（彩色或深色方格上）。
- `highlightBox(box, '#fff')` 是**形状**高亮（把方格刷白），不是文字。
- 语义色文字（`DP_COLOR` 紫、`HIGHLIGHT` 橙、`SUCCESS` 绿、`COMPARE` 蓝、`TAILS` 青）在深底上可读，
  保留以维持颜色语义。
- `drawDPTable` 里的 `dp:` 标签本身就是 `DP_COLOR`，不是 `TEXT_COLOR`，未动。

## 硬门禁（原文）

1) contrast-audit：

```
$ node algorithms/scripts/contrast-audit.js ch19 ch20 ch21
ch21   12 条  最差 1  #3498db on #3498db@1.00→#3498db  「a」 @insert-demo

对比度 <2 的章节: 1/3
```

→ ch20 **0 条**（脚本只打印有问题的章；ch21 那 12 条是圆形命中误判，见 `../ch21/CONTRAST_FIX.md`）。
本章没有彩色字写在同色块上的位置（升级后多出来的 23 条全是同一类：`#2c3e50` 字压在
`color@0.10` 色底上），换成 `TEXT_INK` 后全清零。

2) visual-audit（`--strict` 与普通模式都跑过，都是 0）：

```
$ node algorithms/scripts/visual-audit.js --strict ch19 ch20 ch21
ch19  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch20  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch21  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个
```

3) verify_ch：

```
$ node verify_ch.js ch20
  variants                  | 0.87 ✓ | 0.875 ✓ |   -  ✓ | 合格
  finish                    | 0.86 ✓ | 0.863 ✓ |   -  ✓ | 合格
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

（13 个 beat 全部「合格」。「比例」列与修前逐 beat 完全一致；「覆盖」列只有噪声级抖动（`path 0.925 / 0.887`，
同一份代码连跑两次就是这个幅度）。

唯一一项**计数**变化是 `dp-demo` 的「变色次数 8 → 3」——原因是修前每次刷新 dp 值都会把数字
从紫色（`DP_COLOR`）换成墨色 `#2c3e50` 再换回去，那 5 次色抖是误用墨色的副产物；现在数字保持紫色，
剩下的 3 次是真实的高亮变色。第三项判据仍是「demo无变色 **0**」，闸门未变。

## 截图（同 beat 修前 / 修后）

- `algorithms/ch20/audit/contrast/before-dp-demo-100.png` ↔ `after-dp-demo-100.png`（@dp-demo 100%）
- `algorithms/ch20/audit/contrast/before-dp-demo-70.png` ↔ `after-dp-demo-70.png`（@dp-demo 70%，dp 值从「空白绿格」到 2/2/3/4/4 落在格里）
- `algorithms/ch20/audit/contrast/before-finish-100.png` ↔ `after-finish-100.png`（@finish 100%）
- 拼版：`algorithms/ch20/audit/contrast/COMPARE-ch20-contrast.png`（左 BEFORE / 右 AFTER，上下两组）

## 附：本次**未**处理、需要单独立项的问题

- **dp 格里的紫色数字在绿色高亮上只有 2.23**（`#9b59b6` on `#2ecc71`）。它过了 audit 的 2.0 门槛，
  所以本次没报、也没动（改它要动「dp 值」的颜色语义）。`dp-demo` 后段绿格上的 1/2/3/4 读起来偏吃力，
  建议下一轮把「高亮绿」压暗一档，或把 dp 数字改成浅墨色并在绿格上单独加深绿底。
- 本章无图形连线，不存在 ch19/ch21 那种「边线也是深墨色」的问题。
