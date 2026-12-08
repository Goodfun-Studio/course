# ch33 视觉体检修复记录（后缀数组）

修复时间：2026-12-08　｜　工具：`algorithms/scripts/visual-audit.js`

## 修复前后 audit 输出

修复前（27 条，全部 OUTSIDE）：

```
ch33  ⚠︎  OVERLAP 0 | OUTSIDE 27 | ORIGIN 0 | EMPTY 0 | ERROR 0
```

修复后：

```
ch33  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
```

## 根因：两处行距被写成了「时间值」

两个出问题的 beat 各有一处行距常量被污染成了旁白时间戳，导致整表/整列在纵向线性发散，第 4 行以后全部跑到 900 高的画布外面：

| beat | 位置 | 修复前 | 修复后 |
|---|---|---|---|
| `lcp-computation` | 行距 `rowY +=` | `349.20` | `65` |
| `applications` | 行距 `appY +=` | `375.70` | `85` |

这是 `f78ca7a "fix(ch33): 修复后缀数组动画与旁白时间同步"` 那一次改动时，把行距误替换成了同步用的时间值。已用 `git log -S"349.20"` 确认只有本章、且只有这两处。

**没有**逐字硬挪，也没有删任何内容：只把行距改回合理值，6 行内容就整体回到画布内并自然分布。

### 数值对照（画布用户单位，1600×900）

| beat | 修复前最下元素 y | 修复后最下元素 y | 画布下沿 |
|---|---|---|---|
| `lcp-computation` | **1991** | 780 | 900 |
| `applications` | **2093** | 757 | 900 |

修复前 6 行分别落在 y ≈ 230 / 579 / 928 / 1277 / 1626 / 1975 —— 第 3 行起就已经出界，所以「banana 的后缀数组与 LCP」这张表实际上只看得见两行。

## 改动

仅 `algorithms/ch33/index.html`，2 行（+2 / −2）。未改 `lib/engine.js`、未增删 beat、未动 `narration.zh.json` 与 `mp3/timings`。旁白里讲的字符表全部保留。

## 截图

| 文件 | 说明 |
|---|---|
| `audit/before-lcp-computation-100pct.png` | 修复前：表格只剩前两行在画板内 |
| `audit/lcp-computation-100pct.png` | **修复后：6 行全在画板内；最右元素 x=1350/1600，最下 y=780/900** |
| `audit/before-applications-100pct.png` | 修复前：6 个应用条目只剩 2 个可见 |
| `audit/applications-100pct.png` | 修复后：6 个条目 + 收束句全在画板内 |

截图里红色虚线 = 画布边界，绿色/蓝色虚线 = 当时最右/最下元素的包围盒（由 `algorithms/scripts/audit-shot.js` 叠加，只在截图里，不写回 `index.html`）。

## 门禁

```
$ node algorithms/scripts/visual-audit.js ch33
ch33  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
合计 0 条；有问题章节 0 个

$ node verify_ch.js ch33
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```
