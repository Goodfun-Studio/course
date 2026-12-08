# DEAD_FIX 索引 —— 12 章「建了但从未显示」的元素（33 → 0）

工具：`node algorithms/scripts/dead-elements.js <ch>`（每 beat 10 点采样，判据见 `scripts/dead-elements.js` 头注释）。
逐章说明在 `chNN/DEAD_FIX.md`（按章分节），四道门禁的原始输出在 `audit/deadfix-gates.txt`。

| 章 | 修复前 | 修复后 | 主因 | 分节 |
|---|---|---|---|---|
| ch01 | 8 | 0 | 每步新建一枚计数器（0.38s 寿命）→ 一条换字计数器；顺带修同章 2 处对比度 | `ch01/DEAD_FIX.md` |
| ch05 | 1 | 0 | 边权「3」建成 o:0 从未点亮 | `ch05/DEAD_FIX.md` |
| ch06 | 1 | 0 | pivot 文字建成 o:0，只有箭头淡入 | `ch06/DEAD_FIX.md` |
| ch08 | 3 | 0 | 三处排期越过 beat 末端（24.0 > 22.75 等） | `ch08/DEAD_FIX.md` |
| ch10 | 1 | 0 | 「合」这一步（箭头+合并结果）贴在 beat 末端 15.53s | `ch10/DEAD_FIX.md` |
| ch29 | 1 | 0 | 收尾一句被 dur*0.95 提前退场 | `ch29/DEAD_FIX.md` |
| ch31 | 2 | 0 | 「←」乘入标记 1.26s 闪示 | `ch31/DEAD_FIX.md` |
| ch34 | 3（master 清单记 4；同一处读数行，现场复测 3 —— beat 内 10 枚标签全部重构，不存在漏网的第四枚） | 0 | 十枚读数轮流闪 + 读数与前缀横向叠 7px（OVERLAP 4） | `ch34/DEAD_FIX.md` |
| ch36 | 3 | 0 | 规则跟例子一起退场 / 每次新建一行读数 / 🎯 排在 beat 外 | `ch36/DEAD_FIX.md` |
| ch40 | 5 | 0 | 过渡组 newEdges 死代码（4 条 path）+ BF=0 淡入太长 | `ch40/DEAD_FIX.md` |
| ch41 | 0（master 清单记 2） | 0 | 复测 0（已由 commit 0446cb2 的计数修复解决） | `ch41/DEAD_FIX.md` |
| ch43 | 5 | 0 | 三枚光圈只活 1~2s + 两行「同位置换话」文字各建一枚 | `ch43/DEAD_FIX.md` |
| **合计** | **33** | **0** | | |

## 一个共同模式

33 个里有 27 个不是「忘了淡入」，而是**一次只活 1~10 秒的临时元素** —— 计数器、读数行、光圈、闪示标记。
它们在画面上确实出现过，但寿命短于 `dead-elements` 的采样间隔（beat 长 / 10），于是被判 DEAD；
对人也是一样：看的时候一闪就没，回头找不到了。

所以修法分三类，都不是「为了归零」：

1. **同一位置的序列 → 一条元素换文字**（ch01 / ch34 / ch36 / ch43 四处，共 20 个元素）：
   计数器、当前步骤读数、「检测 X-Y」、③ 状态行、单行说明。连续、不闪、不再有新旧叠字的风险。
2. **规则/旁注 → 跟着它所属的那一段在场**（ch29 / ch31 / ch36-quick-reject / ch43 三枚光圈）：
   光圈留到下一小节标记、表格旁注留到 beat 结束、规则不跟例子退场。
3. **排期越界 → 挪回旁白说得到的地方**（ch05 / ch06 / ch08 / ch10 / ch36-summary）：
   这些是真正的 bug（元素建了、旁白讲着，但时间排到 beat 之外或末端）。

只有 4 个（ch40 的过渡组）是**真死代码**，逐条理由见 `ch40/DEAD_FIX.md`：零寿命、三条坐标与正在淡出的旧边逐字重复、第四条指向两棵树里都不存在的落点。

**没有一处是删掉旁白正在讲的内容。**

## 四道门禁（一次跑完 12 章）

| 门禁 | 结果 |
|---|---|
| `dead-elements` 12 章 | 各章 **0**，合计 0 |
| `visual-audit --strict` | 12 章 OVERLAP / OUTSIDE / ORIGIN / EMPTY / ERROR 全部 **0**（ch34 基线有 4 条 OVERLAP，已归零） |
| `contrast-audit` | **0/12** 章有对比度 < 2（ch01 基线 2 处，已归零） |
| `verify_ch.js` 逐章 | 12 章全部「比值不达标 0, 覆盖不达标 0, demo无变色 0 \| JS错误: 无」 |

原始输出：`algorithms/audit/deadfix-gates.txt`
