# ch21 视觉体检（文字压文字）修复记录

范围：只改 `ch21/index.html`。未动 `lib/`、未增删 beat、未动 `narration.zh.json` 的 `[[mark]]` 与文案、未重算 mp3/timings。

## 门禁（原文输出）

`cd ~/course && node algorithms/scripts/visual-audit.js ch20 ch21 ch22 ch23`

修复前：

```
ch21  ⚠︎  OVERLAP 4 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
      [OVERLAP] structure@100%  「e」×「红色节点：单词结尾 | 相同前缀共享」相交 227px²
      [OVERLAP] structure@100%  「"apple"」×「红色节点：单词结尾 | 相同前缀共享」相交 1189px²
      [OVERLAP] optimization@100%  「●」×「小字符集（a-z）：长度 26 的数」相交 136px²
      [OVERLAP] optimization@100%  「a」×「小字符集（a-z）：长度 26 的数」相交 128px²
```

修复后：

```
ch21  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
```

`cd ~/course && node verify_ch.js ch21` 末行：

```
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

## 逐条修复

| # | beat | 缺陷 | 根因 | 处理 |
|---|------|------|------|------|
| 1 | `structure` @100% | 图例「红色节点：单词结尾 \| 相同前缀共享路径」压住链尾的 `e` 节点字与 `"apple"` 标注（227 + 1189px²） | 图例锚在 `(400, 560)` 居中；而链条最底 `e` 节点圆到 `y=575`、`"apple"` 标注占到 `y≈563`，560 必然穿过去 | 图例下移到链条之外：`y 560 → 660`，x/字号/锚点不变 |
| 2 | `optimization` @100% | 「小字符集（a-z）：长度 26 的数组」横穿左栏普通 Trie 的 `●` 与 `a` 节点（136 + 128px²），紧随其下的「速度更快 ↔ 固定空间开销」同样穿链 | 两行从 `x=100` 起、宽约 290px，一路盖到 `x≈390`；而左栏节点列的中心恰在 `x=200` | 这两条连同其标题「优化2：数组代替哈希表」属「优化2」话题，与左右两棵树无关，统一移到右侧空栏 `x=820`、`anchor:'start'`；三行纵向间距重排为 150 / 200 / 245 |
| 3 | `optimization` @100% | 「压缩只有单个子节点的路径，节省空间」与左栏「5 个节点」横向叠 19.4×22.5px（438px²，占较小者 31%——低于工具阈值、工具不报，但肉眼仍在擦字） | 结论句锚在 `(400, 560)` 居中，左缘伸到 `x≈190`，正好压掉 `x=200` 处的「5 个节点」 | 结论句下移到两棵树之外：`y 560 → 620` |

三处都只调偏移量，没有缩小任何字号；旁白正在讲的内容一句没删。

## 截图

`audit/` 下（before 为 `git HEAD` 版本在同一 beat/时刻的渲染）：

- `audit/structure-legend-before.png` → `audit/structure-legend.png`
- `audit/optimization-array-notes-before.png` → `audit/optimization-array-notes.png`

## 不是缺陷、故意保留

| 现象 | 为什么不改 |
|------|-----------|
| `implementation` 里相邻两行代码的包围盒纵向重叠 1.8px，占较小者 11%（十余对） | 行高与 em 盒的正常相邻，字形不碰；工具阈值已排除 |
| `optimization` / `search-demo` 里纵向排布的节点字「●」「a」「p」「l」「e」相邻处重叠 4px（占 17–20%） | 同一列节点上下相邻，圆内单字排布，视觉上不碰；这是树的正常画法 |
| `insert-demo` 的「l」与「标记结尾」横向叠 3.9px | 锚点连线标签与说明文字的贴边，叠 3.9px 不可见 |
