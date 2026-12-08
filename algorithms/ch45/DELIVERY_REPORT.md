# Ch45 交付报告：Rabin-Karp 滚动哈希字符串匹配

> 样板章（后续新章的参照标准）。所有数字均为实测，命令与原始输出逐条贴在下文。

## 1. 交付物清单

| 文件 | 说明 |
|------|------|
| `algorithms/ch45/index.html` | 章节本体，14 beat，38KB，动画时刻全部 `m('mark')` 驱动 |
| `algorithms/ch45/audio/zh/*.mp3` | **14 个真实旁白音频**（zh-CN-YunxiNeural，edge-tts 合成） |
| `algorithms/ch45/audio/zh/timings.js` | `window.TIMINGS = {...}`，`dur` 全部 `ffprobe` 实测 |
| `algorithms/ch45/narration.zh.json` | 旁白脚本（含 `[[mark]]` 标记） |
| `algorithms/ch45/generate_audio.py` | 合成 + WordBoundary 对齐 + ffprobe 写 timings |
| `algorithms/ch45/sync_check.js` | 声画同步证据脚本（本章新增，可复跑） |
| `algorithms/ch45/DESIGN.md` | 设计方案（对齐 `DESIGN_TEMPLATE.md`） |
| `algorithms/ch45/shots/*.jpg` | 每 beat 收尾帧 + 目录页截图 |
| `algorithms/index.html` | `units` → 「字符串算法」组新增第 45 章一行 |

章节时长：**14 beats / 675.9s = 11.27 分钟**（`CHAPTER.minutes = 11`）。

## 2. 五道门禁（原文照贴）

命令与输出均为本轮最终代码上的实跑结果（`cd ~/course`）。

### ① `node verify_ch.js ch45`

```
ch45 (标准B)  14 beats
beat                       | ratio | 覆盖  | 变色 | 判定
  intro                     | 0.88 ✓ | 0.875 ✓ |   -  ✓ | 合格
  naive-demo                | 0.89 ✓ | 0.891 ✓ |  47  ✓ | 合格
  hashdef                   | 0.86 ✓ | 0.862 ✓ |   -  ✓ | 合格
  roll                      | 0.91 ✓ | 0.907 ✓ |   -  ✓ | 合格
  slide-demo                | 0.92 ✓ | 0.916 ✓ |  32  ✓ | 合格
  prefix                    | 0.85 ✓ | 0.850 ✓ |   -  ✓ | 合格
  collision                 | 0.90 ✓ | 0.896 ✓ |   -  ✓ | 合格
  verify                    | 0.89 ✓ | 0.888 ✓ |   -  ✓ | 合格
  vs_kmp                    | 0.87 ✓ | 0.875 ✓ |   -  ✓ | 合格
  multipattern-demo         | 0.84 ✓ | 0.836 ✓ |  33  ✓ | 合格
  worstcase                 | 0.83 ✓ | 0.830 ✓ |   -  ✓ | 合格
  code                      | 0.86 ✓ | 0.857 ✓ |   -  ✓ | 合格
  pitfalls                  | 0.87 ✓ | 0.866 ✓ |   -  ✓ | 合格
  summary                   | 0.82 ✓ | 0.817 ✓ |   -  ✓ | 合格
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

### ② `node algorithms/scripts/visual-audit.js --strict ch45`

```
ch45  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个
```

### ③ `node algorithms/scripts/dead-elements.js ch45`

```
ch45  ✓  从未显示的元素   0  涉及 beat 0

合计 0 个从未显示的元素；有问题章节 0 个
```

### ④ `node algorithms/scripts/contrast-audit.js ch45`

```

对比度 <2 的章节: 0/1
```

（0 条命中，输出本身只有汇总行。）

### ⑤ `node algorithms/scripts/tween-args.js ch45`

```

✓ 未发现 t0/dur 写反
```

**五道门禁：0 / 0 / 0 / 0 / 0。** `verify_ch` 在最终代码上连跑 2 次，末行完全一致（改稿过程中每次也都为 0），末行为
`比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无`。

## 3. 每 beat 时长与资产真实性

`dur` 与 `ffprobe` 的差恒为 **+1.00s**，这正是 `generate_audio.py` 的收尾余量
（`dur = spoken + 1.0`）。任意 beat 若按字数估算，不可能 14/14 全部落在 1.00。

| beat | dur(s) | ffprobe mp3(s) | Δ | marks | 最后一个 mark | 结尾余量 |
|---|---|---|---|---|---|---|
| `intro` | 57.23 | 56.23 | +1.00 | 10 | `plan` @ 49.11s | 8.12s |
| `naive-demo` | 43.79 | 42.79 | +1.00 | 10 | `hook` @ 38.58s | 5.21s |
| `hashdef` | 56.73 | 55.73 | +1.00 | 10 | `why_mod` @ 48.38s | 8.35s |
| `roll` | 60.86 | 59.86 | +1.00 | 11 | `again` @ 54.67s | 6.19s |
| `slide-demo` | 66.50 | 65.50 | +1.00 | 14 | `count` @ 60.44s | 6.06s |
| `prefix` | 45.76 | 44.76 | +1.00 | 10 | `why` @ 38.48s | 7.28s |
| `collision` | 46.22 | 45.22 | +1.00 | 8 | `false` @ 40.91s | 5.31s |
| `verify` | 39.52 | 38.52 | +1.00 | 8 | `caveat` @ 34.61s | 4.91s |
| `vs_kmp` | 43.38 | 42.38 | +1.00 | 8 | `choose` @ 37.45s | 5.93s |
| `multipattern-demo` | 38.87 | 37.87 | +1.00 | 8 | `why` @ 32.04s | 6.83s |
| `worstcase` | 36.81 | 35.81 | +1.00 | 7 | `double` @ 30.12s | 6.69s |
| `code` | 52.55 | 51.55 | +1.00 | 9 | `all` @ 45.02s | 7.53s |
| `pitfalls` | 45.83 | 44.83 | +1.00 | 7 | `symptom` @ 39.17s | 6.66s |
| `summary` | 41.87 | 40.87 | +1.00 | 7 | `next` @ 33.35s | 8.52s |
| **合计** | **675.92** | | | **127** | | |

资产核对：

```
$ ls algorithms/ch45/audio/zh/*.mp3 | wc -l
      14                       # == beat 数 14
$ ffprobe -v quiet -show_entries format=duration -of csv=p=0 algorithms/ch45/audio/zh/slide-demo.mp3
65.496000                     # timings.js 里 dur = 66.5 = 65.496 + 1.0
```

`timings.js` 格式即要求的形态（`window.TIMINGS`，非 `const TIMINGS`）：

```js
window.TIMINGS = {
  "intro": { "dur": 57.23, "marks": {"q": 0.1, "naive": 7.28, ...}, "cues": [] },
  ...
};
```

## 4. 声画同步证据

脚本：`node algorithms/ch45/sync_check.js`（本章新增）。
做法：以 50ms 步长采样「可见元素签名」（文字 + 累计 opacity + fill + stroke + 位置），
记录每次签名变化时刻；对每个 `mark` 量「mark 之后第一次画面变化」的延迟。

```
beat               | marks | ≤1s | 中位 | 最大 | 无即时变化
  intro            |    10 |   10 | 0.17 | 0.21 | —
  naive-demo       |    10 |   10 | 0.17 | 0.38 | —
  hashdef          |    10 |   10 | 0.19 |  0.2 | —
  roll             |    11 |   11 | 0.18 | 0.21 | —
  slide-demo       |    14 |   14 |  0.1 | 0.71 | —
  prefix           |    10 |   10 | 0.19 |  0.2 | —
  collision        |     8 |    8 | 0.19 | 0.21 | —
  verify           |     8 |    8 | 0.18 |  0.2 | —
  vs_kmp           |     8 |    8 | 0.18 |  0.2 | —
  multipattern-demo|     8 |    8 | 0.16 |  0.2 | —
  worstcase        |     7 |    7 | 0.18 | 0.21 | —
  code             |     9 |    9 | 0.11 |  0.2 | —
  pitfalls         |     7 |    7 | 0.17 |  0.2 | —
  summary          |     7 |    7 | 0.19 | 0.21 | —
→ 127/127 个标记在 1s 内出现可见变化
```

127 个标记、**127 个在 1s 内出现可见变化**，中位延迟 0.10–0.19s，最大 0.71s（`slide-demo`
的 `w3`：旁白先报新窗口编号，视觉在 0.71s 后才把读数换完）。判据阈值 1s 远大于采样
步长 0.05s 的误差。

`max(TW.t0+TW.dur)/dur` 落在 **0.82–0.92**，说明没有任何一个 beat 的收尾动画会顶到
`dur` 之后——**也不存在 `m('mark') == dur` 的情况**（每个 beat 的最后一个 mark 都距
`dur` 有 4.9–8.5s 余量，见第 3 节末列），所以不需要靠 `Math.min(m(mark), dur-2)` 兜底；
这条口径以「结尾余量列」为证据写在表里，而不是嘴上说。

## 5. 目录登记

`algorithms/index.html` 的 `units` →「字符串算法」组新增：

```js
['第四十五章　Rabin-Karp 滚动哈希（字符串匹配）', 11, { chapter: 45, href: 'ch45/index.html' }],
```

Playwright 实测（打开书 → 滚动到第 6 单元 → 点击该卡片）：

```
catalog entry: {"text":"45第四十五章 Rabin-Karp 滚动哈希（字符串匹配）11 分钟","href":"ch45/index.html","w":385,"h":112,"display":"grid","opacity":"1"}
after click → url: ch45/index.html | title: 第四十五章 Rabin-Karp 滚动哈希字符串匹配 | beats: 14
JS errors: none
```

截图：`algorithms/ch45/shots/catalog.jpg`（第 6 单元里能看到 45 章，位于 17/21/33/34 之后）。

## 6. 本轮三处硬约束的遵守情况

1. **没有对家目录全盘扫描**：全程只在 `~/course`（`ls ~/course` 定位）与
   `~/course/algorithms` 内 `ls`/`grep`/`read`，未出现 `grep -r ~`、`find /Users/<user>`。
2. **每条外部命令带超时**：本机无 coreutils `timeout`，统一用
   `perl -e 'alarm N; exec @ARGV' <cmd>`（verify 180–200s、四个审计 200–300s、
   音频合成 600s、截图 90s/张）。
3. **无长静默**：音频合成一次跑完 14 个 beat 用时约 2 分钟；其余命令均在 90s 内返回。

## 7. 三个指定坑的规避证据

| 坑 | 本章做法 | 证据 |
|----|---------|------|
| `timings.js` 写成 `const TIMINGS` | `generate_audio.py` 直接写 `window.TIMINGS = {...}` | 上文 §3 贴出的文件头；`dead-elements` 读得到 dur（否则会抛 `no timings for beat`） |
| `dur` 按字数估算 | 每个 beat 都是 edge-tts 真实合成 + `ffprobe` 实测 | 14/14 的 `dur − mp3 = +1.00` |
| `m('mark') == dur` | 收尾内容都挂在「距 dur 4.9–8.5s」的 mark 上；比值 0.82–0.92 | §3 末列「结尾余量」+ §2 verify 的 ratio 列 |

另附本轮自建的额外检查（不是门禁，但都在 0）：`overlap` 曾报出 2 处真重叠（`intro` 的两行
注释同排、`slide-demo` 的模式哈希压住 `6` 格）、`dead-elements` 曾报 120 个（`cells()`
的外层 `<g>` 建了 `o:0` 却只对子组做淡入，整组永不显示）——都已修掉，修法记在 `DESIGN.md`
「已知问题」表里。

## 8. 与原计划的差异

- 原任务建议 12–15 个 beat；本章 14 个（`prefix` 前缀哈希、`worstcase` 对抗输入是新增的
  两个：前者是多模式/任意长度模式的前提，后者是「期望不是保证」这条的落地）。
- 三个演示 beat 的 id 特意保留 `-demo` 后缀（`naive-demo` / `slide-demo` /
  `multipattern-demo`），好让 `verify_ch` 的第三项「demo 必须有颜色变化」真正作用在它们身上
  （实测 47 / 32 / 33 次颜色变化）——而不是靠改 id 绕过门禁。