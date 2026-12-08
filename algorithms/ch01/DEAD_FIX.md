# ch01 · 修掉「建了但从未显示」的元素

> 判据工具：`node algorithms/scripts/dead-elements.js ch01`
> 每 beat 采 10 个时刻；报「仍在 DOM、可见内容非空、但从未有哪一刻有效 opacity > 0.5」的元素。
> **修复前 8 → 修复后 0**（本轮合计 12 章：33 → 0）

这一章的 8 个「从未显示」元素全在 `replay`（完整演示）里，是**同一处读数的 8 个副本**：

```js
let prevCounter = counter;
moves.forEach((mv, i) => {
  tw(prevCounter, { o: 0 }, t + 0.1018, .2);          // 上一步的编号淡出
  const cc = T(p, `第 ${i + 1} / 15 步`, { ..., o: 0 });  // 新的一枚
  tw(cc, { o: 1 }, t + 0.1018, .25);
  prevCounter = cc;
  t += 0.3819;
});
```

15 步一共只有 5.7 秒，每一步新建的那枚计数器**寿命 0.38 秒**（淡入 0.25 + 立刻被下一步淡出）。
画面上的效果是「第 N / 15 步」一直在闪；而审计每 beat 只取 10 个时刻（本 beat 间隔 0.744 秒），
比 0.38 秒的窗口宽一倍，于是有一半编号（第 0/2/3/5/7/9/11/13 步）**一次都没被采到** —— 报成 DEAD。

## 逐条

| beat | 元素 | 为什么从没显示 | 怎么修 |
|---|---|---|---|
| `replay ×8` | `<text>`「第 0/2/3/5/7/9/11/13 / 15 步」 | 每步新建一枚、0.38 秒就被下一步淡出；寿命短于采样间隔，肉眼看是闪，采不到 | 改成**一个**计数器元素，每步只换 `textContent`（`tw(counter, { _text: … })`）——编号连续、不闪，也不再需要 prevCounter 逻辑 |

### 顺带修掉的对比度（同章，属于第 3 项门禁）
基线时本章对比度 < 2 的有 **2 处**，都在我要动的地界里：

1. `zero` beat ·「不需要移动的盘子，已经在它该在的地方」`fill=#9aaba3`，正横跨中间那根柱子
   （`PEG = #8a8f98`）→ WCAG **1.35**。改 `COL.chalk`（#ece8dc），与柱子 2.61、与底板 11.4。
2. `code` beat ·「// 移动最大盘 n」`fill=#6a9955` 压在 `#f5a623@0.50` 的「当前行」琥珀带上 → **1.53**。
   那条带子 0.50 的琥珀叠在代码底色 `#131c19` 上，实际显示就是 `#4c3e1c`；直接画这个实色（`o:1`），
   外观一模一样，注释行 3.13 / 关键字 3.54 / 紫关键字 3.7，全部达标。
   > 注意：这里**不能**只把透明度降到 0.25 —— 那样条子低于 verify_ch 的「可见内容」阈值 0.4，
   > 本章 `code` 的覆盖度会从 0.909 掉到 0.606 判不合格（我第一版就是这么踩到的，已改回实色）。

## 门禁（四项，原文）

```
$ node algorithms/scripts/dead-elements.js ch01
ch01  ✓  从未显示的元素   0  涉及 beat 0

$ node algorithms/scripts/visual-audit.js --strict ch01
ch01  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

$ node algorithms/scripts/contrast-audit.js ch01
对比度 <2 的章节: 0/1

$ node verify_ch.js ch01
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

全部 12 章的一次性自检记录：`algorithms/audit/deadfix-gates.txt`

## 截图

| 文件 | 看什么 |
|---|---|
| `ch01/screenshots/deadfix_first-60_00_intro.png` | 首：`intro` 60% |
| `ch01/screenshots/deadfix_last-end_14_replay.png` | 尾：`replay` 收尾（计数器定在「第 15 / 15 步」） |
| `ch01/screenshots/deadfix_replay-counter_60.png` | 修复点：`replay` 3.6s，计数器「第 8 / 15 步」连续可读 |
| `ch01/screenshots/deadfix_code-highlight_92.png` | 顺带修：`code` 收尾，「// 移动最大盘 n」在琥珀带上可读 |

---

只改了本章 `index.html`；未动 `lib/`、`narration.zh.json`、`timings`、`mp3`，未增删 beat。
