# ch41 视觉体检（文字压文字）修复记录

范围：只改 `ch41/index.html`。未动 `lib/engine.js`、未增删 beat、未动 `narration.zh.json` 的 `[[mark]]` 与文案、未重算 mp3/timings。

## 门禁（原文输出）

`cd ~/course && node algorithms/scripts/visual-audit.js ch40 ch41 ch44`

修复前：

```
ch41  ⚠︎  OVERLAP 9 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
      [OVERLAP] counting_demo@20%  「1」×「2」相交 236px²
      [OVERLAP] counting_demo@40%  「1」×「2」相交 236px²   ×2
      [OVERLAP] counting_demo@60%  「1」×「2」相交 236px²   ×2
      [OVERLAP] counting_demo@80%  「1」×「2」相交 236px²   ×2
      [OVERLAP] counting_demo@100% 「1」×「2」相交 236px²   ×2
```

（9 条全部来自 `counting_demo`，不是任务里说的「基数排序四行格子」；`radix_demo` 复跑为 0 命中。）

修复后：

```
ch41  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
```

`cd ~/course && node verify_ch.js ch41`

```
ch41 (标准B)  11 beats
beat                       | ratio | 覆盖  | 变色 | 判定
  intro                     | 0.86 ✓ | 0.853 ✓ |   -  ✓ | 合格
  comparison_vs_noncomparison | 0.82 ✓ | 0.825 ✓ |   -  ✓ | 合格
  counting_intro            | 0.91 ✓ | 0.915 ✓ |   -  ✓ | 合格
  counting_demo             | 0.90 ✓ | 0.912 ✓ |  37  ✓ | 合格
  counting_analysis         | 0.86 ✓ | 0.863 ✓ |   -  ✓ | 合格
  radix_intro               | 0.90 ✓ | 0.900 ✓ |   -  ✓ | 合格
  radix_demo                | 0.82 ✓ | 1.000 ✓ |   5  ✓ | 合格
  radix_analysis            | 0.95 ✓ | 0.950 ✓ |   -  ✓ | 合格
  bucket_sort               | 0.95 ✓ | 0.955 ✓ |   -  ✓ | 合格
  comparison_summary        | 0.91 ✓ | 0.912 ✓ |   -  ✓ | 合格
  limits_and_summary        | 0.82 ✓ | 0.863 ✓ |   -  ✓ | 合格
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

三个指标没有任何 beat 掉出合格线。注意 `counting_demo` 的 demo 变色计数 37 与修复前完全相同（这个 beat 靠 `c_fill` 变色，我的改动不碰颜色时序）。

## 逐条修复（9 条命中其实是同一个根因）

| # | beat @采样点 | 缺陷 | 根因 | 处理 |
|---|------|------|------|------|
| 1–9 | `counting_demo` @20/40/60/80/100% | 计数数组同一格里叠着两个数（如索引 2 同时显示「1」和「2」），236px² | 计数的每一步都是 `T(cntG, …)` **新建**一个数字，再淡入；旧数字只把最初那个 `cntCells[i].lbl` 淡出，**上一步新建的数字永远没人淡出**。同一格被改两次（值 2 出现两次 → 「1」→「2」）就叠住了 | 每个下标维护「当前那个数字元素」的引用 `cellNum[]`，新建数字时先让引用到的旧数字退场（`useTime+0.1` 淡到 0，新数字 `useTime+0.3` 才开始淡入，中间不留同时可见的窗口） |

净改动：加一个 `cellNum` 数组（3 行，含 2 行注释），把 `tw(cntCells[…].lbl, {o:0}, useTime+0.3, 0.1)` 换成
`tw(cellNum[cIdx], {o:0}, useTime+0.1, 0.2); cellNum[cIdx] = newNum;`。
行距、字号、行列位置一个都没动 —— 这不是「表格太密」的问题，逐个挪也治不好。

## 加强自检（每 beat 91 个采样点，vs 工具默认 5 个）

```
ch41: 0 次命中 / 0 类
```

## 截图

`audit/` 下（修复后的渲染，覆盖全部 9 条命中的 5 个采样点）：

```
audit/counting_demo-20.png   audit/counting_demo-40.png   audit/counting_demo-60.png
audit/counting_demo-80.png   audit/counting_demo-100.png
```

`counting_demo-100.png` 里 9 个格子各只有一个数字：`C = 0,1,2,2,1,0,0,0,1`，与本 beat 第 280 行的字幕
`C = [0,1,2,2,1,0,0,0,1]  计数完成` 一致 —— 修复前这张图上是 `1` 压在 `2` 上，和字幕自相矛盾。

## 不是缺陷、故意保留

| 现象 | 为什么不改 |
|------|-----------|
| 格子里数字与格子矩形「重叠」 | 数字在框里是正常的，`visual-audit` 只报 text×text |
| 索引行（`0..8`）与计数值行纵向间距只有 3–10px | 两行都是 14/18px 小字，字形不碰；这是设计好的紧排表格 |

## 未动

`lib/engine.js`、`narration.zh.json`、`audio/`、`timings`、beat 数量与顺序。
