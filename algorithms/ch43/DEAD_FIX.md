# ch43 · 修掉「建了但从未显示」的元素

> 判据工具：`node algorithms/scripts/dead-elements.js ch43`
> 每 beat 采 10 个时刻；报「仍在 DOM、可见内容非空、但从未有哪一刻有效 opacity > 0.5」的元素。
> **修复前 5 → 修复后 0**（本轮合计 12 章：33 → 0）

五处三种成因：

1. **三枚光圈（`<circle>`）**：`ring()` 造的是「指认这个节点」的光圈，但都只活 1~2 秒。
2. **两行「同一位置换话」的文字**：`insert-overview` 的 ③ 状态行、`insert-demo` 的单行说明，
   原来都是「新建一枚 + 上一枚淡出」，每枚 3~6 秒。

## 逐条

| beat | 元素 | 为什么从没显示 | 怎么修 |
|---|---|---|---|
| `properties` | `<circle>` ring15（围绕红色节点 15） | 只在 p4 后 2.2 秒；采样在 31.71 / 36.99，窗口 32.08–34.28 落在两点之间 | 光圈留到下一小节标记 `m('p5')` —— 旁白讲完「红节点不能连排」回头看，指认还在（ring30 同理改成留到 `m('p3')`） |
| `rotation` | `<circle>` ringY（第三步指认 y） | 32.09 亮、36.93 就被整批淡出；采样点 37.55 差 0.6 秒 | 让光圈**跟着 y 一起升上去**（`tw(ringY, { x: 560, y: 220 }, mv, .95, io)`），退场推到 `mv+1.4` —— 原来光圈留在旧位置会套住升上来的 γ，等于指错节点 |
| `case2-zigzag` | `<circle>` ringP（第一步指认 P） | sr+1.3 就灭（1.3 秒）；采样点 41.70 在窗口外 | 光圈跟着 P 左旋到 (380,462)，退场改到「拉直成左-左」前 0.2 秒（`m('after-rotate')-0.2`） |
| `insert-overview` | `<text>`「✓ 父亲黑 → 免修」 | 三枚状态行（染红/父亲黑/红红相邻）互相淡出淡入，每枚 3~4 秒 | 改成一个 `lineMark` 换文字 + 换颜色（RED → GOOD → BAD），③ 这一行从头到尾连续 |
| `insert-demo` | `<text>`「25 < 30 → 挂在 30 的左边」 | 七句单行说明各自新建再退场（每句 6 秒左右），本 beat 93.8 秒 | 改成一个 `cap` 换文字，七句连续 —— 也顺手消掉了「旧的没退、新的又来」这类叠字风险 |

### 为什么光圈要「跟节点一起动」

`ring()` 画的是绝对坐标上的一个圈，不含节点本身。原来它亮 1~2 秒就灭，灭的时候节点还没动，
所以看不出问题；一旦要它活得更久，就必须处理「节点走了、圈留在原地」：
`rotation` 里 y 从 (800,370) 升到 (560,220)，圈不跟过去就会正好套住升上来的 γ；
`case2-zigzag` 里 P 从 (500,322) 旋到 (380,462)。两处都补了同一条位移补间（与节点同 t0、同 dur、同 ease）。

### 边界

上一轮刚给 `properties`/`rotation` 做过对比度与压字修复（commit `0446cb2`/`0fbeb05`），
这次只动光圈的退场时刻与两条文字的写法，`rb()`/`nil()`/`card()`/`logRow()` 的布局与配色未改。

## 门禁（四项，原文）

```
$ node algorithms/scripts/dead-elements.js ch43
ch43  ✓  从未显示的元素   0  涉及 beat 0

$ node algorithms/scripts/visual-audit.js --strict ch43
ch43  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

$ node algorithms/scripts/contrast-audit.js ch43
对比度 <2 的章节: 0/1

$ node verify_ch.js ch43
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

全部 12 章的一次性自检记录：`algorithms/audit/deadfix-gates.txt`

## 截图

| 文件 | 看什么 |
|---|---|
| `ch43/screenshots/deadfix_first-end_00_intro.png` | 首：`intro` |
| `ch43/screenshots/deadfix_rotation-ringY_37.png` | 修复点：`rotation` 37.6s —— 光圈跟着 y 一起升上去（没有留在旧位置套住 γ） |
| `ch43/screenshots/deadfix_insert-demo-caption_88.png` | 修复点：`insert-demo` 88s —— 单行说明「30 黑 · 22 黑 · 25 红 ✓」，与右侧调整记录对得上 |
| `ch43/screenshots/deadfix_last-end_12_summary.png` | 尾：`summary` 收尾 |
| `ch43/screenshots/deadfix_insert-overview-ok_362.png` | 修复点：`insert-overview` 36.2s ——「✓ 父亲黑 → 免修」（原来从不显示） |
| `ch43/screenshots/deadfix_insert-overview-prob_405.png` | 修复点：`insert-overview` 40.5s —— 同一元素切到「✗ 红红相邻，必须修复」 |

---

只改了本章 `index.html`；未动 `lib/`、`narration.zh.json`、`timings`、`mp3`，未增删 beat。
