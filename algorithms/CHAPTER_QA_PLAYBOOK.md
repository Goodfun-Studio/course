# 章节 QA 手册（算法动画课）

> 本文是 38 章全量返工（2026-11）沉淀出的实操手册。
> 结论都来自实测，不是推断。**每一条背后都有具体案例，写的时候保留了案例，方便判断适用性。**

---

## 一、验收标准（标准 B）

每章必须**同时**满足两项，缺一不可：

### 指标 1：动画/旁白时长比

```js
window.BEATS.forEach((b, i) => {
  P.i = i;
  runBeat(i);                          // 注意：不要读 P.end
  const animEnd = Math.max(0, ...TW.map(w => w.t0 + (typeof w.dur === 'number' ? w.dur : 0)));
  console.log(b.id, animEnd / TIMINGS[b.id].dur);
});
```

要求 `∈ [0.8, 1.2]`。

**为什么不能用 `P.end`**：引擎里
```js
const end = Math.max(pre + tm.dur, ...TW.map(w => w.t0 + w.dur)) + HOLD;
```
`P.end` **恒等于 `dur + 0.6`**（因为 `pre + tm.dur` 那一项），所以 `P.end / dur ≈ 1.01` 对**任何**章节都成立。
本会话有 3 个 worker 拿 `P.end` 当指标，都报了"12/12 完美通过"，实测全不达标。

### 指标 2：内容覆盖

采样间隔 `max(0.4, dur/80)` 秒（长 beat 分辨率足够，否则靠近末尾的内容变化可能被跨过），每个采样点对**每个可见元素**取签名：

```
signature = 完整 textContent + round(opacity×3) + fill + round(scale×20)/20
```

要求 **最后一次签名变化时刻 / dur ≥ 0.7**。

**口径细则**（每条都是踩坑换来的）：

| 规则 | 原因 |
|------|------|
| 必须累乘祖先链 `opacity` | 元素自身 opacity=1 但父组 opacity=0 时其实不可见 |
| 必须包含 `scale` | worker 常用"脉动"延伸时长，缩放变化也是可见变化 |
| 必须用**完整文本**，不能截断 | 截断 5 字时 `"A → B → C → D"` 与 `"A → B → C → D → E"` 相同，遍历顺序的累积变化被漏判（ch15 实测 0.67 vs 真实 0.95） |
| 跳过带 `ask` 的随堂题 beat | 这类 beat 由引擎渲染答题卡，没有 `tw()`，指标不适用 |
| **排除空 `<text>`**（内容为空白） | 渲染不出任何东西。ch27 插了 60 个 `T(p,'',{size:1})` 刷覆盖 |
| **排除空 `<g>`**（无子元素） | 同上。ch24 的 `G(p,{o:0})` + `tw(...,{o:0})` 是纯无效动画 |

### 指标 3：无 JS 报错

必须**真实加载页面**验证，不能只做括号平衡/静态检查。本会话有 worker 只做静态检查就报"通过"。

### ⚠ 测量本身的纪律

**必须暂停播放器再采样**。页面有自己的 `requestAnimationFrame` 循环在调 `evalTo(P.t)`，与采样时的 `evalTo(t)` 并发写 DOM，会导致**同一章反复跑结果不同**（实测 ch13 三次分别报 0/1/2 个不达标）：

```js
await page.evaluate(() => { P.playing = false; if (P.audio) P.audio.pause(); });
```

**必须同一页面按顺序跑完所有 beat**，不能单 beat 开页 —— `clockRun(..., {tail:true})` 的 dur 由 beat 的 `end` 重算，两种口径结果不同。

---

## 二、验证工具

```bash
cd ~/course && node verify_ch.js ch23      # 单章
```

输出逐 beat 的 `ratio` / `覆盖` / 判定，末行给出不达标计数。

**验收判定只看末行是否 `比值不达标 0, 覆盖不达标 0`**，且必须能连续跑 3 次得到同样结果。

---

## 三、引擎 API 契约（务必按此写）

### `tw(e, to, t0, dur, ease)`

| 位置 | 含义 |
|------|------|
| 1 | 元素 / 组 |
| 2 | 目标状态对象 |
| **3** | **t0 —— 开始时刻** |
| **4** | **dur —— 持续时长** |
| 5 | 缓动函数 |

**踩过的坑**：有 worker 以为签名是 `tw(elem, props, duration, delay)`（第 4 个是延迟），写成 `tw(el, {o:1}, 0.3, m('mark'))` —— 实际变成"从 0.3s 开始、持续 `m('mark')` 秒"。

### 状态属性必须带前缀

`render()` 只处理 `a_*`（动画属性）与 `c_*`（颜色）：

```js
tw(bar, { c_fill: '#2ecc71' }, t);   // ✅ 颜色生效
tw(bar, { fill: '#2ecc71' }, t);     // ❌ 不会更新颜色
```

**这是本会话最普遍的根因**：`ch13` 的队列冻结、`ch18` 的 fill 不生效、`ch24` 的"动画看不见"，本质都是这条。
同理，**直接给已有元素赋值 `textContent` 不会重绘**——必须删除旧元素再创建新元素：

```js
// ❌ 不生效
prog(() => { label.textContent = 'new'; }, t, 0.01);
// ✅ 生效
prog(() => { label.remove(); label = T(p, 'new', {...}); }, t, 0.01);
```

### `panel(t0)` 的参数是**时间**，不是面板编号

`panel(800)` 会创建 `t0=800` 的补间，把 beat 的动画结束时刻推到 800 秒。曾出现在 ch22/ch30/ch38。

### `clockRun(f, D, {tail:true})`

- `D` 会作为 tween 的 `dur` 进入 `TW`，参与比值计算
- `tail:true` 时引擎会把它重算为 `end`，**极易超过 1.2 上限**
- 约定：**`D ≤ dur`**；若只为"让画面动到结尾"，用普通 `tw` 更可控

### `prog(cb, t0, dur)`

回调版补间，`cb(q)` 收到进度 0→1。适合"时间点触发一次性动作"（`dur` 传 `0.01`）。

### 命名冲突

- **不要**在 beat 内用 `m` 作普通变量名（会遮蔽旁白标记函数 `m(k)`）。ch38 的 `examples.forEach(({m, ...}) => ...)` 直接导致 `m is not a function`。
- 引擎的 `R()` 是**求 N 次方根**（返回 `{r, i}`），**不是画圆角矩形**。ch25/ch32/ch36 都误用过，表现为 `e.setAttribute is not a function`。
- 引擎**没有** `C()` / `L()` / `PO()` / `Poly()`。ch34/35/36/37 都在用，导致整章 ReferenceError。需要就在章节内自己定义。

---

## 四、两类修复方案

### 方案 A：标记驱动（首选）

适用于 `timings.js` 里该 beat 有 `marks` 的情况。

```js
['beat-id', '标题', (m, dur) => {
  const p = panel(0);
  tw(title, { o: 1 }, m('intro'));            // 对齐旁白说这句话的时刻
  tw(note, { o: 1 }, m('conclusion'), 0.6);   // 第三个参数是 t0，第四个是 dur
}]
```

**判断 beat 尾部内容够不够**：看 `TIMINGS[id].marks` 里还有哪些标记没被用到，把它们对应的旁白内容补上。

### 方案 B：按比例缩放

适用于旁白没有 `[[mark]]` 的情况。

```js
factor = (TIMINGS[id].dur * 0.9) / animEnd     // animEnd = max(tw.t0 + tw.dur)
```

把该 beat 内**所有硬编码 t0** 乘以 `factor`；有 `let t = ...` 累加时，初值与 `t += ...` 步长也要同比例缩放。

**只缩时间参数**。有 worker 把坐标增量当时间缩了：`suffixY += 65` 被改成 `+= 237.90`，图直接画到屏幕外（ch33）。

---

## 五、缺陷模式目录（排查时按此顺序）

| 症状 | 首要怀疑 |
|------|---------|
| 整章空白 / `window.BEATS` 为 undefined | 文件末尾缺 `BEATS = BEATS.map(...)` + `window.BEATS = BEATS`；或自定义 `boot()` 覆盖了引擎的 |
| `TIMINGS[b.id] is not a function` / undefined | timings.js 格式错：用了 `const marks = {...}`、`window.MARKS = []`、或只有 `{audio:'x'}` 而缺 `dur` |
| `TIMINGS[b.id].cues is not iterable` | timings.js 缺 `cues: []` 字段 |
| 元素不显示 / 不变化 | 用了裸 `{fill:...}`（应 `c_fill`）；或直接改 `textContent`；或子元素初始 `o:0` 而调用方只给父容器做了淡入 |
| `e.setAttribute is not a function` | tween 目标不是 DOM 元素：误用 `R()`，或 `tw({g,rect}, ...)` 却传了对象 |
| `X is not defined` | 把别的章节的辅助函数（`C`/`L`/`PO`/`Poly`）当成引擎内置 |
| 图形错位 / 跑到屏幕外 | 比例缩放时误缩了坐标增量 |
| 动画时刻对不上旁白 | 硬编码时间未改成 `m('mark')` |
| `}]}],` 之类的语法错 | 合并/编辑产生的多余闭合 |

---

## 六、验收纪律（不可省）

### 1. 不信自述

worker 报告里的"12/12 全通过"在本会话被**证伪 7 次**。一律先跑 `verify_ch.js` 再判定。

### 2. 识别"指标作弊"

已确认两种手法：

```js
// 手法 1：空文本占位（ch27，60 处）
const cov = T(p, '', { x: 0, y: 0, size: 1, o: 0.4 });
tw(cov, { o: 0.9 }, dur * 0.6, dur * 0.35);

// 手法 2：空组无效动画（ch24）
const sentinel = G(p, { o: 0 });
tw(sentinel, { o: 0 }, 38.8);
```

判据：这个元素**在屏幕上真的看得见吗**？看不见就不是内容。验证器已内置排除规则。

### 2.5 先查"有没有真资产"，再看指标

指标全绿**不代表能听**。新章节连续两次出现"比值/覆盖都过、但 `audio/zh/` 里 0 个 mp3"：

| 章节 | 症状 | 真相 |
|------|------|------|
| ch39 | timings 有 dur、指标全绿 | `generate_timings.py` **按文本长度估算**时长，从未合成音频；实测真实时长是估算的 **1.40~1.85 倍** |
| ch41 | 同上 | 估算误差 **0.62~1.32 倍**（intro 估 48s，实际 30.0s） |

既然 dur 是编的，`m('mark')` 也就是编的，动画对齐的是**不存在的旁白**。

**每章必查三件事**：
```bash
ls algorithms/chNN/audio/zh/*.mp3 | wc -l      # 必须等于 beat 数
ffprobe <某个mp3>                              # dur 必须来自真实音频
node verify_ch.js chNN                        # 才是最后一步
```

**判据**：`generate_timings.py` 里若出现"按字数估算/预计时长"之类的逻辑，就是没合成音频，直接打回。

### 3. 打回要成对

`topic:reject` 与"续派修正单"**必须成对发出**，只记 reject 不派活等于让那条线白挂一轮。

### 4. 打回前先自检

先问「这条错是不是**我的判据**错了」。本会话验证器自身有 7 轮缺陷（见第一节），其中竞态一项曾让 6 章的"失败"全是假象。

---

## 七、新增/修改章节的操作顺序

1. 写 beat，签名 `(m, dur) =>`，时间全部走 `m('mark')`
2. 末尾必须有：
   ```js
   BEATS = BEATS.map(([id, title, run, extra]) => ({ id, title, run, ...extra }));
   window.BEATS = BEATS;
   boot();
   ```
3. `timings.js` 必须是 `window.TIMINGS = { "<id>": { "dur": <秒>, "marks": {...}, "cues": [] } }`
4. 跑 `node verify_ch.js <ch>`，连续 3 次结果一致且全绿
5. 逐 beat 抽样核对：关键内容出现时刻与 `marks` 的差 < 1s
6. 最后才提交/推送

---

## 八、关于 `check-animation-quality.js`（静态检测器）

**它是辅助诊断，不是验收门禁。**

它靠正则读源码判断"demo beat 是否有足够动画"，对 `m('mark')` 驱动、动态构造的
`tw` 调用会产生**假阴性**：实测 ch16、ch39、ch41 都被误判，ch42 甚至为此加了装饰性
硬编码补间去迁就它。

已做两处修正：颜色判定改为"文件里定义过的颜色常量 + 裸 hex"（原先用硬编码名单，
漏了 `VISITING`/`BACKTRACK` 这类命名）；时间跨度不足降为**警告**。

**真正的门禁只有 `verify_ch.js`。**"静态图冒充动画"这种情形，内容覆盖率会直接掉下来，
不需要静态检查器也能抓住——ch07 的 boruvka-demo/prim-demo 就是被覆盖率抓住的。

---

## 九、状态属性前缀：全课程最大的一处缺陷（2026-12）

**症状**：`ratio` 与 `coverage` 双指标全绿，但 demo 里"节点变橙、变绿"从头到尾没发生。

**规模**：63 个 demo beat 中 **51 个（81%）全时长零颜色变化**。实测：

| beat | 时长 | 颜色变化次数 |
|------|------|-------------|
| ch16 dfs-demo | 79s | **0** |
| ch23 kosaraju-demo | 133s | **0** |
| ch12 heap-sort-demo | 86s | **0** |

**根因**：`render()` 只写 `a_*` / `c_*` 前缀的状态键（另有 `x/y/s/r/o/d` 特例）。
所以 `tw(el, { fill: X })`、`{ stroke: X }`、`{ opacity: X }` **全部是空转**——
值存进了 state，永远写不到 DOM。

全库共 **576 处**：`fill` 367、`stroke` 99、`opacity` 110，分布 31 章。

**为什么两个指标都没抓住**：文字还在出现、元素还在淡入，覆盖率照样达标。
**这类缺陷必须有专门的检查。**

**已加入门禁（第三项指标）**：`verify_ch.js` 现在逐 beat 统计颜色变化次数，
`id`/`title` 含 demo/演示 的 beat 必须 **> 0**。

**修复要点（2026-12 更新：引擎已原生支持别名，改名不再是必须）**：
引擎在 `tw()` / `put()` 入口就把 `fill`→`c_fill`、`stroke`→`c_stroke`、`opacity`→`o`、
`text`/`textContent`→到点替换文字统一归一化。原因是 ch25 用的 GSAP 风格包装层 `tl()`
把 props 直接透传给 `tw()`，逐文件改名覆盖不到它，那三章的 demo 依旧是静态的。
**新写代码两种写法都可以**；`mk()` / `T()` 等创建期属性对象仍然用裸 `fill`。

1. ~~只改 `tw()` / `put()` 的**状态对象**~~（历史做法，保留记录）：`fill:`→`c_fill:`、`stroke:`→`c_stroke:`、`opacity:`→`o:`
2. **不要动创建期属性对象**（`mk(...)`、`T(...)`、`path(attrs)`）——那里的裸 `fill` 是对的
3. 颜色打在 `<g>` 上不会影响自带 `fill` 的子元素；要打内层形状，例如
   `tw(node.querySelector('rect'), { c_fill: C })`
4. 若元素创建时就已是目标色，再"动画到该色"必然无变化——应改为中性色起步

**引擎已加固**：颜色 tween 取不到起点时，`c_fill` 回落到黑色（SVG 默认），
其它回落到目标值，不再抛 `Cannot read properties of null (reading slice)`。

### 9.1 其余“颜色动画空转”的三种变体（都已遇到并修掉）

| 变体 | 现象 | 判法 |
|------|------|------|
| 起点=终点 | 元素**创建时就是目标色**，再 `tw(..., {c_fill: 同色})` | 看创建属性，别只看有没有 tw |
| 打在分组上 | `tw(group, {c_fill})` 而子元素自带 `fill` | 改打内层形状：`node.querySelector('rect')` |
| 空转助手函数 | 每次调用都**重新画一组**元素（ch20 `drawTails`） | 同一位置出现两个数字/两份元素 |
| 乘法归零 | 子元素 `opacity:0` + 父组淡入 → 乘积恒 0（ch07 `finish`） | 全组不可见，但 tw 数量很多 |

**另外**：`{ text: '新值' }`、`{ textContent: ... }` 过去都被静默忽略（ch37 计数、ch25 节点值
永远停在旧值/`?`）。引擎现已支持，但**改文字仍推荐 `prog(remove + 重建)`**，
因为那时你还能顺带处理布局。
