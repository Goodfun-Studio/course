# ch13 视觉体检记录（文字压文字）

工具：`node algorithms/scripts/visual-audit.js ch13`
判据：两个可见文本包围盒相交 > 较小者的 40% 且 > 120px²；每个 beat 采 20/40/60/80/100% 五个时刻。

## 结论

| | OVERLAP | OUTSIDE | ORIGIN | EMPTY | ERROR |
|---|---|---|---|---|---|
| 修复前 | **4** | 0 | 0 | 0 | 0 |
| 修复后 | **0** | 0 | 0 | 0 | 0 |

`verify_ch.js ch13` 未回退（末行：`比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无`）。

修复前原文输出：

```
ch13  ⚠︎  OVERLAP 4 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
      [OVERLAP] uniqueness@40%  「B 和 C 可以任意顺序」×「可能有多个合法排序」相交 2801px²
      [OVERLAP] uniqueness@60%  「B 和 C 可以任意顺序」×「可能有多个合法排序」相交 2801px²
      [OVERLAP] uniqueness@80%  「B 和 C 可以任意顺序」×「可能有多个合法排序」相交 2801px²
      [OVERLAP] uniqueness@100%  「B 和 C 可以任意顺序」×「可能有多个合法排序」相交 2801px²
```

修复后原文输出：

```
ch13  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
```

## 修复前命中（4 条）

- uniqueness@40% / @60% / @80% / @100% 「B 和 C 可以任意顺序」×「可能有多个合法排序」相交 2801px²

## 怎么修的

### uniqueness —— 图内注记与图下结论压在同一处（4 条）

两句话是同一件事的两层说法，旁白 `[[parallel]]` 与 `[[example]]` 各一句，必须同时在场。

- `B 和 C 可以任意顺序` 是 `multiG` 组内的注记，组在 `y: 320`，注记 `y: 110` → 绝对 **430**，居中于 x=800
- `可能有多个合法排序` 是图下的独立文本，`y: **440**`，同样居中于 x=800

两个居中文案只差 10px，包围盒几乎完全重叠（2801px²）。

改：把图内注记从「图下方居中」挪到「图右侧与 B/C 同一行」——

- `x: 0 / y: 110 / anchor: 'middle'` → `x: 240 / y: 40 / anchor: 'start'`

于是注记落在 C 节点右侧（绝对 x≈1040 起，画布 1600 内），与图下那句 `可能有多个合法排序` 完全分开；两句话的相对语义也更清楚：右侧那句直接标注「B 和 C 谁先谁后都合法」，下面那句是结论。

## 截图

- [audit/uniqueness-100.png](audit/uniqueness-100.png) —— uniqueness @100%，注记在 C 节点右侧，结论在图下

## 不是缺陷、故意保留

- 节点圆内的 A / B / C / D 是「文字压在图形上」，属正常标签，未动。
- `唯一情况：图是一条链`（y=510）、`只有一条路径 → 唯一排序`（y=+60）、`统计排序数量是 NP-hard 问题`（y=720）三行本来就互不相交，未动。

## 改动文件

- `algorithms/ch13/index.html`
