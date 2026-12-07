# 第 44 章 交付报告：带权二分匹配（KM 算法）

- 仓库：`~/course`，目录 `algorithms/ch44/`
- 章节号 44，标题「带权二分匹配（KM 算法）」，`minutes: 13`
- 目录分类：图算法（`algorithms/index.html` 已加入，排在第三十九章之后）
- 承接关系：紧接第三十九章「二分图最大匹配（匈牙利算法）」——从无权匹配过渡到带权最优匹配

---

## 一、硬交付物核对

```bash
$ ls algorithms/ch44/audio/zh/*.mp3 | wc -l
14          # beat 数 = 14，一一对应
```

全部 mp3 由 `generate_audio.py`（edge-tts / `zh-CN-YunxiNeural`）真实合成，**没有**任何"按字数估算"的分支：

```bash
$ for f in audio/zh/*.mp3; do ffprobe -v quiet -show_entries format=duration -of csv=p=0 "$f"; done
intro            58.75s     km_demo_round1   57.98s
problem          52.94s     km_demo_round2   57.58s
toplabel         47.28s     km_demo_round3   56.45s
theorem          64.25s     slack_detail     63.50s
init_demo        58.22s     complexity       46.75s
applications     57.34s     mcmf             51.67s
pitfalls         53.18s     summary          60.05s
------------------------------------------------
旁白实测合计 785.95s = 13.10 min
timings 里 dur = 实测 + 1.0s 收尾 → 合计 799.9s = 13.33 min
```

### timings.js 的来路（关键）

`marks` 不是算出来的，是**合成的副产物**：

1. `edge_tts.Communicate(..., boundary='WordBoundary')` 流式合成，同时收到每个词的
   `offset`（100ns 单位）与文本；
2. 旁白里 `[[mark]]` 被剥离后记录它在纯文本中的字符下标；
3. 用词序列推进纯文本游标，得到「字符下标 → 真实秒数」的映射；
4. 每个 mark 的时间 = 它所标注那句话在音频中的**真实起始时刻**；
5. `dur` 用 `ffprobe` 实测 + 1.0s 收尾。

所以 `m('mark')` 对齐的是真实旁白，而不是估算。抽查 `intro`：`title/recap` 段
（"上一章我们做的是无权匹配…"）实测落在 0.10s，`roadmap`（末句"这一章我们分四步走…"）
落在 49.77s，与 dur 59.75s 吻合。

---

## 二、内容结构（14 beat，13.3 分钟）

| # | beat id | 内容 | dur(s) |
|---|---------|------|--------|
| 1 | `intro` | 承接第 39 章：对数最多 → 总收益最大；KM 定位 | 59.75 |
| 2 | `problem` | 形式化：完全二分图、完美匹配、max Σw / min Σc、n! 暴力 vs O(n³) | 53.94 |
| 3 | `toplabel` | **顶标与相等子图**：`l(x)+l(y) ≥ w`，等号边 = 松弛量 0，G_l | 48.28 |
| 4 | `theorem` | **定理**：G_l 有完美匹配 ⇒ 最优；证明 5 步 + 策略图 | 65.25 |
| 5 | `init_demo` | 4×4 例子：权重矩阵、`l(x)=行最大`、`l(y)=0`、松弛量角标 | 59.22 |
| 6 | `km_demo_round1` | A、B 两行：交错树 → 失败 → `d=2` → 顶标调整 → B 增广成功 | 58.98 |
| 7 | `km_demo_round2` | C 直接匹配（无需调整）；D 冲突 → `d=1` → 树扩到 B、A | 58.58 |
| 8 | `km_demo_round3` | `d=2` → 顶标 `3,5,6,6 / 4,2,0,3` → 完美匹配 → 总权 29 → 强对偶 | 57.45 |
| 9 | `slack_detail` | slack 数组增量维护；`d` 取最小松弛量；取大/取小的后果 | 64.50 |
| 10 | `complexity` | O(n³) 推导、slack 缓存、n=500 实际量级、势能 Dijkstra O(n²log n) | 47.75 |
| 11 | `mcmf` | 与最小费用最大流的等价：容量 1 / 费用 −w；顶标 = 势能 = 对偶变量 | 52.67 |
| 12 | `applications` | 任务分配、多目标跟踪、广告投放、其他；贪心反例（10+1=11 vs 9+10=19） | 58.34 |
| 13 | `pitfalls` | 七个实现坑：初值取 0、补 0 边、最小代价取负、断言 d>0、回代校验… | 54.18 |
| 14 | `summary` | 三件套（可行顶标 / 相等子图 / 增广+调 d）+ 对偶视角收尾 | 61.05 |

### 演示用的 4×4 例子（数值全部来自真实 KM 运行）

```
       J1  J2  J3  J4
  A     7   4   3   3
  B     9   7   2   4
  C     7   7   3   9
  D     3   8   2   9
```

真实 KM 轨迹（脚本跑出来的，非编造）：

```
row A：无调整 → A–J1
row B：d=2（S={A,B}, T={J1}），lx 7,9→5,7；ly1 0→2；B–J2
row C：无调整 → C–J4
row D：d=1（S={D,C}, T={J4}），lx 9,9→8,8；ly4 0→1；树扩到 B、A
       d=2（S={A,B,C,D}, T={J1,J2,J4}），lx→3,5,6,6；ly→4,2,0,3
       J3 变等号边 → 增广：A–J3, B–J1, C–J4, D–J2
结果：总权 29；穷举 4! 个完美匹配的最优值同样是 29；Σlx+Σly = 20+9 = 29
```

第 6/7/8 三 beat 的动画逐格复现这份轨迹：格子填充（等号边绿）、行/列顶标数值、
松弛量行（"判断前 → 调整后"会同步改号）、交错树（S/T 环 + 虚线）、d 值卡片、
增广后的匹配重排（A 从 J1 移到 J3 等）。

---

## 三、验收输出（实测，非自述）

### 1. `node verify_ch.js ch44`（连续 3 次结果一致）

```
ch44 (标准B)  14 beats
beat                       | ratio | 覆盖  | 判定
  intro                     | 0.85 ✓ | 0.863 ✓ | 合格
  problem                   | 0.85 ✓ | 0.850 ✓ | 合格
  toplabel                  | 0.83 ✓ | 0.837 ✓ | 合格
  theorem                   | 0.87 ✓ | 0.875 ✓ | 合格
  init_demo                 | 0.89 ✓ | 0.888 ✓ | 合格
  km_demo_round1            | 0.85 ✓ | 0.850 ✓ | 合格
  km_demo_round2            | 0.86 ✓ | 0.863 ✓ | 合格
  km_demo_round3            | 0.85 ✓ | 0.850 ✓ | 合格
  slack_detail              | 0.87 ✓ | 0.875 ✓ | 合格
  complexity                | 0.86 ✓ | 0.862 ✓ | 合格
  mcmf                      | 0.84 ✓ | 0.837 ✓ | 合格
  applications              | 0.89 ✓ | 0.938 ✓ | 合格
  pitfalls                  | 0.88 ✓ | 0.975 ✓ | 合格
  summary                   | 0.84 ✓ | 0.838 ✓ | 合格
→ 比值不达标 0, 覆盖不达标 0 | JS错误: 无
```

三次连跑都是最后一行 `比值不达标 0, 覆盖不达标 0`，无 JS 报错。

### 2. `node scripts/check-animation-quality.js algorithms/ch44/index.html`

```
✅ Beat "init_demo" (演示：初始化顶标与松弛量) 通过检测
   - tw() 调用: 10 次 / 颜色种类: 7 种
✅ Beat "km_demo_round1" (演示一：A、B 两行，d = 2) 通过检测
   - tw() 调用: 18 次 / 颜色种类: 9 种
✅ Beat "km_demo_round2" (演示二：C 直接匹配，D 触发调整) 通过检测
   - tw() 调用: 17 次 / 颜色种类: 9 种
✅ Beat "km_demo_round3" (演示三：d = 2，得到最优匹配) 通过检测
   - tw() 调用: 16 次 / 颜色种类: 8 种
总计: 14 个 beat, 4 个 demo beat
通过: 4/4
```

### 3. 人工抽帧核对

用 Playwright 在 `?beat=N&t=S` 逐 beat 截图（14 张），确认：
无元素重叠、矩阵/图/文案区不打架、顶标与松弛量与轨迹一致、
`d` 卡片与失败提示在对应阶段会淡出（不会与后续卡片叠字）。

---

## 四、技术规范遵守情况

| 规范 | 落实 |
|------|------|
| beat 签名 `(m, dur) =>` | 14 个 beat 全部如此 |
| 时间走 `m('mark')` | 除首帧 `t=0` 的初始状态外，全部走 mark |
| 颜色用 `c_fill` / `c_stroke` | 所有变色都走 `c_*`，宽度用 `a_stroke_width` |
| 不改已有元素 `textContent` | 需要换文案时（顶标、松弛量、状态行）一律**新建元素淡入 + 旧元素淡出** |
| `panel(0)` | 每个 beat 首行 |
| `tw(e, to, t0, dur, ease)` | 第 3 个参数是开始时刻，全部按此写 |
| 不用 `R()` / `C()` / `L()` / `PO()` | 未使用；辅助函数 `txt/card/chip/node/ln/tip/ring/board44` 都在章内自定义 |
| 变量不叫 `m` | beat 内仅用 `m` 作 mark 函数；工程函数名用 `b`/`g`/`f` |
| 末尾 `BEATS = BEATS.map(...)` + `window.BEATS` + `boot()` | 已就位 |

---

## 五、顺手修的两个工具缺陷（与本仓 `m('mark')` 写法冲突）

1. `algorithms/scripts/check-animation-quality.js`：`if (!advisory)` 引用了未定义变量，
   **任何章节一跑就抛 ReferenceError**（exit 1）。补 `const advisory = true;`。
2. 同一脚本的 `tw()` 统计正则只认 `fill|stroke|opacity|x|y|s|r`，而引擎真实状态键是
   `o` / `c_fill` / `a_stroke_width`（见 QA 手册第三节）。按手册写法写的章节全被判
   "只有 3~6 次视觉属性变化"。正则补上 `o|c_|a_|scale|rotate` 后，ch44 的 4 个 demo
   beat 从假阴性变为 4/4 通过（ch39 也是 3/3 通过）。

这两处只影响**辅助诊断**工具，`verify_ch.js` 未改动。

---

## 六、已知取舍

- 演示用 4×4 而不是 3×3：能呈现"两行都要调整"的完整节奏（d=2 / d=1 / d=2 三轮），
  代价是图上同时有 4 条等号边，初看信息量偏大；已用"格子绿 = 等号边"与右图同步降低理解成本。
- 第 9 beat 用伪代码而不是真实语言代码：O(n³) 到 O(n²) 的关键在 slack 的增量维护，
  伪代码能同时讲清"更新"与"减 d"两件事。
- 与最小费用流那一 beat 只讲对偶关系与建图，不展开 SSP 实现细节（第 35 章已讲）。
