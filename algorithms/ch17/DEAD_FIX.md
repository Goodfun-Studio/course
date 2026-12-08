# ch17 DEAD_FIX —— 「建了但从未显示」的元素

工具：`node algorithms/scripts/dead-elements.js ch17`（每个 beat 采 10 个时刻，判「曾经有效 opacity > 0.5」且「结束时 ≤ 0.05」且仍在 DOM 里）

**修前 31 个（14 个 beat 里 13 个中招）/ 修后 0 个。**

根因几乎全是同一个：`T(p, '标题', { …, o: 0 })` 之后**没有 tw 把它淡入**，`opacity` 永远停在 0 —— 三个门禁都看不见它（verify_ch/visual-audit/contrast-audit 只看「可见元素」）。

## 逐条清单与修法

时刻 = `m(mark)`（旁白标记），不是一律 0，除 beat 标题按惯例在片头 0 秒淡入。

| beat | 元素 | 修法（先给的时刻） |
|---|---|---|
| naive | 「朴素算法的低效之处」 | `tw(title,{o:1},0)` |
| naive | 「文本:」 | `m('start')` = 5 |
| naive | 「模式:」 | `m('example')` = 10 |
| kmp-idea | 「KMP 的关键洞察」 | `0` |
| next-intro | 「next 数组（部分匹配表）」 | `0` |
| next-intro | 「模式串:」 | `m('compute')` = 15（旁白「比如对于模式串 'ABABCABAA'」） |
| next-intro | 「索引:」 | `m('compute')+0.2` |
| next-intro | 「next:」 | `m('use')` = 20（旁白「这个数组在匹配失败时告诉我们…」） |
| next-build | 「构建 next 数组」 | `0` |
| next-build | 索引数字 0–8（9 个） | 与模式串字符同一节奏 `m('process') + i*0.05` = 5 起 |
| matching-intro | 「KMP 匹配过程」 | `0` |
| matching-demo | 「KMP 匹配演示」 | `0` |
| matching-demo | 「文本:」 | `m('start')` = 5 |
| matching-demo | 「模式:」 | `m('init')` = 10 |
| code | 「KMP 算法实现」 | `0` |
| code | 「1. 计算 next 数组」 | `m('compute')` = 10 |
| code | 「2. 执行匹配」 | `m('match')` = 30 |
| complexity | 「时间复杂度分析」 | `0` |
| applications | 「KMP 的实际应用」 | `0` |
| variants | 「其他字符串匹配算法」 | `0` |
| optimization | 「实现优化技巧」 | `0` |
| edge-cases | 「需要注意的边界情况」 | `0` |
| finish | 「KMP 算法总结」 | `0` |

**没有删任何一条**：这 31 个都是旁白正在讲的内容（标题、模式串/文本/索引行标签、两段代码的小标题、索引数字），全部补了淡入。

## 连带修复（让它们显示出来之后暴露的）

1. **next-build：i 指针的箭头圆点压在索引数字上**
   索引行 y=190，`drawPointer(p,100,patternY+60)` 的圆点在 180–190，正好盖住数字 —— 数字「8」的有效背景变成橙色圆点，对比度 1.79。
   改：索引行下移到 y=210，next 数组 240→265、说明 320→335、结论 480→495，让出间隙；圆点与数字不再相交。见 `audit/next-build-100pct.png`。
2. **matching-demo：两个指针标签贴在字符框上**
   `「i」#f39c12 on #2ecc71` = 1.04、`「j」#e67e22 on #2ecc71` = 1.36 —— 标签在圆点上方 10px，正好落在上一行字符框的下沿。
   改：文本行 130→118、模式行 210→220，指针锚点改为 `textY+67`（标签落在两行之间、圆点在模式行之上）与 `patternY+62`（标签在模式行之下）。见 `audit/matching-demo-100pct.png`。
3. **applications / finish：emoji 的声明色是 chalk，压在绿色卡片上只有 1.72**
   改成 `fill: TEXT_COLOR`（深墨）—— 彩色 emoji 字形不受影响，这一条修的是「没有彩色 emoji 字体时的替身色」，深墨在 #2ecc71/#9b59b6/#e67e22/#3498db/#e74c3c 上全部 > 3.0。

## 门禁原文

```
$ node algorithms/scripts/dead-elements.js ch16 ch17 ch18
ch16  ✓  从未显示的元素   0  涉及 beat 0
ch17  ✓  从未显示的元素   0  涉及 beat 0
ch18  ✓  从未显示的元素   0  涉及 beat 0

合计 0 个从未显示的元素；有问题章节 0 个
```

```
$ node algorithms/scripts/visual-audit.js ch16 ch17 ch18 --strict
ch16  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch17  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
ch18  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

合计 0 条；有问题章节 0 个
```

```
$ node algorithms/scripts/contrast-audit.js ch16 ch17 ch18

对比度 <2 的章节: 0/3
```

```
$ node verify_ch.js ch17
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

（14 个 beat 全绿：intro 0.90 / naive 0.81 / kmp-idea 0.91 / next-intro 0.90 / next-build 0.94 / matching-intro 0.90 / matching-demo 0.94 / code 0.94 / complexity 0.91 / applications 0.90 / variants 0.91 / optimization 0.95 / edge-cases 0.82 / finish 0.91）

## 截图

- `audit/naive-100pct.png` —— 标题「朴素算法的低效之处」+「文本:」「模式:」两行标签（修前这三个都不存在）
- `audit/next-intro-100pct.png` —— 标题 +「模式串:」「索引:」「next:」三行标签
- `audit/next-build-100pct.png` —— 标题 + 索引 0–8，指针圆点不再压住数字
- `audit/matching-demo-100pct.png` —— 标题 +「文本:」「模式:」，i/j 标签落在两行之间
