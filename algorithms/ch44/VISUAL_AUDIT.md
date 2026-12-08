# ch44 视觉体检（文字压文字）修复记录

范围：只改 `ch44/index.html` 里 `km_demo_round3` 这一个 beat 的**一行退场时序**。
未重写本章、未动 `DELIVERY_REPORT.md`、未动 `narration.zh.json` 与 `audio/`、未动其它 13 个 beat。

改之前先看了一眼这章的来历：

```
$ git log --oneline -3 -- algorithms/ch44
922247f ch44: 14 beats 验收全绿 + 交付报告；修 check-animation-quality 的 advisory 未定义与状态键正则
4203a8a ch44: add to index; drop stray __pycache__
7bb760e ch44: 带权二分匹配（KM 算法）— 14 beats, 13.3 min, real audio + ffprobe timings
```

## 门禁（原文输出）

`cd ~/course && node algorithms/scripts/visual-audit.js ch40 ch41 ch44`

修复前：

```
ch44  ⚠︎  OVERLAP 1 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
      [OVERLAP] km_demo_round3@100%  「D→2，B→1，A→3，C 保持 4」×「Σ l(x) + Σ l(y) = 」相交 5214px²
```

修复后：

```
ch44  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
```

`cd ~/course && node verify_ch.js ch44`

```
ch44 (标准B)  14 beats
beat                       | ratio | 覆盖  | 变色 | 判定
  intro                     | 0.85 ✓ | 0.863 ✓ |   -  ✓ | 合格
  problem                   | 0.85 ✓ | 0.850 ✓ |   -  ✓ | 合格
  toplabel                  | 0.83 ✓ | 0.837 ✓ |   -  ✓ | 合格
  theorem                   | 0.87 ✓ | 0.875 ✓ |   -  ✓ | 合格
  init_demo                 | 0.89 ✓ | 0.888 ✓ |   6  ✓ | 合格
  km_demo_round1            | 0.85 ✓ | 0.850 ✓ |  11  ✓ | 合格
  km_demo_round2            | 0.86 ✓ | 0.863 ✓ |   8  ✓ | 合格
  km_demo_round3            | 0.85 ✓ | 0.850 ✓ |   5  ✓ | 合格
  slack_detail              | 0.87 ✓ | 0.875 ✓ |   -  ✓ | 合格
  complexity                | 0.86 ✓ | 0.862 ✓ |   -  ✓ | 合格
  mcmf                      | 0.84 ✓ | 0.837 ✓ |   -  ✓ | 合格
  applications              | 0.89 ✓ | 0.888 ✓ |   -  ✓ | 合格
  pitfalls                  | 0.88 ✓ | 0.888 ✓ |   -  ✓ | 合格
  summary                   | 0.84 ✓ | 0.838 ✓ |   -  ✓ | 合格
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

和修复前逐 beat 相同（`km_demo_round3` 仍是 ratio 0.85 / 覆盖 0.850 / 变色 5）。

## 修复的那一条

| # | beat @采样点 | 缺陷 | 根因 | 处理 |
|---|------|------|------|------|
| 1 | `km_demo_round3` @100% | 底部状态行「D→2，B→1，A→3，C 保持 4」压在「Σ l(x) + Σ l(y) = 20 + 9 = 29 = w(M)」上，5214px² | `statusLine()` 永远画在 `y=812`，而本 beat 的「强对偶」卡片 `card(p, 800, 812, …)` 也在 `y=812` —— 两者同一条带。状态行在 `augment_final+0.8`（≈30.3s）出现后没人退场，`dual_check`（48.5s）的卡片就压在它身上 | 在总和卡上场时让状态行退场：`if (st[0]) tw(st[0], { o: 0 }, m('total'), .4);`（`m('total')` = 40.94s，在「强对偶」之前，中间不留同时可见的窗口） |

净改动：1 行代码 + 2 行注释，只加不减：没有动这张卡片、没有动状态行文案、没有动任何 beat 的时序与旁白。

## 加强自检（每 beat 91 个采样点，vs 工具默认 5 个）

```
ch44: 0 次命中 / 0 类
```

## 截图

```
audit/km_demo_round3-100.png
```

图里底部的「Σ l(x) + Σ l(y) = 20 + 9 = 29 = w(M)」和进一层的「两边相等 —— 强对偶，正是最优性的证书」都完整可读，
上方「3 + 9 + 9 + 8 = 29」的总和卡与右侧「✓ G_l 里出现完美匹配」也各就各位。

## 未动

`DELIVERY_REPORT.md`、`narration.zh.json`、`audio/`、`lib/`、其余 13 个 beat 的任何一行。
