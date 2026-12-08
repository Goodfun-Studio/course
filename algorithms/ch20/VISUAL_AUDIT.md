# ch20 视觉体检（文字压文字）修复记录

范围：只改 `ch20/index.html`。未动 `lib/`、未增删 beat、未动 `narration.zh.json` 的 `[[mark]]` 与文案、未重算 mp3/timings。

## 门禁（原文输出）

`cd ~/course && node algorithms/scripts/visual-audit.js ch20 ch21 ch22 ch23`

修复前：

```
ch20  ⚠︎  OVERLAP 1 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
      [OVERLAP] binary-code@100%  「if left < len(tail」×「时间复杂度：O(n log n)  」相交 3074px²
```

修复后：

```
ch20  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
```

`cd ~/course && node verify_ch.js ch20` 末行：

```
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

## 逐条修复

| # | beat | 缺陷 | 根因 | 处理 |
|---|------|------|------|------|
| 1 | `binary-code` @100% | 「时间复杂度：O(n log n)  空间复杂度：O(n)」压住 `if left < len(tails):` 与 `tails[left] = num` 两行代码，相交 3074px² | 这条注解锚在 `(400, 520)` 居中，而代码块占 `x 80–~415 / y 120–~740`，520 那一行正是代码中段 | 注解移到代码列右侧留白：`(400,520)` `anchor:'middle'` → `(520,150)` `anchor:'start'`，作为代码边注。字号/文案不变 |

只改了坐标与锚点，没有缩小字号；旁白讲的内容全部保留在画面上。

## 截图

`audit/` 下（before 为 `git HEAD` 版本在同一 beat/时刻的渲染）：

- `audit/binary-code-complexity-before.png` → `audit/binary-code-complexity.png`

## 不是缺陷、故意保留

| 现象 | 为什么不改 |
|------|-----------|
| `greedy-idea` / `variants` 里相邻两行的文字包围盒纵向重叠 ~1.8px（如「核心思想：维护递增数组 tails」×「tails[i] = 长度为 i+1 的递增子序列的最小尾部」） | 这是行高与字体 em 盒的正常相邻关系，字形本身不碰。`visual-audit` 的 40%/120px² 阈值正是为排除这类而设，相交仅占较小者 6–8% |
| 代码块文字在深色黑板上对比度偏低 | 属配色问题、非文字重叠；且是全书共性问题（见下），改色会牵动 `verify_ch` 的 demo 变色判定，超出本次边界 |

## 顺带发现（不在本次范围，供 Master 决策）

`algorithms/lib/book.css` 第 1–15 行整段被注释包裹，其中定义的浅色板 `--board: #fbfaf5` 等并未生效。因此本书实际用的是 `engine.css` 默认**深色**黑板，而各章硬编码的墨色（如 `TEXT_COLOR = #2c3e50`）是按浅色板写的，导致代码/标题类文字对比度偏低。这是全书 44 章共性问题，本次未处理。
