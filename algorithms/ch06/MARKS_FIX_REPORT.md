# Ch06 未接线 mark 修复报告（99 → 0）

> 任务：修复全库最差章节 ch06（99 个未接线 mark，12 个 beat 全中）。
> 三步：① WordBoundary 重新合成音频 ② ffprobe 实测重建 timings ③ 按 ch25 模式把动画接到 mark 上。
> 结果：**ship-check 10/10，七道门禁全绿**。旁白 `narration.zh.json` 一字未动（diff 为空）。

## 一、三步做了什么

### ① 音频重新合成（WordBoundary 真实词边界）

- 重写 `generate_audio.py`（仿 ch42）：edge-tts `zh-CN-YunxiNeural`，
  `Communicate(text, VOICE, boundary='WordBoundary')`，4 次重试；
  `split_marked()` 把 `[[mark]]` 剥掉得到纯文本 + 字符偏移，
  `marks_from_bounds()` 把词时间戳映射回每个 mark 的字符位置，写 `audio/zh/marks.json`。
- 删除旧 `audio/zh/*.mp3`，12 个 beat 全部重新合成，全部带 WordBoundary
  （如 in_place 591552B / 255 词 / 16 marks，stability 700128B / 287 词 / 19 marks）。

### ② timings 重建（ffprobe 实测 + 全章统一尾）

- 重写 `generate_timings.py`：`dur` = ffprobe 实测时长 + **全章统一** `TAIL = 1.00 s`
  （不做逐 beat 手调）；`marks` 直接取 `marks.json` 的真实词边界；输出 `window.TIMINGS`，`cues: []`。
- 新总时长 **1060.18 s = 17.67 分钟**（旧 1048.2 s，差 +12.0 s，来自真实词边界与统一尾）。

### ③ 动画接线（ch25 模式）

- `index.html` 全部重写：12 个 beat、174 个 mark **全部**由 `m('mark')` 驱动。
- 实质 mark 给有信息量的画面变化；纯旁白 mark 只给轻提示（变色 / `pulse`）并加注释。
- 密集 beat（pivot_choice 18、recursion 18）用**场景分组 + `hide()`**：
  `gS1`–`gS4`、`gLines`/`gTree`/`gStack`/`gDfs`，场景切换时收掉旧组，不同线堆叠。
- 数学推导 mark（`math`/`formula`/`height`/`calc`/`why`）**逐词出现**，不整行淡入。
- 一个 mark 驱动多步时窗口内错开（+0.8/+1.4/+2.8/+3.0），不跨进下一个 mark。
- 每个 beat 收尾淡入时长 = `dur − m(收尾mark)`，全部回到 2.1–2.7 s（旧版最长 49.1 s）。

## 二、逐 beat 对照表（旧时间来源 → 新 mark）

旧 mark 时刻全部是**字数比例估算**（`dur × 字符下标 / 总字数`），且 99 个从未被引用；
新 mark 时刻全部是 **edge-tts WordBoundary 真实词边界**，且全部被引用。

| # | beat | 旧 dur | 新 dur | 旧未接线 mark | 新接线 | 收尾 mark（淡入 = dur−mark） |
|---|---|---|---|---|---|---|
| 1 | intro | 48.1 s | 49.05 s | 3/8（twenty_min, default, magic） | 8/8 | `magic` 46.73 → 2.32 s |
| 2 | divide_conquer | 53.9 s | 54.88 s | 4/8（no_merge, direct, free_combine, practical） | 8/8 | `practical` 52.60 → 2.28 s |
| 3 | partition | 50.2 s | 51.18 s | 2/9（split, power） | 9/9 | `power` 49.11 → 2.07 s |
| 4 | partition_demo | 65.6 s | 66.62 s | 3/13（why_last, step, lomuto） | 13/13 | `lomuto` 64.31 → 2.31 s |
| 5 | pivot_choice | 121.3 s | 122.25 s | 12/18（important…introsort） | 18/18 | `introsort` 119.94 → 2.31 s |
| 6 | recursion | 94.4 s | 95.39 s | 13/18（conquer…importance） | 18/18 | `importance` 93.08 → 2.31 s |
| 7 | best_case | 91.3 s | 92.25 s | 9/16（numbers…benchmark） | 16/16 | `benchmark` 89.56 → 2.69 s |
| 8 | worst_case | 105.0 s | 106.02 s | 11/16（worst_case…introsort） | 16/16 | `introsort` 103.74 → 2.28 s |
| 9 | average_case | 95.1 s | 96.14 s | 11/16（math…real_use） | 16/16 | `real_use` 93.88 → 2.26 s |
| 10 | in_place | 98.6 s | 99.59 s | 10/16（worst…hit） | 16/16 | `hit` 97.45 → 2.14 s |
| 11 | stability | 116.7 s | 117.69 s | 12/19（long…python） | 19/19 | `python` 115.28 → 2.41 s |
| 12 | summary | 108.1 s | 109.12 s | 9/17（two_methods…classic） | 17/17 | `classic` 106.84 → 2.28 s |
| | **合计** | **1048.2 s** | **1060.18 s** | **99/174** | **174/174** | |

## 三、同步证据

- `ship-check` [6/10]：12 个 mp3 == 12 beats；统一 tail 1.00 s，**逐个偏差 ≤ 0.15 s（最大 0.005 s）**。
- `ship-check` [7/10]：`window.TIMINGS` ✓，12 beat、174 marks、cues 齐全。
- `narration.zh.json` 与备份 diff 为空（旁白一字未动）。
- 旧 `audio_zh`、旧 `index.html`、旧两个 py 脚本备份在 `/tmp/ch06_backup/`。

## 四、七道门禁逐字输出

### 1. marks-audit（ch06 已不在未接线名单）

```
$ node scripts/marks-audit.js | grep -c ch06
0
（名单首位变为 ch13 88 个；ch06 消失）
```

### 2. verify_ch（比值 / 覆盖 / demo 变色 / JS 错误）

```
ch06 (标准B)  12 beats
beat                       | ratio | 覆盖  | 变色 | 判定
  intro                     | 0.98 ✓ | 0.979 ✓ |   -  ✓ | 合格
  divide_conquer            | 1.00 ✓ | 0.979 ✓ |   -  ✓ | 合格
  partition                 | 1.00 ✓ | 0.980 ✓ |   -  ✓ | 合格
  partition_demo            | 1.00 ✓ | 0.983 ✓ |  26  ✓ | 合格
  pivot_choice              | 1.00 ✓ | 0.991 ✓ |   -  ✓ | 合格
  recursion                 | 1.00 ✓ | 0.988 ✓ |   -  ✓ | 合格
  best_case                 | 1.00 ✓ | 0.994 ✓ |   -  ✓ | 合格
  worst_case                | 1.00 ✓ | 0.989 ✓ |   -  ✓ | 合格
  average_case              | 1.00 ✓ | 0.988 ✓ |   -  ✓ | 合格
  in_place                  | 1.00 ✓ | 0.989 ✓ |   -  ✓ | 合格
  stability                 | 1.00 ✓ | 0.990 ✓ |   -  ✓ | 合格
  summary                   | 1.00 ✓ | 0.990 ✓ |   -  ✓ | 合格
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

### 3. ship-check（10/10）

```
ch06  交付验收   root=/Users/ivywu/course/algorithms
──────────────────────────────────────────────────────────────────────────────
[1/10] 动画指标（verify_ch）                 ✓ 4.9s  ch06 (标准B) 12 beats | 比值/覆盖/变色 均 0 | JS错误 无
[2/10] 视觉体检 --strict（visual-audit）     ✓ 12.8s  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0（--strict）
[3/10] 死元素（dead-elements）               ✓ 12.9s  从未显示的元素 0
[4/10] 对比度（contrast-audit）              ✓ 12.9s  对比度 <2 的条目 0
[5/10] tw 参数写反（tween-args）             ✓ 0.1s  t0/dur 写反 0 处
[6/10] 音频真实性（个数 + 时长）              ✓ 1.4s  12 个 mp3 == 12 beats；统一 tail 1.00s，逐个偏差 ≤ 0.15s（最大 0.005s @ partition）
[7/10] timings 格式                          ✓ 0.0s  window.TIMINGS ✓  12 个 beat，174 个 marks，cues 齐全
[8/10] 章节结构（末尾三句）                   ✓ 0.0s  BEATS.map L1119 → window.BEATS L1119 → boot() L1126，三句齐全且紧挨在文件尾
[9/10] 目录登记（index.html units）           ✓ 0.0s  L60  ['第六章　快速排序：分治法的杰作', 18, { chapter: 6, href: 'ch06/index.html' }],
[10/10] 设计文档（DESIGN.md 与实测对账）      ✓ 0.0s  六节齐全；12 beats / 1060.2s 与文档一致
──────────────────────────────────────────────────────────────────────────────
✓ ch06: 10/10 通过
```

### 4. visual-audit --strict

```
ch06  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个
```

### 5. dead-elements

```
ch06  ✓  从未显示的元素   0  涉及 beat 0

合计 0 个从未显示的元素；有问题章节 0 个
```

### 6. contrast-audit

```
对比度 <2 的章节: 0/1
```

### 7. tween-args

```
✓ 未发现 t0/dur 写反
```

## 五、修复过程中发现并处理的缺陷

| 缺陷 | 处理 |
|---|---|
| `swapVals` 把「值」当「索引」用（`bars[9]` 不存在）→ `w.pf is not a function` 崩溃 | 改为 `arr0.indexOf(v)` 换算原始索引 |
| pivot_choice 场景切换不 hide 旧场景 → 同线重叠 26 条 | 加 `hide(gS1, m('worst'))` / `hide(gS2, m('random'))` / `hide(gS3, m('median3'))` / chips 收掉 |
| stability 定义两行（wh/wy）永不收掉 → 同线重叠 8 条 | `hide(wh/wy, m('when'))`；s1/s2 也在 `alternative` 收掉 |
| `pivot = 6` 标签被 bar7 外框括住 → 对比度 1.6 | 标签移到 (1400, 330) anchor end，脱离柱子区域 |
| best_case/recursion 树节点数字先于圆圈可见 | 圆圈+数字打包进组，整组淡入 |
| 边/链目标透明度 0.5 恰等于死元素阈值 → 6 条 DEAD | 统一提到 0.6 |
| DESIGN.md 称 1048.2 s，实测 1060.2 s | 全文按实测重写（含逐 beat 时长、淡入表、已知问题） |

## 六、产物清单

- `ch06/audio/zh/*.mp3` ×12（WordBoundary 重新合成）+ `marks.json`
- `ch06/audio/zh/timings.js`（ffprobe 实测 + 统一尾 1.00 s，174 marks）
- `ch06/index.html`（174 marks 全接线）
- `ch06/generate_audio.py` / `ch06/generate_timings.py`（重写）
- `ch06/DESIGN.md`（按实测重写）
- 本文件 `ch06/MARKS_FIX_REPORT.md`
- 备份：`/tmp/ch06_backup/`（旧音频、旧 index.html、旧 narration、旧脚本）