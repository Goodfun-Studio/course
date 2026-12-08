# 五章音频重建报告：ch16 / ch17 / ch18 / ch20 / ch25

日期：2026-12-09　范围：`~/course/algorithms/{ch16,ch17,ch18,ch20,ch25}`

## 结论

| 章 | 诊断 | 原来到底坏了什么 | 做了什么 | ship-check |
|---|---|---|---|---|
| **ch16** | **(a) 音频对，dur 虚高** | mp3 与 `narration.zh.json` 逐句一致（whisper 转写核对）；`timings.dur` 是当初估的，比实测长 8.9~19.7s（中位 14.14s，最大偏差 5.57s） | 音频一个字节没动；`dur` 改 ffprobe 实测 + 1.0s；`marks` 按实测时长等比压缩；2 个 beat 补节奏（intro / techniques） | 9/9 |
| **ch17** | **0 字节占位** | `generate_audio.py` 只 `open(f,'a').close()`，14 个 mp3 全是 0 字节（git 里也是 0 字节），整章无声 | 真合成 14 个 mp3（edge-tts zh-CN-YunxiNeural）；WordBoundary 重建 marks；ffprobe 实测 dur；顺手修掉 optimization 里 2 个死元素 | 9/9 |
| **ch18** | **(a) 音频对，dur 虚高** | 同 ch16：dur 比实测长 9.7~16.9s（中位 13.72s，最大偏差 4.03s） | 音频没动；dur 改实测 + 1.0s；marks 等比压缩；1 个 beat 补节奏 | 9/9 |
| **ch20** | **0 个 mp3** | `audio/zh/` 里只有手写的 timings.js（整数秒 40/38/35…），12 个 beat 全无配音；`generate_audio.py` 引的 `scripts/audio_generator.py` 根本不存在 | 真合成 12 个 mp3 + WordBoundary marks + 实测 dur | 9/9 |
| **ch25** | **0 个 mp3** | 15 个 beat 全无配音；`timings.js` 全章 `dur: 20.0`、marks 全空；`generate_audio.py` 走 macOS `say`（无词边界，trim 全丢），`generate_timings.py` 把 marks 按 `dur/len* i` 均匀瞎分 | 真合成 15 个 mp3 + WordBoundary marks + 实测 dur；把 beat 里为「假 20s」铺的时间槽按真实旁白长度等比拉伸 | 9/9 |

五章音频合计：ch16 8.58min / ch17 9.10min / ch18 8.79min / ch20 8.61min / ch25 5.87min。

## 判定 ch16 / ch18 是 (a) 还是 (b)（先判定再动手）

两条独立证据，都指向 **(a)：音频是对的，只有 timings 错**。

**证据 1 — 逐句转写对得上**（whisper `--model base --language zh`，转的是在架 mp3）：

| 章 | mp3 转写（节选） | narration.zh.json |
|---|---|---|
| ch16 intro | 深度優先搜索,簡稱DSS是圖論中最基礎的便利算法之一…今天,我們要學會用地歸和戰兩種方式實現它,並理解它的應用場景 | 深度优先搜索，简称 DFS…今天我们要学会用递归和栈两种方式实现它，并理解它的应用场景 |
| ch18 intro | 活動選擇問題是貪心算法的經典入門案例…今天我們要學會用貪心算法解決它,並理解為什麼貪心策略是正確的 | 活动选择问题是贪心算法的经典入门案例…今天我们要学会用贪心算法解决它，并理解为什么贪心策略是正确的 |

（DSS = DFS、便利 = 遍历、回速 = 回溯、戰/地歸 = 栈/递归，都是 whisper base 的同音误识，不是文本差异。）
若属 (b)（旁白扩写过、音频是旧稿），转写会明显短于现文本 —— 实际是逐句对齐。

**证据 2 — 语速恒定**：13 个 beat 的「可见字数 ÷ mp3 实测秒数」集中在 3.7~4.6 字/秒（ch16 均值 4.11、ch18 均值 3.95），没有哪一条明显偏快。
若 mp3 是旧稿，被扩写的那些 beat 会显著偏快。

**证据 3 — git 历史**：`narration.zh.json` 建章至今只有一个提交（ch16 `e97264a`、ch18 `d7ab7be`），文本没被改过。

所以 ch16/ch18 **没有重生成音频**（`git status` 里两章的 mp3 全部未修改），只重写了 `audio/zh/timings.js`。

## 改了什么

### 1. 共用合成器（新增）`algorithms/scripts/audio_generator.py`
edge-tts(zh-CN-YunxiNeural) 合成 → mp3；用 **WordBoundary 词边界**把 `[[mark]]` 落到真实时间；`dur = ffprobe 实测 + 1.0s`（与 ch45 口径一致，ship-check 的 tail 容差 [-0.15, 3.0]）。

关键一条：mark 时间取**精确词起点**，不回退到句首。
ch45 的做法是「回退到所在句句首」，在这三章会塌：ch25 一句话里有 2~4 个 mark（`lazy_intro` 3 句 7 个 mark），回退会把 `push_down`（文本 95% 处）压到 9.84s，而旁白要讲到 21.9s —— 收尾动画提前一半时长就演完了。这是我的第一版实现，实测 `lazy_intro` 比值 0.78 才发现，改精确词起点后回到 0.92。

`generate_audio.py` / `generate_timings.py` 逐个改成调这个模块（ch17 原来只有占位函数、ch20 引的模块不存在、ch25 走 `say` + 均匀 marks）。

### 2. ch17 / ch20 / ch25 —— 真合成（数字见对账表）
- 真实 mp3 个数 == beat 个数（14 / 12 / 15），全部非 0 字节，ffprobe duration > 0
- `dur` = 实测 + 1.0，逐 beat 偏差 0.004~0.006s（第 [6] 项门禁：统一 tail 1.00s，最大偏差 0.006s）
- marks 由 WordBoundary 重建（102 / 98 / 99 个），全部 < dur（最后一个 mark 不落在 dur 上）
- 抽查新音频确为真声音：ch20/intro 转写 = 「或者玩俄罗斯方块…今天我们要学会两种解法，动态规划和二分优化」（LIS 旁白）

### 3. ch16 / ch18 —— 只改时间轴声明（`scripts/retime-external-audio.js`）
- `dur = ffprobe 实测 + 1.0`（两章合计 702.0s/702.9s → 527.6s/540.3s）
- `marks` 按 `实测时长 / 原 dur` **等比压缩**（作者当初按假 dur 手撒的位置，比例保留）
- 音频文件零改动

### 4. 比值重算后必须调的节奏（不许反过来凑 dur）
`dur` 一改，`verify_ch` 的 `animEnd/dur` 就变。改动后重跑，仍有 13 个 beat 比值 < 0.8 或落在边缘，逐个调的是**动画节奏**：

| 章 | beat | 原来 | 做了什么 | 改后 |
|---|---|---|---|---|
| ch17 | optimization | 第 4、5 条 tip 被 `+1s/条` 推到 31.7s / 32.7s，而 beat 只有 31.24s → **两条从未显示**（dead-elements 报 2 个） | 错位改 0.9s/条，并夹到 `dur-0.9` 以内 | 比值 0.99，死元素 0 |
| ch16 | intro | 收尾问句 0.6s 硬切在 `[[today]]`(28.6s)，后面 8s 画面静止 | 淡入拉长到 2.4s | 0.83 |
| ch16 | techniques | 5 条 tip 只有 4 个 mark，最后两条同时蹦出，收尾 8s 不动 | 加 `+0.35s/条` 错位 | 0.84 |
| ch18 | intro | 四组场景同一时刻挤在 27.0s，旁白讲到 33.4s | 加 `+0.6s/条` 错位 | 0.85 |
| ch25 | 10 个 beat | beat 里写的是 `tl(el, 17.38 / 14.48 / 11.59 / 8.69, …)` —— 为假 20s 铺的固定时间槽（15 个 beat 全是同一组数），真实旁白 19.8~31.8s | `scripts/scale-beat-slots.js`：每个 beat 的槽按 `k = target/17.38` 等比拉伸（相对链 `>` / `<` 的间隔不动），`target = max(最后mark+0.6, 0.86×dur)` 且 ≤ `dur-0.8` | 比值 0.82~0.99，覆盖 0.818~0.990 |

**没有删 beat，没有改旁白文本**，`dur` 一次也没有为了过门禁往回调。

## 门禁原文

```
$ node algorithms/scripts/ship-check.js ch16 ch17 ch18 ch20 ch25
✓ ch16: 9/9 通过
✓ ch17: 9/9 通过
✓ ch18: 9/9 通过
✓ ch20: 9/9 通过
✓ ch25: 9/9 通过
```

```
$ node verify_ch.js ch16 / ch17 / ch18 / ch20 / ch25
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无    （五章相同）
```

```
$ node algorithms/scripts/visual-audit.js --strict chNN
ch16 ✓ OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch17 ✓ OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch18 ✓ OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch20 ✓ OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch25 ✓ OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

$ node algorithms/scripts/dead-elements.js chNN   → 五章 均为 0 个从未显示的元素
$ node algorithms/scripts/contrast-audit.js chNN  → 五章 均为 对比度 <2 的章节 0/1
$ node algorithms/scripts/tween-args.js chNN      → 五章 均为 未发现 t0/dur 写反
```

第 [6] 项（音频真实性）逐章实测：
ch16 `13 个 mp3 == 13 beats；统一 tail 1.00s，最大偏差 0.006s @ concept`
ch17 `14 个 mp3 == 14 beats；统一 tail 1.00s，最大偏差 0.004s @ kmp-idea`
ch18 `13 个 mp3 == 13 beats；统一 tail 1.00s，最大偏差 0.004s @ greedy-concept`
ch20 `12 个 mp3 == 12 beats；统一 tail 1.00s，最大偏差 0.004s @ greedy-idea`
ch25 `15 个 mp3 == 15 beats；统一 tail 1.00s，最大偏差 0.006s @ update_point`

## 改前 / 改后 ffprobe 对账表

「改前 mp3 实测」= git HEAD 里那一版音频：ch16/ch18 音频没动所以就是当前文件；ch17 是 0 字节占位；ch20/ch25 当时没有 mp3。
「改前偏差」= 旧 `timings.dur` − 旧 mp3 实测（真正的问题量）。


### ch16

| beat | 改前 dur | 改前 mp3 实测 | 改后 mp3 实测 | 改后 dur | 改后偏差 dur−mp3 | 改前偏差 dur−mp3 |
|---|---|---|---|---|---|---|
| intro | 45.12 | 36.24 | 36.24 | 37.24 | 1.00 | 8.88 |
| concept | 52.80 | 36.62 | 36.62 | 37.62 | 1.00 | 16.18 |
| recursive | 48.24 | 33.77 | 33.77 | 34.77 | 1.00 | 14.47 |
| iterative | 55.68 | 40.25 | 40.25 | 41.25 | 1.00 | 15.43 |
| dfs-demo | 78.96 | 59.26 | 59.26 | 60.26 | 1.00 | 19.70 |
| comparison | 62.40 | 43.01 | 43.01 | 44.01 | 1.00 | 19.39 |
| path-finding | 46.56 | 34.51 | 34.51 | 35.51 | 1.00 | 12.05 |
| cycle-detection | 58.32 | 40.54 | 40.54 | 41.54 | 1.00 | 17.78 |
| components | 42.24 | 29.30 | 29.30 | 30.30 | 1.00 | 12.94 |
| timestamps | 51.84 | 37.70 | 37.70 | 38.70 | 1.00 | 14.14 |
| tree-traversal | 44.16 | 31.73 | 31.73 | 32.73 | 1.00 | 12.43 |
| techniques | 48.96 | 38.28 | 38.28 | 39.28 | 1.00 | 10.68 |
| finish | 66.72 | 53.38 | 53.38 | 54.38 | 1.00 | 13.34 |

合计：改前 timings 702.0s / 改后 timings 527.6s / 改后 mp3 514.6s = 8.58 分钟

### ch17

| beat | 改前 dur | 改前 mp3 实测 | 改后 mp3 实测 | 改后 dur | 改后偏差 dur−mp3 | 改前偏差 dur−mp3 |
|---|---|---|---|---|---|---|
| intro | 45.00 | 0 字节（空占位） | 38.23 | 39.23 | 1.00 | — |
| naive | 50.00 | 0 字节（空占位） | 37.97 | 38.97 | 1.00 | — |
| kmp-idea | 50.00 | 0 字节（空占位） | 43.82 | 44.82 | 1.00 | — |
| next-intro | 45.00 | 0 字节（空占位） | 33.77 | 34.77 | 1.00 | — |
| next-build | 70.00 | 0 字节（空占位） | 58.39 | 59.39 | 1.00 | — |
| matching-intro | 40.00 | 0 字节（空占位） | 31.54 | 32.54 | 1.00 | — |
| matching-demo | 75.00 | 0 字节（空占位） | 50.23 | 51.23 | 1.00 | — |
| code | 55.00 | 0 字节（空占位） | 41.45 | 42.45 | 1.00 | — |
| complexity | 50.00 | 0 字节（空占位） | 38.33 | 39.33 | 1.00 | — |
| applications | 45.00 | 0 字节（空占位） | 35.33 | 36.33 | 1.00 | — |
| variants | 50.00 | 0 字节（空占位） | 34.68 | 35.68 | 1.00 | — |
| optimization | 45.00 | 0 字节（空占位） | 30.24 | 31.24 | 1.00 | — |
| edge-cases | 50.00 | 0 字节（空占位） | 33.79 | 34.79 | 1.00 | — |
| finish | 50.00 | 0 字节（空占位） | 38.52 | 39.52 | 1.00 | — |

合计：改前 timings 720.0s / 改后 timings 560.3s / 改后 mp3 546.3s = 9.10 分钟

### ch18

| beat | 改前 dur | 改前 mp3 实测 | 改后 mp3 实测 | 改后 dur | 改后偏差 dur−mp3 | 改前偏差 dur−mp3 |
|---|---|---|---|---|---|---|
| intro | 46.50 | 33.72 | 33.72 | 34.72 | 1.00 | 12.78 |
| problem-definition | 48.60 | 35.69 | 35.69 | 36.69 | 1.00 | 12.91 |
| greedy-concept | 46.20 | 34.90 | 34.90 | 35.90 | 1.00 | 11.30 |
| wrong-strategy-1 | 51.90 | 38.95 | 38.95 | 39.95 | 1.00 | 12.95 |
| wrong-strategy-2 | 47.40 | 36.31 | 36.31 | 37.31 | 1.00 | 11.09 |
| correct-strategy | 46.50 | 36.82 | 36.82 | 37.82 | 1.00 | 9.68 |
| greedy-demo | 65.70 | 50.23 | 50.23 | 51.23 | 1.00 | 15.47 |
| algorithm | 58.50 | 42.38 | 42.38 | 43.38 | 1.00 | 16.12 |
| proof | 55.80 | 41.98 | 41.98 | 42.98 | 1.00 | 13.82 |
| applications | 54.30 | 40.56 | 40.56 | 41.56 | 1.00 | 13.74 |
| greedy-vs-dp | 58.50 | 44.78 | 44.78 | 45.78 | 1.00 | 13.72 |
| variants | 65.70 | 48.79 | 48.79 | 49.79 | 1.00 | 16.91 |
| summary | 57.30 | 42.22 | 42.22 | 43.22 | 1.00 | 15.08 |

合计：改前 timings 702.9s / 改后 timings 540.3s / 改后 mp3 527.3s = 8.79 分钟

### ch20

| beat | 改前 dur | 改前 mp3 实测 | 改后 mp3 实测 | 改后 dur | 改后偏差 dur−mp3 | 改前偏差 dur−mp3 |
|---|---|---|---|---|---|---|
| intro | 40.00 | 无 mp3 | 36.19 | 37.19 | 1.00 | — |
| definition | 38.00 | 无 mp3 | 40.39 | 41.39 | 1.00 | — |
| dp-idea | 35.00 | 无 mp3 | 45.41 | 46.41 | 1.00 | — |
| dp-demo | 50.00 | 无 mp3 | 73.51 | 74.51 | 1.00 | — |
| dp-code | 30.00 | 无 mp3 | 33.89 | 34.89 | 1.00 | — |
| greedy-idea | 42.00 | 无 mp3 | 44.86 | 45.86 | 1.00 | — |
| binary-demo | 60.00 | 无 mp3 | 66.72 | 67.72 | 1.00 | — |
| binary-code | 35.00 | 无 mp3 | 39.26 | 40.26 | 1.00 | — |
| path | 32.00 | 无 mp3 | 33.60 | 34.60 | 1.00 | — |
| applications | 38.00 | 无 mp3 | 33.36 | 34.36 | 1.00 | — |
| variants | 35.00 | 无 mp3 | 31.56 | 32.56 | 1.00 | — |
| finish | 40.00 | 无 mp3 | 38.11 | 39.11 | 1.00 | — |

合计：改前 timings 475.0s / 改后 timings 528.9s / 改后 mp3 516.9s = 8.61 分钟

### ch25

| beat | 改前 dur | 改前 mp3 实测 | 改后 mp3 实测 | 改后 dur | 改后偏差 dur−mp3 | 改前偏差 dur−mp3 |
|---|---|---|---|---|---|---|
| intro | 20.00 | 无 mp3 | 21.10 | 22.10 | 1.00 | — |
| problem | 20.00 | 无 mp3 | 22.37 | 23.37 | 1.00 | — |
| structure | 20.00 | 无 mp3 | 18.84 | 19.84 | 1.00 | — |
| build_intro | 20.00 | 无 mp3 | 19.01 | 20.01 | 1.00 | — |
| build_demo | 20.00 | 无 mp3 | 28.42 | 29.42 | 1.00 | — |
| query_intro | 20.00 | 无 mp3 | 19.13 | 20.13 | 1.00 | — |
| query_demo | 20.00 | 无 mp3 | 30.77 | 31.77 | 1.00 | — |
| update_point | 20.00 | 无 mp3 | 18.86 | 19.86 | 1.00 | — |
| lazy_intro | 20.00 | 无 mp3 | 22.15 | 23.15 | 1.00 | — |
| lazy_demo | 20.00 | 无 mp3 | 24.74 | 25.74 | 1.00 | — |
| implementation | 20.00 | 无 mp3 | 23.93 | 24.93 | 1.00 | — |
| complexity | 20.00 | 无 mp3 | 25.92 | 26.92 | 1.00 | — |
| applications | 20.00 | 无 mp3 | 23.62 | 24.62 | 1.00 | — |
| vs_fenwick | 20.00 | 无 mp3 | 28.15 | 29.15 | 1.00 | — |
| summary | 20.00 | 无 mp3 | 25.20 | 26.20 | 1.00 | — |

合计：改前 timings 300.0s / 改后 timings 367.2s / 改后 mp3 352.2s = 5.87 分钟

## 改动的文件

| 文件 | 说明 |
|---|---|
| `scripts/audio_generator.py` | 新增。edge-tts + WordBoundary + ffprobe 合成器/时间轴生成器 |
| `scripts/retime-external-audio.js` | 新增。「音频是对的、只有 timings 错」型章节的重写器（ch16/ch18 用） |
| `scripts/scale-beat-slots.js` | 新增。把 beat 里为假 dur 铺的固定时间槽按真实旁白长度拉伸（ch25 用） |
| `scripts/audio-reconcile.js` | 新增。本报告对账表的生成器（对 git HEAD 版本自动比对） |
| `ch17/audio/zh/*.mp3` | 14 个 → 真 mp3（原来全 0 字节） |
| `ch20/audio/zh/*.mp3` | 新增 12 个（原来一个都没有） |
| `ch25/audio/zh/*.mp3` | 新增 15 个（原来一个都没有） |
| `ch16,ch17,ch18,ch20,ch25 /audio/zh/timings.js` | dur 全部改实测；marks 全部重算 |
| `ch16/index.html` | intro 收尾淡入 2.4s；techniques 错位 0.35s/条 |
| `ch17/index.html` | optimization 错位 0.9s/条 + 夹到 dur 内（修 2 个死元素） |
| `ch18/index.html` | intro 场景错位 0.6s/条 |
| `ch25/index.html` | 10 个 beat 的时间槽等比拉伸到真实旁白长度 |
| `ch17,ch20,ch25 /generate_audio.py`、`ch20,ch25/generate_timings.py` | 改成调共用合成器（原来分别是：只建空文件 / 引不存在的模块 / 走 `say` + 均匀 marks） |

## 残留问题（不在本次授权范围，供决策）

1. **ch25 只有 5.87 分钟**，低于「8-12 分钟」的课程长度要求。原因不是音频，是 `narration.zh.json` 本身薄（15 个 beat 合计可见汉字 1392 字，ch17 是 2327 字）。修它要扩写旁白 —— 属于改内容，本次硬规矩禁止，未动。
2. **ch25 的 marks 只有 99 个**，落在 15 个 beat 上（平均 6.6 个/beat），demo beat 的动画事件与词边界的对应关系仍是「按比例拉伸」而非「按词对齐」—— 这是 beat 里写死时间槽的历史结构决定的，视觉上顺序与节奏正确，但不是逐词同步。
3. **ch16 / ch18 的 marks 是等比压缩**，不是词边界实测（音频没重生成，就没有 WordBoundary 数据）。若要逐词对齐，需要重新合成这两章音频，会替换掉现在的在架 mp3 —— 本次判定为 (a) 型，按规矩只修 dur，没做。
4. ch17 `optimization` 的 `[[parallel]]` 在旁白里只出现一次，却被第 4、5 两条 tip 共用；现在第 5 条（内存优化）与第 4 条同时淡入。要彻底解决得在旁白里给内存那条补一个 mark，同样属于改内容。
