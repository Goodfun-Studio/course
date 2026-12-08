# ch23 文字对比度修复（CONTRAST_FIX）

章节：第二十三章 强连通分量（Strongly Connected Components）
改动文件：`algorithms/ch23/index.html`（唯一改动文件）
日期：2025-12-08

## 1. 结论

| 项目 | 修前 | 修后 |
|---|---|---|
| `contrast-audit`（阈值 2.0） | **105 条**，最差 1.34（`#2c3e50` on `#1d2b27`） | **0 条** |
| `verify_ch.js ch23` | 比值 0 / 覆盖 0 / demo无变色 0 / JS错误 无 | 一致，**不回退** |
| `visual-audit --strict ch23` | OVERLAP 0 / OUTSIDE 0 / ORIGIN 0 / EMPTY 0 / ERROR 0 | 一致，**不回退** |

修前这两屏基本读不出字（标题、正文、代码全是 1.34），见第 6 节对照图。

## 2. 根因

本书跑**深色板**（`lib/engine.css`：`--chalk: #ece8dc`，板底 `#1d2b27`），本章却套用了**浅色板模板**的墨色 `#2c3e50` 当文字色 → WCAG 对比度 1.34。

`lib/book.css` 里那段浅色板是文件头注释中的模板示例，未生效，**未改动**。

## 3. 改了什么（只改文字 fill）

### 3.1 新增常量（`TEXT_COLOR` 本身保留）

```js
const TEXT_COLOR = '#2c3e50';       // 只用于浅色卡片上的字（如 drawInfoBox）与图形描边
const TEXT_LIGHT = '#ece8dc';       // 深色板上的主文字色（= engine 的 --chalk）
const TEXT_MUTED = '#9aaba3';       // 深色板上的次要文字色（= engine 的 --dim）：代码注释、附注
```

- `TEXT_COLOR` 仍用于 4 处 `stroke: TEXT_COLOR`（节点圆、缩点方框、infoBox 边框）与 `drawInfoBox` 里压在 `BG_LIGHT (#ecf0f1)` 浅色卡片上的 label（**深字压浅卡，按工具口径本来就不算问题，保持深色**）。

### 3.2 33 处文字 fill

| 用途 | 改为 | 处数 |
|---|---|---|
| 标题 / 正文 / 流程步骤 / 表头 / 表格 / 图注 / 代码行 | `TEXT_LIGHT` `#ece8dc` | 29 |
| 代码块**注释行**（行首 `//`，两处按行分支：kosaraju-impl / tarjan-impl） | `TEXT_MUTED` `#9aaba3` | 2 处分支（实际命中 kosaraju-impl 的 3 行注释；tarjan 那段代码本身没有注释行） |
| `drawStackBox` 的盒内标签、tarjan-demo 的「栈」标题（原本用 `STACK_COLOR #34495e`，1.58） | `TEXT_LIGHT` | 2 |

注：`drawStackBox` 的盒子是「accent 色 + `opacity: 0.2`」压在深色板上，实际底色仍是深色，所以盒内字必须用浅色；该函数目前唯一的调用点传的是空串，此处属防御性修正。

### 3.3 没有动的

字号、文案、beat 数量、`audio/zh/timings.*`、`narration.zh.json`、mp3、`lib/`、`lib/book.css`、`drawInfoBox` 的浅卡深字。

## 4. 门禁证据（原文）

```
$ node algorithms/scripts/contrast-audit.js ch22 ch23
对比度 <2 的章节: 0/2
```
（修前：`ch23  105 条  最差 1.34  #2c3e50 on #1d2b27  「性质3：无死锁，易于分析」 @condensation` / `对比度 <2 的章节: 2/2`）

```
$ node verify_ch.js ch23
  condensation              | 0.89 ✓ | 0.887 ✓ |   -  ✓ | 合格
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

```
$ node algorithms/scripts/visual-audit.js --strict ch22 ch23
ch23  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
```

## 5. 逐 beat 修前条数（`contrast-audit` 口径）

| beat | 修前 | 修后 |
|---|---|---|
| intro | 6 | 0 |
| definition | 4 | 0 |
| scc-concept | 1 | 0 |
| kosaraju-overview | 5 | 0 |
| kosaraju-demo | 1 | 0 |
| kosaraju-impl | 27 | 0 |
| tarjan-overview | 6 | 0 |
| tarjan-demo | 2 | 0 |
| tarjan-impl | 33 | 0 |
| comparison | 8 | 0 |
| applications | 6 | 0 |
| condensation | 6 | 0 |
| **合计** | **105** | **0** |

## 6. 修前/修后对照截图（同 beat、同时间点）

目录：`algorithms/ch23/audit/contrast/`

| beat（取样时刻） | 修前 | 修后 |
|---|---|---|
| intro（90%） | [before-ch23-intro.jpg](audit/contrast/before-ch23-intro.jpg) | [after-ch23-intro.jpg](audit/contrast/after-ch23-intro.jpg) |
| kosaraju-impl（95%） | [before-ch23-kosaraju-impl.jpg](audit/contrast/before-ch23-kosaraju-impl.jpg) | [after-ch23-kosaraju-impl.jpg](audit/contrast/after-ch23-kosaraju-impl.jpg) |
| condensation（95%） | [before-ch23-condensation.jpg](audit/contrast/before-ch23-condensation.jpg) | [after-ch23-condensation.jpg](audit/contrast/after-ch23-condensation.jpg) |

## 7. 额外核验（比审计更严：按"真实最上层底色"算）

审计工具对每个字取「板底色 + 覆盖它的形状」里的**最好值**，且不认 `opacity`，会漏掉「字色=实底色」这类。另做了一次真实底色体检（每 beat 采 40 个时间点，取覆盖该字中心的最上层形状按 `opacity` 混合后算 WCAG）：

- 本轮改过的字色（`#ece8dc` / `#9aaba3`）：**全部 ≥ 3.0**，0 例外。
- 全量（含未改动字色）：**1 条 < 2.0**（见第 8 节）。

## 8. 残留（不影响本轮门禁，需 Master 定）

1. **`scc-concept` 一处图注横穿两个节点**：`SCC1 → SCC2，但 SCC2 ↛ SCC1`（`fill: NODE_CURRENT #e74c3c`，y=180）正好压在橙色的节点 3、4（`#f39c12`）上，字中心处实测 1.74。它不是"浅色板墨色"问题，而是**文字与图形重叠**：红字在深色板上本来是 3.6，只在节点上掉到 1.7。
   - 建议下一轮处理（都超出"只改文字 fill"）：把这条 note 移到图形右侧留白（如 x≈760）或上移到 y≈120；或改成深字只压在节点上的做法不成立，宁可挪位置。
2. **根因的一半在 tween**：`mk('rect', { fill: color, opacity: 0.2, … })` 之后 `tw(box, { o: 1 })`，`st()` 的 `o` 初值是 1，tween 从 1→1，把声明的半透明**当场推成不透明实底**。本章目前没造成不可读（盒内字已改为浅色），但「淡色卡片」的设计意图没生效，之后要还原透明度时需同步复核 `drawStackBox` / `drawNode` 附近的文字色。
3. `lib/book.css` 头部那段浅色板模板示例仍在，按指示**未动**。
