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

---

## 十、第四、五类缺陷：字看不见（2026-12）

前九节讲的都是「动画没动」。这两节讲「动了但看不见」。

### 10.1 对比度：21 章 / 1272 处文字，WCAG 对比度 1.34

`verify_ch`（比值/覆盖/变色）和 `visual-audit`（重叠/出界/原点）**都不看颜色对比度**。实测：

| 章 | 命中 | 最差对比度 | 字色 → 底色 |
|---|---|---|---|
| ch16 | 114 | 1.34 | `#2c3e50` → `#1d2b27` |
| ch23 | 105 | 1.34 | 同上 |
| ch28 | 104 | 1.34 | 同上 |
| ch38 | 106 | 1.34 | 同上 |
| ch05 | 36 | 1.58 | `#34495e` → `#1d2b27` |

WCAG AA 对大字号要 3.0；1.34 基本等于隐形。ch12 底部那行代码、ch16 的标题和六行应用
都是这个色，截图里几乎读不出来——而这些章的三项指标当时全绿。

**工具**：`node algorithms/scripts/contrast-audit.js [chNN…] [--json]`
背景取「板底色 + 任何覆盖文字中心的 rect/circle/ellipse/polygon 填充」，取其中**最好的**对比度。

**两次校准（都是靠看图而不是信数字）**：
1. 第一版只把 `<rect>` 当背景，于是深色字写在亮色圆里（ch06 的 `n`、ch40 的 `1`）
   被报成 1.09 假阳性。加入 circle/ellipse/polygon 后这两章归零。
2. 同一批深色常量也**合法地**用作图形填充（节点底色 + 浅色字）。修复必须限定
   「该常量被用作**文字** fill 的地方」，不能全局替换。

### 10.2 同一行窄条相交：面积阈值抓不到的"糊成一片"

ch24 的 Ford-Fulkerson 演示里三个流量标签 `2/4`(395–421)、`0/3`(417–443)、`0/2`(437–463)
横向只交 4–7px，面积 92px² —— **低于既有 120px² 阈值**，工具报 0，画面上糊成 `2/10/3/2`。

修法：同一行（中心 y 差 < 35% 字高）且横向相交 ≥3px 即判缺陷。
实测全库只多出 **30 条 / 9 章**，说明正常排版里相邻文字是左右排开的、不会相交，这条规则噪声极低。

`visual-audit.js --strict` 启用该规则（定稿后转默认）。

**测过但不能用的启发式**：两段文字「水平间隙 < 30% 字高」——全库 21 条里绝大多数是
代码 token（`function` + `solveNQueens`）和公式片段，属正常排版，不能当缺陷。

---

## 十一、门禁也会骗人：本轮 6 个工具 bug

前九节在讲课程怎么错，这一节讲**尺子怎么错**。2026-12 这一轮里，我自建的五个检查器
一共被抓出 6 个 bug，**每一个都是 worker 发现的，没有一个是我想出来的**：

| # | 工具 | bug | 后果 |
|---|---|---|---|
| 1 | contrast-audit | 只认 `#rrggbb` | `mk(...,{fill:'#fff'})` 的白圈背景不可见 → 假报 1.34 |
| 2 | contrast-audit | 背景取「所有候选里**最好**的」 | 浅字压浅底、字色=底色全被放过 |
| 3 | contrast-audit | 不读 `fill-opacity` | ch42 半透明高亮条当实色 → 假报 14 条 |
| 4 | contrast-audit | 圆用外接矩形判命中 | ch21 落在深板上的蓝标签被方框角括住 → 假报 12 条 |
| 5 | tween-args | `depth` 从 0 起算 + 不跳字符串 | ch27 漏报 59/87 处 |
| 6 | tween-args | 不跳注释 | 把注释里引用的示例代码当成真缺陷 |
| 7 | 三个审计 | timings 读不到就静默用 12s | ch02 假报 24 条（全库唯一 `const TIMINGS`）|
| 8 | dead-elements | 「曾超过 0.5」阈值 + 10 点采样 | `tw(el,{o:0.5})` 与 <2s 的闪光永远算没亮过 |

**纪律**：
1. **「工具报 0」不是「真没有」的证据。** 第七类缺陷全库 89 处，第一版 tween-args 只看见 32 处。
2. 每个检查器写完都要**造一个合成样本自测**（正例命中、反例不误报都要验一遍），
   把用例固定下来。tween-args 的自测覆盖 10 种写法，才敢信它。
3. worker 说「你的工具漏报/误报」时，**默认它对**，先按它说的复现，再去争。
   这一轮 6 次都是这样。
4. 读不到基线（timings/mark/config）时**抛错**，不要猜一个默认值——
   猜出来的数会被写进报告，然后被当成事实。

---

## 十二、静默丢弃的键：写对了也可能不生效

`mk()` 只做 `setAttribute`，`T()` 只解构固定几个键。于是下面这些写法**语法上没问题、
跑起来没报错、但完全不生效**：

| 写法 | 实际情况 |
|---|---|
| `mk('rect', {..., o: 0.15})` | SVG 没有 `o` 属性 → 块 100% 实色。全库 56 处 |
| `T(p, '标题', {'font-size':48, 'text-anchor':'middle'})` | `T()` 只认 `size`/`anchor` → 渲染成 30px 左对齐。ch25 87 处 |
| `mk('circle', {x, y})` | `<circle>` 只认 `cx`/`cy` → 画在原点（ch37 石子全灭）|
| `tw(el, {text:'新值'})` / `{textContent:...}` | 引擎原本不认（现已支持）|
| `tw(el, {x1,y1,x2,y2})` 想移动一条线 | `render()` 只应用 `a_*` 与 transform → 线不动（ch19 节点悬空）|

**判断口诀**：创建期属性用 `mk`/`T` 的参数名，动画期状态用 `tw` 的 `a_*`/`c_*`/`x,y,s,r,o`。
两边不通用。写完拿工具过一遍，别靠肉眼。

---

## 十三、交付前一键验收：`ship-check.js`（2026-12）

前面十二章是一堆单点工具：`verify_ch` 管动画指标、`visual-audit` 管几何、`dead-elements`
管没露面的元素、`contrast-audit` 管字看不清、`tween-args` 管参数写反。但**交付前真正要跑
的是九件事**，其中三件（音频个数、timings 格式、目录登记）以前根本没脚本管，全靠人肉数。

`algorithms/scripts/ship-check.js` 把它们串成一次执行，逐项打印实际数值，出错时给出
行号 / beat 名 / 数值对比，末尾一行汇总。

```bash
cd ~/course
node algorithms/scripts/ship-check.js ch45                    # 单章
node algorithms/scripts/ship-check.js ch45 ch46 ch47          # 批量
node algorithms/scripts/ship-check.js ch45 --fast             # 只跑 5 个静态项（约 1.5s）
node algorithms/scripts/ship-check.js ch45 --json             # 机器可读，给 CI / worker 用
node algorithms/scripts/ship-check.js ch90 --root /tmp/xxx/root  # 在仓库外样本上跑（自测）
```

九项与对应门禁：

| # | 检查 | 判据 | 失败时会给什么 |
|---|------|------|----------------|
| 1 | 动画指标 | `verify_ch.js` 末行三项均 0、JS 错误「无」 | 不合格 beat 的 ratio/覆盖数值 |
| 2 | 视觉体检 | `visual-audit.js --strict` 五项全 0 | 命中的元素对与交叠像素 |
| 3 | 死元素 | `dead-elements.js` 0 | `<text>` 内容 + 所属 beat |
| 4 | 对比度 | `contrast-audit.js` 0 条 | 最差比值 + 字色/底色 |
| 5 | tw 参数 | `tween-args.js` 0 处 | 行号 + 写反的 t0/dur |
| 6 | 音频真实性 | mp3 个数 == `window.BEATS.length`；ffprobe 实测 vs `TIMINGS[id].dur` | 缺哪个 mp3、哪条差几秒 |
| 7 | timings 格式 | 必须是 `window.TIMINGS`，每个 beat 有 dur/marks/cues | 行号 + 是哪个 beat 缺什么 |
| 8 | 章节结构 | 末尾 `BEATS = BEATS.map(` → `window.BEATS =` → `boot()` 紧挨 | 缺哪句、在第几行 |
| 9 | 目录登记 | `algorithms/index.html` 的 units 有 `chNN/index.html` | 缺条目时给出可直接粘贴的一行 |

### [6] 音频时长为什么不是「直接差 ≤ 0.15s」

timings 的 `dur` 普遍比 mp3 实测**长一个统一 tail**（ch44 实测：14 个 beat 全部 +1.00s，
ch41/ch24 是 +0.00s）。直接拿 `|dur - 实测| ≤ 0.15` 判，会把 14 个 beat 全判错。
所以脚本先取全章 `(dur - 实测)` 的**中位数**当本章 tail，再要求每个 beat 相对该 tail
的偏差 ≤ 0.15s；同时要求 tail ∈ [-0.15, 3.0]（小于 -0.15 = 音频比 timings 还长、旁白会被切；
大于 3 = 尾部死等）。这样「少放 / 换错 / 0 字节」一定抓得到，统一 tail 不误报。

### 只会说 pass 的脚本没有价值：负样本自测

```bash
cd ~/course
node algorithms/scripts/ship-check-selftest.js ch44          # 约 60s
```

它在**仓库外**（`/tmp/ship-selftest`）复制一个真实章节当干净基线，先断言 9/9；再注入
9 类故意缺陷（删一个 mp3、换一段时长不同的音频、tw 的 t0/dur 写反、删目录登记、
`o:0` 且没 tw 的死元素、与底色同色的文字、同坐标两行字、`window.TIMINGS` 改成
`const TIMINGS`、删掉 `BEATS = BEATS.map(`），逐条断言**对应门禁确实报 fail，且失败信息
带得出 beat 名 / 行号 / 数值差**。任何一条没被抓到，自测就红。

> 这是 `tween-args.js` 那次的教训：扫描器第一版报 0 处，真值 85 处，而「报 0」被当成了
> 「真没有」。所以 `ship-check.js` 对每个子脚本都做了「解析不到汇总行 → 报 fail 并贴原始
> 输出尾部」的处理，绝不因为没找到失败字样就判过。

### 在现有 45 章上的基线（2026-12-08，`--fast` 静态 5 项）

37/45 通过静态 5 项。剩下的 8 章都是**真问题**，不是脚本误报：

| 章 | 失败项 | 实况 |
|---|---|---|
| ch20 / ch25 | [6] | `audio/zh/` 里一个 mp3 都没有（0 个 vs 12/15 个 beat）|
| ch17 | [6] | 多个 mp3 是 **0 字节**空文件 |
| ch16 / ch18 | [6] | timings 的 dur 比 mp3 实测长 8–16s，且各 beat 不一致（旁白会整段漂移）|
| ch02 | [7]/[8] | timings 写成 `const TIMINGS`（window 上没有）；且缺 `BEATS.map` 步骤 |
| ch01 | [8] | 老章遗留：`window.BEATS = BEATS` 直接挂元组数组，没有 map 转对象 |
| ch45 | [9] | 未登记到 `algorithms/index.html` 的 units（目录页点不进这一章）|

ch01/ch02 的 [8] 是 38 章返工之前的老写法：引擎能容忍，但**新章一律按九项全绿要求**。

### 交付动作顺序（更新第七章）

1. 写完一个 beat 就 `node algorithms/scripts/ship-check.js chNN --fast`（秒级，先保静态）
2. 整章完成 → 完整 9 项跑一遍，全绿
3. 改动过任何门禁脚本 → `node algorithms/scripts/ship-check-selftest.js` 必须绿
4. 贴交付报告时把 `ship-check` 的末尾汇总行一起贴上（`chNN: 9/9 通过`）

---

## 十三、课程设计文档（DESIGN.md）是交付物，不是可选项

**2026-12-08 起：每章必须同时交 `DESIGN.md`，缺它不算交付。**

理由很直接：内容做完之后，唯一能让**没有参与制作的人**快速判断
「这一章讲了什么、每个 beat 为什么这么切、动画的意图是什么」的东西，就是这份文档。
只有 `index.html` 的话，验收方只能看到「动画在动」，判断不了「该动的地方动对了没有」。

### 必须包含的六节

| 节 | 内容 | 为什么验收要看 |
|---|---|---|
| 章节概览 | beat 数 / 总时长 / marks 总数 / 音频来源 | 一眼判断规模是否合理 |
| 时间轴约定 | mark 怎么来的（WordBoundary 还是估算）、有哪些坑 | 声画同步的可信度 |
| Beat 结构 | 表格：`id` / 标题 / 时长 / mark 数 | 与实际 `TIMINGS` 对账 |
| 核心动画 | 挑一个最关键的 beat 展开：图形结构、动画要素、规格 | 判断「重点有没有讲透」 |
| 各 beat 内容要点 | 每 beat 讲什么 + 画面重点 | 判断教学顺序是否合理 |
| 已知问题 | 修过什么、还有什么没做、哪些是刻意取舍 | 区分「缺陷」与「设计」 |

### 三条硬性要求

1. **数字必须来自文件，不许凭印象写。** beat 数、时长、mark 数一律从
   `window.BEATS` / `window.TIMINGS` 读取或解析得出；写不清楚的就写「未记录」。
2. **区分「缺陷」和「取舍」。** 比如 ch43 的删除只给结论不展开动画——那是**取舍**，
   必须写在「已知问题」里说明理由，否则验收方会当成漏做。
3. **核心动画那一节要写到能被复现的程度**：图形怎么画、用哪些辅助函数、
   每个 mark 对应什么画面动作。只写「演示了插入过程」等于没写。

### 验收侧怎么用

- `algorithms/scripts/ship-check.js` 会检查 `DESIGN.md` 存在，且**文档里的 beat 数、总时长
  与 `window.TIMINGS` 实测一致**（容差 1%）。
- 文档与实际不符 = 不合格。文档写「13 个 beat」，实际 14 个，就是在骗验收方。
- 已有模板：`algorithms/DESIGN_TEMPLATE.md`；样板章：`algorithms/ch43/DESIGN.md`。

---

## 十四、第七类缺陷：演示算错（五道门禁全抓不到，2026-12-09）

前面六类（重叠 / 对比度 / 死元素 / 补间参数 / 卡片外的元素 / 静默丢弃的键）都是**形式**缺陷：
元素在不在、看得见看不见、动不动。**「屏幕上那个数字对不对」不在它们的射程内。**

这一轮六章各暴露一处，全部是「画面/旁白讲的东西与真实数据不符」：

| 章 | beat | 修前屏上/旁白 | 真值 | 为什么门禁抓不到 |
|---|---|---|---|---|
| ch05 | `demo_middle` `demo_end` | D=**7**（旁白念「2 加 5 等于 7」），E=**9** | D=8（A-C-B-D=2+1+5）、E=10（8+2）、F 14→13 | 数字变了、动画在动、无重叠 |
| ch07 | `kruskal-demo` | 选中 **B–C(8)**：成环且 **G 点孤立** | 应为 A-D5 C-E5 D-F6 A-B7 B-E7 **E-G8** | 两棵树总权都是 38 |
| ch08 | `demo_iteration` | 「B→D 跳过（B 还是无穷）」「**3 个**节点被更新」 | B 已是 4 → D=7；被更新的是 **5 个** | 最终距离一模一样，只是中间态和结论错了 |
| ch09 | `demo_k0` `demo_k1` `demo_k2` | 矩阵按**无向图**算：`d[B][D]=11`、`d[C][D]=11` | 有向图：`d[B][D]=3`、`d[C][D]=∞` | 格子照样翻色、矩阵照样"收敛" |
| ch11 | `demo` | 「查 20」只演示 **3** 次比较 | **4** 次（mid=5→2→3→4） | 指针确实在动，区间确实在缩 |
| ch12 | `heap-sort-demo` | 第 3 次提取**只改颜色不改值**（根上还是 5，索引 4 还是 1，却都标"已排序"） | 5 应换到索引 4 | 颜色确实在变 |

### 两个新脚本（都只读，不改课程）

```bash
# 1) 把「这道题的真值」独立算一遍（读各章 index.html 里的数据结构，不信演示逻辑）
node algorithms/scripts/demo-truth.js               # 六章
node algorithms/scripts/demo-truth.js ch07 ch11

# 2) 把「屏幕上真正显示的数字」按时间点读回来，与真值逐项对账（Playwright）
node algorithms/scripts/demo-screen-check.js        # 六章，当前 79 项断言
node algorithms/scripts/demo-screen-check.js --verbose

# 3) 随手看某一刻画面（调试用）
node algorithms/scripts/beat-dump.js ch07 kruskal-demo 9.6 --edges
```

`demo-truth.js` 会**自己实现**一遍 Kruskal / Dijkstra / Bellman-Ford / Floyd-Warshall / 二分 / 堆排序，
从 `index.html` 里抠出节点、边、数组字面量当输入，然后把演示代码声明的每个数字逐个比一遍。
`demo-screen-check.js` 则把 `P.i/P.t` 定到某个 mark，`evalTo(t)` 之后读 `<text>`，
再与 `demo-truth.js` 同一套真值比对——**「代码里的数」和「屏上的数」都要对**。

### 一条纪律：先算，再改

本轮最省事的错误是「看着代码觉得对就改」。正确顺序是：

1. 把该 beat 的**数据**（边集 / 数组 / 目标）从源码抠出来；
2. 用一个**独立实现**算出每一步的真值（别复用演示代码，它可能就错在这里）；
3. 把屏上读数与真值列成表，逐项标 ✗；
4. 只改**展示逻辑**，不改题目数据（数据本身错除外）；
5. 改完再跑一遍第 2、3 步，并留下断言（本轮的断言就是 `demo-screen-check.js`）。

### 改旁白就会动时间轴：用 `resynth_beat.py` 只重做被点名的 beat

`audio_generator.py chNN` 会把整章重新合成，**所有 beat 的时长都可能漂移**，
而各章动画里大量 `tw` 时间点是照着当时的时长手调的——一动就是几十处错位。改一句旁白时用：

```bash
python3 algorithms/scripts/resynth_beat.py ch05 demo_middle demo_end            # 只重做这两个
python3 algorithms/scripts/resynth_beat.py ch05 demo_middle --reuse            # 缓存命中时不走网络
```

它做三件 `audio_generator.py` 不做的事：只碰点名的 beat；**沿用本章自己的 tail 约定**
（先算全章 `dur − mp3` 的中位数，ch05 是 0、ch45 是 1.0 —— 混用会被门禁 [6] 当场抓出来）；
保留其他 beat 的 `dur/marks/cues` 原样。

### 改完旁白，动画必须跟着 mark 走

ch11 的 `demo` 修前是 159 个硬编码 `t0`，这一轮补了一轮比较（旁白变长 20 s），
如果还是硬编码，就要手改十几处。改成 `for (const r of rounds)` + `m('s1'|'s2'|…)` 之后，
**旁白改了、mark 平移了，画面一处都不用动**。同理 ch07 `kruskal-demo` 现在用真并查集，
7 次考察就结束，不再需要 `Math.min(t, dur−1.2)` 这类抢救。

## 十五、页面静默死亡时，静态门禁会集体「通过」（2026-12-12）

写 ch48 时，我在章节顶部定义了 `function slot(...)` 当数组格子的 helper。引擎里已有同名全局，
于是整段内联脚本在**加载阶段**就抛 `Identifier 'slot' has already been declared`，`window.BEATS` 为空，
`boot()` 从未执行。

`ship-check.js` 的判定是这样的：

| 门禁 | 正常耗时 | 页面死亡时 | 结果 |
|---|---|---|---|
| `verify_ch` | 3–5s | 4.7s | **✗ 抓到**（`window.BEATS 为空`） |
| `visual-audit --strict` | 11–12s | **2.0s** | ✓ 通过（没有元素可查） |
| `dead-elements` | 11–12s | **1.9s** | ✓ 通过（没有元素可查） |
| `contrast-audit` | 11–13s | **1.9s** | ✓ 通过（没有元素可查） |

结论：**「全部通过」可能是「什么都没查」**。

三条纪律：

1. **门禁跑得异常快就是可疑信号。** 同一台机器、同一个脚本，耗时掉到平时的 1/5，
   先怀疑页面没起来，而不是「这次代码特别干净」。
2. **新 helper 命名前先 `grep` 引擎全局。** 引擎导出的名字有 `mk / put / G / T / tw / panel / boot / uiW`
   等，且历史上还在长。撞名的报错只在浏览器 console 里，`node --check` **查不出来**——
   语法是对的，是运行时作用域冲突。
3. **抓页面是否活着，只认 `window.BEATS.length`。** 一条命令：
   ```bash
   node -e "const{chromium}=require('playwright');(async()=>{const b=await chromium.launch();
   const p=await b.newPage();p.on('pageerror',e=>console.log('PAGEERROR:',e.message));
   await p.goto('file:///绝对路径/index.html');await p.waitForTimeout(1200);
   console.log(await p.evaluate(()=>({beats:(window.BEATS||[]).length})));await b.close()})()"
   ```
   `beats: 0` 或任何 `PAGEERROR` → 后面的门禁结果全部作废。

同批还踩到一个**语义错**（不是渲染错）：`direct` beat 把键 3 画在下标 2 的格子里。
直接寻址的定义就是「下标 == 键」，画到下标 2 上等于把这节讲反了。
`visual-audit` / `contrast-audit` / `dead-elements` / `verify_ch` 全都只看「有没有、在哪、看不看得见」，
**没有一道门禁检查「画的东西符不符合定义」**。这类错只靠人看截图 —— 所以每章至少要看 6–8 张关键帧。

## 十六、几何图与说明卡片抢画幅：「不重叠」不等于「没被压」（2026-12-12）

写 ch52 时，三个几何 beat（`geometry` / `vertex` / `simplex`）共用了一套坐标映射 `OX=420, OY=700, SC=100`。
结果 x 轴正好落在 y=700，被「可行域空 → 无解」那张说明卡整条盖住，两个顶点标签 `(0,0)` `(4,0)` 一起被埋。

`visual-audit --strict` 报 **OVERLAP 0**，因为：

- 卡片之间不重叠 ✓
- 图形元素之间不重叠 ✓
- **卡片盖在图形上，但两者都不是"同行窄条相交"那种判据能识别的情形**

同一类问题在本会话还出现在 `vertex`（把卡片下移后压掉了 `f=0` / `f=4` 两个标签）和 `fft`（公式卡压住叶节点卡片下沿）。

三条纪律：

1. **一个 beat 里同时有「大图形 + 若干说明卡」时，先算留白预算再画。**
   按画幅 900 高度倒推：卡片高度 h、间距 ≥ 24、卡片总高 = n·h + (n-1)·24，
   图形的最大 y 必须 ≤ 900 − 卡片总高 − 24。**不要先画图再找地方塞卡片。**
2. **不同 beat 的几何图各用一套 `frame(ox, oy, sc)`，不要抽成全局常量。**
   全局常量会让"改一个 beat 的布局"顺手毁掉另一个 beat —— 本章三个 beat 的可用高度分别是 440 / 296 / 320。
3. **截图上逐条核对"每个标签都能看到"。** 元素数量对、对比度达标、不重叠，都不代表你想要的标签没被盖住。
   `visual-audit` 查的是几何关系，不是视觉优先级。

配套的一条（同一轮踩到）：**箭头必须落在它所代表的那条线上**。
`simplex` 的箭头首版写成 `(3.6,0.85) → (2.35,2.72)`，而约束是 `3x+2y=12`：`3×3.6+2×0.85 = 12.5 ≠ 12`。
箭头偏出约束边，「沿边移动」这句话就不成立。**所有几何点在画之前先代进约束方程验一遍。**

## 十七、四个门禁全绿，但按了播放没有画面（2026-12-12）

ch52 上线后用户反馈「没有画面」。查下来：

顶层写了 `function frame(ox, oy, sc)` 当坐标映射的函数名。引擎里也有一个 `function frame(now)`，
它是 `requestAnimationFrame` 的回调、整条播放时钟的驱动器。函数声明在全局作用域互相覆盖，
于是 `boot()` 末尾的 `requestAnimationFrame(frame)` **排进去的是算坐标那个函数**：
执行一次、算几个数、返回，从此再也不重排。`step()` 一次都不再被调用，`P.t` 永远停在 0。

而 `t = 0` 时，任何 beat 的元素都还没到出现时刻 —— **舞台上本来就是空的**。
所以用户看到的是一片空白，且：封面正常、`window.BEATS` 正常、控制台**零报错**。

### 为什么四道浏览器门禁全都没抓到

`verify_ch` / `visual-audit` / `dead-elements` / `contrast-audit` 的统一做法是：

```js
P.playing = false; P.i = idx; P.t = 0; runBeat(idx);
P.t = dur * pct / 100; evalTo(P.t);
```

**它们自己设 `P.t`、自己调 `evalTo`，完全绕过播放时钟。** 时钟死不死，它们看不见。

### 新门禁：`play-smoke.js`（ship-check 第 11 项）

```bash
node algorithms/scripts/play-smoke.js ch52 [ch53 ...]
```

两件事，缺一不可：

1. **不点播放，先数 `step` 调用次数**：包装 `step` 记数，0.6 秒内少于 10 次即判定「时钟循环没在跑」。
   这一步能抓住「rAF 循环一开始就没起来」，比只测播放更早。
2. **真的点一次 `#coverGo`，等 3.5 秒**：断言 `P.playing === true`、`P.t ≥ 2.5`、舞台可见元素 ≥ 3。
   三个断言分别对应「没开始」「时钟不走」「走了但什么都没画」。

全库 52 章复跑：52/52 通过（ch52 修复后）。

### 三条纪律

1. **给引擎的全局名让路。** 已知被撞过三次：`slot`（ch48，抛错）、`R`（ch49，抛错）、`frame`（ch52，**静默覆盖**）。
   新 helper 命名前先 `grep -n "^function \|^const \|^let " lib/engine.js`，或干脆全部加个人前缀。
   **会抛错的撞名还算幸运，静默覆盖才致命。**
2. **「门禁全绿」不等于「作品能用」。** 前面十七节反复出现同一件事：门禁只测它被写来测的那件事。
   每加一类门禁，都要问一句「它是不是又绕过了某个真实路径」。播放时钟就是被绕过的那条。
3. **用户说「没有画面」时，第一件事是本地真的按一次播放**，而不是重跑那四个门禁 ——
   它们会告诉你「一切正常」，那是它们能说的全部。
