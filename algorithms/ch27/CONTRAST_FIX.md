# ch27 对比度 / 窄条相交修复

只改了 `algorithms/ch27/index.html`。没碰 `lib/`、`narration.zh.json`、`timings`、`mp3`，没增删 beat。

## 1. 根因

板是深色板（`lib/engine.css`：`--board #1d2b27` / `--chalk #ece8dc`），本章把浅色板墨色
`#2c3e50` 当板上文字色用：`#2c3e50` on `#1d2b27` = **1.34**。
修复前 `contrast-audit` 报 **84 处**，最差 1.34（「曼哈顿距离、欧几里得距离是常…」@finish）。

## 2. 改法

```js
const GRID_COLOR   = '#ecf0f1';   // 浅灰（网格背景）
const TEXT_COLOR   = '#ece8dc';   // 板上墨色
const INK_ON_GRID  = '#2c3e50';   // 浅灰格子上的深色字
```

这一章 `TEXT_COLOR` 只用于**文字 fill**（没有拿它当形状色），所以直接把常量翻成 chalk，
深墨只保留在两处真的压在浅灰格子上的文字：

- `drawNodeValues()` 的 `g:n` / `h:n`（10px 小字，写在浅灰/彩色的格子里；翻成 chalk 会变成浅字压橙格，反而看不清）
- `comparison-table` 表格数据格（格子底是 `GRID_COLOR` 浅灰；表头仍是白字压 `HIGHLIGHT`，顺手把 `'#fff'` 写成 `'#ffffff'`）

`drawCell()` 的格子描边 `'#2c3e50'`、`'#bdc3c7'` 是画在浅灰格子上的深色边框，保持不动。

## 3. 窄条相交（strict 1 条）

`bfs-limitation@100%`：「需要更智能的策略」×「→」同一行横向交叠 11px。
箭头 `→`（32px，x=480，还会在 `m('guide')+2` 往左摆到 470）与右侧文字起点 x=500 挤在一起。

改法：文字起点右移到 `x: 530`（箭头最右侧 ≈ 500，留 30px 空隙），字号/字数不变。

| 修复前 | 修复后 |
| --- | --- |
| `audit/bfs-limitation-before.png`（箭头戳进「需」字，标题与注释也是 1.34 的深墨） | `audit/bfs-limitation-after.png`（箭头与文字分开，全部可读） |

## 4. 硬门禁（原文）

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
$ node verify_ch.js ch27
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

修复前基线：`contrast-audit ch27` = **84 条**（最差 1.34）；`visual-audit --strict ch27` = **OVERLAP 1**。
原始输出留档在 `audit/gate-1-contrast.txt`、`audit/gate-2-strict.txt`、`audit/gate-3-verify.txt`。

三项指标逐 beat 对比（修复前 `audit/gate-0-verify-before.txt` vs 修复后 `audit/gate-3-verify-full.txt`，
`diff` 只差章节名那一行）：比值、覆盖率、变色次数**逐 beat 完全一致，没有回退**。

## 5. 复核用截图

`audit/astar-demo-after.png`（格子里的 `g:/h:/f:` 仍是深墨，板上的标题/图例/结论已可读）、
`audit/after-manhattan-100.png`、`audit/after-admissible-100.png`、`audit/after-applications-100.png`、
`audit/after-dijkstra-100.png`。
