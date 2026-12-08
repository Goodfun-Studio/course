# CONTRAST_FIX —— ch12 / ch13 / ch14 / ch26 文字对比度（42 条）

范围：`algorithms/ch12`、`ch13`、`ch14`、`ch26` 的 `index.html`。
未动 `lib/`、`narration.zh.json`、`audio/**`、`timings.js`；未增删 beat、未改字号、未删任何文字。
四个文件共 **+25 / −17 行**（其中 6 行是注释）。

工具：`scripts/contrast-audit.js`（已升级版：支持 `#fff`/`#rgba`/`#rrggbbaa`、取**覆盖文字中心的最上层形状**作背景、按 `opacity` **和** `fill-opacity` 混合到板底色 `#1d2b27`）。
清单以它的输出为准，逐条自己截图复核过。

## 0. 三类根因（同一个病：字色和它身下的形状撞了）

| 类 | 症状 | 章 |
|---|---|---|
| A. 上一波对比度修复的回退 | 浅色卡片上的深墨被无差别换成浅墨 `TEXT_INK`/`COL.chalk`，于是浅底浅字 | ch26（22 条里的 6 条） |
| B. `mk()` 的 `o:` 不是透明度 | `mk('rect', {…, o: 0.15})` 只写了个名叫 `o` 的属性，块是**实色**，浅字压上去 1.0~1.8 | ch12（8 条） |
| C. 深色板化之后没补墨色 | 浅底卡片（`#e8f4f8`/`#fef5e7`/`#fff`/`#ecf0f1`）上的文字没写 `fill`，吃默认 `--chalk #ece8dc` | ch13（4 条）、ch26（16 条）、ch14（8 条，是写死的灰 `#7f8c8d`） |

选色原则沿用全书口径：**深底用 `#ece8dc`/`#9aaba3`，浅底用 `#2c3e50`/`#1a2420`**；
彩字在浅底上换**同色系深档**（`#2ecc71→#1e8449` 4.11、`#f39c12→#b9770e` 3.21），不用深墨把语义色抹平。

`ch26` 的 `DARK_COLOR = '#2c3e50'` 同时当描边/节点填充用，**常量本身没动**，只新增 `SUCCESS_DARK`/`WARNING_DARK` 两档文字色，逐处替换。

---

## 1. ch26 树状数组 —— 22 条

| # | beat | 文字 | 原字色 | 原底 | 比值 | 改法 | 新比值 |
|---|---|---|---|---|---|---|---|
| 1–6 | `problem` | 普通数组 / O(1) / O(n) / 前缀和数组 / O(n) / O(1) | `#ece8dc` | `#fff` 白格 | **1.23** | 文字改 `DARK_COLOR #2c3e50` | 10.98 |
| 7–10 | `definition` | 🌳 📦 🔑 ⚡（四个图标） | 默认 `#ece8dc` | `#ecf0f1` 浅卡 | **1.07** | 图标补 `fill: DARK_COLOR` | 9.57 |
| 11–14 | `applications` | 🔢 📝 🗺️ 🎯（四个图标） | 默认 `#ece8dc` | `#ecf0f1` 浅卡 | **1.07** | 图标补 `fill: DARK_COLOR` | 9.57 |
| 15–18 | `applications` | O(n log n) / O(log n) 修改+查询 / O(log² n) / O(log n) 查询 | `#2ecc71` | `#ecf0f1` | **1.83** | 改 `SUCCESS_DARK #1e8449` | 4.11 |
| 19 | `init` | 复杂度：O(n log n) | `#f39c12` | `#ecf0f1` | **1.91** | 改 `WARNING_DARK #b9770e` | 3.21 |
| 20–21 | `init` | 方法二：利用父子关系（优化） / 复杂度：O(n) ✓ | `#2ecc71` | `#ecf0f1` | **1.83** | 改 `SUCCESS_DARK` | 4.11 |
| 22 | `complexity` | 时间复杂度（section 标题） | `#2ecc71` | `#ecf0f1` | **1.83** | 数据里加 `ink: SUCCESS_DARK`，标题按 `section.ink \|\| section.color` 取色 | 4.11 |

细节：

- 第 1–6 条是 `7d34aea`（上一波对比度修复）留下的回退：`fill: isLast ? '#fff' : DARK_COLOR` 被改成 `… : TEXT_INK`，而这一列格子是 `#fff` 白格。**改回 `DARK_COLOR`**，绿行（`isLast`）仍用白字。
- `complexity` 的 section 数据 `color` 同时是 3px 边框色，**没有改它**（边框保持亮绿），另加 `ink` 字段只给标题色。`空间复杂度` 那栏标题是 `PRIMARY_COLOR #3498db`（`#ecf0f1` 上 2.57），过 2.0 门禁但不到 AA 3.0，属已知残留，未在本轮范围内改动。
- 第 7–14 条的图标在 Chromium 里是彩色字形，`fill` 不改变渲染结果，但**这是审查器唯一的判据入口**，而且无 emoji 字体回退时会按 `fill` 画字——补上不致误判、也不改变观感。

## 2. ch13 拓扑排序 —— 4 条

| # | beat | 文字 | 原字色 | 原底 | 比值 | 改法 | 新比值 |
|---|---|---|---|---|---|---|---|
| 1–2 | `complexity` | 每个节点入队出队一次 / 每条边检查一次 | 默认 `#ece8dc` | `#e8f4f8` Kahn 浅蓝卡 | **1.09** | 补 `fill: READY_DARK #2c3e50` | 9.79 |
| 3–4 | `complexity` | 每个节点访问一次 / 每条边遍历一次 | 默认 `#ece8dc` | `#fef5e7` DFS 浅橙卡 | **1.13** | 补 `fill: READY_DARK #2c3e50` | 10.16 |

这两行**从头就没写过 `fill`**（`git log -S` 只追到建章那次提交）：建章时板还是浅色、默认墨色是深的，后来 `engine.css` 换成深色板 `--chalk #ece8dc`，它们就变成了浅底浅字。
用文件里已有的 `READY_DARK = '#2c3e50'`（注释原文「深蓝灰（用于白背景标签）」），不新增常量；同卡片里 `Kahn 算法`/`时间: O(V+E)` 本来就是 `READY`/`PROCESSING` 彩字，未动。

## 3. ch12 堆排序 —— 8 条（改的是块，不是字）

| # | beat | 文字 | 字色 | 原底（实色） | 比值 | 改法 | 新底 → 新比值 |
|---|---|---|---|---|---|---|---|
| 1 | `motivation` | 答案：堆排序 | `#ecf0f1` | `#2ecc71` 实心绿块 | **1.72** | 块加 `fill-opacity: 0.2` | `#204b36` → 8.63
| 2–7 | `algorithm` | 从最后一个非叶子节点开始 / 逐个向前堆化 → O(n) / 步骤二：逐个取出最大元素 / ①交换根节点和最后元素 / ②缩小堆的大小 / ③堆化新根节点 | 默认 `#ece8dc`、`DIM #95a5a6`、`SORTED #2ecc71` | `#3498db`、`#f39c12` 实心块 | 1.04–1.79 | 两个块加 `fill-opacity: 0.15` | `#203b42` / `#3d3c24` → 4.39–9.71 |
| 8 | `algorithm` | ④ 重复 n-1 次 → O(n log n) | `SORTED #2ecc71` | 同上橙块 | **1.04** | 同上 | 5.34 |

**为什么改块而不是改字**：三行代码写的是 `mk('rect', { …, o: 0.2 })`。`mk()` 只做 `setAttribute(k, v)`，`o` 变成一个字面名为 `o` 的属性，**没有任何效果**，块是 100% 实色。作者的原意写在旁边：`// 白色文字`、`o: 0.15` = 深色板上 15% 的“卡片台”。
`fill-opacity` 才是真正的透明度属性 → 块回到「深色板 + 一层同色薄雾」，浅字/灰字/绿字全部回到深底，文案和字色一行没改，语义色（`DIM` 次要、`SORTED` 强调）保留。改字（把 6 条全压成深墨）会把饱和蓝/橙上的 `DIM` 灰和 `SORTED` 绿一起抹掉，且与全书深板风格相反。
三处变量（`answerBg`/`box1`/`box2`）建完再没被引用过，改动不影响任何 `tw()` 时间轴。

## 4. ch14 背包问题 —— 8 条

| # | beat | 文字 | 原字色 | 原底 | 比值 | 改法 | 新比值 |
|---|---|---|---|---|---|---|---|
| 1–8 | `dp-demo` | DP 表第 0 行 8 个占位 `0` | `#7f8c8d` | `FILLED #2ecc71` 绿格 | **1.65** | 改 `#2c3e50` | 5.23（未填格 `#ecf0f1` 上 9.57） |

那一行格子建完立刻被刷成 `FILLED` 绿（第 279 行），占位 `0` 却保留灰色；同表其它格子的真实值本来就写 `#2c3e50`（`c_fill: '#2c3e50'`），这里只是**对齐同一张表里已有的墨色**，不新增色值。

---

## 5. 门禁（四项，贴原文）

```
$ node scripts/contrast-audit.js ch12 ch13 ch14 ch26
对比度 <2 的章节: 0/4
```

```
$ node scripts/visual-audit.js --strict ch12 ch13 ch14 ch26
ch12  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch13  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch14  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch26  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个
```

```
$ node scripts/dead-elements.js ch12 ch13 ch14 ch26
ch12  ✓  从未显示的元素   0  涉及 beat 0
ch13  ✓  从未显示的元素   0  涉及 beat 0
ch14  ✓  从未显示的元素   0  涉及 beat 0
ch26  ✓  从未显示的元素   0  涉及 beat 0

合计 0 个从未显示的元素；有问题章节 0 个
```

```
$ node ../verify_ch.js ch12 / ch13 / ch14 / ch26     （逐章末行）
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

## 6. 前后截图（自己看过的，不是只信数字）

| 章 | 截图 |
|---|---|
| ch26 `problem` —— 白格里的「普通数组 / O(1) / O(n)」整行隐形 → 可读 | `audit/contrast/ch26-problem-before.png` / `ch26-problem-after.png` |
| ch26 `applications` —— 绿色 `O()` 说明更沉 | `ch26-applications-before.png` / `ch26-applications-after.png` |
| ch13 `complexity` —— 两张浅卡中间的灰白小字 → 深墨 | `ch13-complexity-before.png` / `ch13-complexity-after.png` |
| ch12 `algorithm` —— 饱和蓝/橙实块 → 深板薄雾卡，①②③ 从 1.17 变可读 | `ch12-algorithm-before.png` / `ch12-algorithm-after.png` |
| ch12 `motivation` —— 「答案：堆排序」实心绿块 → 深绿薄雾块（原注释「白色文字」得以成立） | `ch12-motivation-before.png` / `ch12-motivation-after.png` |
| ch14 `dp-demo` —— 第 0 行 8 个灰 `0` → 与同表深墨一致 | `ch14-dp-demo-before.png` / `ch14-dp-demo-after.png` |

复现方式（不改仓库任意文件）：

```bash
# 修复前副本：git show HEAD:algorithms/ch12/index.html 落到一个 lib/ 软链旁边，用 AUDIT_ROOT 指过去
AUDIT_ROOT=/tmp/algs-before node algorithms/scripts/audit-shot.js ch26:problem@100
node algorithms/scripts/audit-shot.js ch26:problem@100
```

## 7. 顺带发现、未在本轮动（供后续派活）

- `mk()` 的 `o:` 形参是**全书性**陷阱：`grep -c "mk('rect'[^)]*o: 0" ch*/index.html` 在本轮修完后仍有 **26 处**（修前 29 处，其中 ch12 的 3 处就是造成那 8 条命中的），含 ch13 `sequence` 底板、ch20 白底矩形等。本轮只碰了 ch12 的三处（就是它造成的那 8 条命中），其余未改——它们目前不在 `contrast-audit` 的清单里，但一旦块上放了浅字就会立刻复现同类问题。
- ch26 `complexity` 的 `空间复杂度` 标题（`#3498db` on `#ecf0f1`，2.57）过 2.0 门禁、不到 AA 3.0；同一处 1px 描边同理。
- ch13 `complexity` / ch14 `dp-demo` 的截图里，画面上方能看到一层淡出的旧标题重影（引擎的 beat 标题遮罩），`visual-audit` 判 0，非本章 SVG 内容，未动。
