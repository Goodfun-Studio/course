# ch14 视觉体检记录（文字压文字）

工具：`node algorithms/scripts/visual-audit.js ch14`
判据：两个可见文本包围盒相交 > 较小者的 40% 且 > 120px²；每个 beat 采 20/40/60/80/100% 五个时刻。

## 结论

| | OVERLAP | OUTSIDE | ORIGIN | EMPTY | ERROR |
|---|---|---|---|---|---|
| 修复前 | **2** | 0 | 0 | 0 | 0 |
| 修复后 | **0** | 0 | 0 | 0 | 0 |

`verify_ch.js ch14` 未回退（末行：`比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无`）。

修复前原文输出：

```
ch14  ⚠︎  OVERLAP 2 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
      [OVERLAP] implementation@80%  「return dp[n][W]」×「时间复杂度：O(n·W)」相交 2386px²
      [OVERLAP] implementation@100%  「return dp[n][W]」×「时间复杂度：O(n·W)」相交 2386px²
```

修复后原文输出：

```
ch14  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
```

## 修复前命中（2 条）

- implementation@80% / @100% 「return dp[n][W]」×「时间复杂度：O(n·W)」相交 2386px²

## 怎么修的

### implementation —— 代码末行与「时间复杂度」撞在一起（2 条）

代码 15 行从 `y: 180` 起、行距 28，末行 `    return dp[n][W]` 落在 **y≈572**（包围盒 567…588）；
`时间复杂度：O(n·W)` 在 **y: 640**，30px 字号，包围盒上沿就在 567 —— 整条压在末行上。
`空间复杂度` 在 700，本身没撞，但两行必须一起下移，否则只剩 60px 间距。

改（字号、代码行距都不动，只下移两条结论行）：

- `时间复杂度：O(n·W)` 640 → **690**
- `空间复杂度：O(n·W)` 700 → **750**

末行下沿 588 与复杂度行上沿 ~612 留出 24px 空档，画布高 900，底边仍在界内。

## 截图

- [audit/implementation-100.png](audit/implementation-100.png) —— implementation @100%，代码块与两条复杂度行分开

## 不是缺陷、故意保留

- 代码块每一行都是 `x: 300` 左对齐的 monospace，行间 28px，本来就是紧排的代码块，未改。
- 代码里 `dp[i-1][w - weights[i-1]] + values[i-1]` 这一行很长（到 x≈990），与右侧空白无冲突，未折行。

## 改动文件

- `algorithms/ch14/index.html`
