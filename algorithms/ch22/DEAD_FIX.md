# ch22 · 修掉「建了但从未显示」的 16 个元素

> 判据工具：`node algorithms/scripts/dead-elements.js ch22`
> 每 beat 采 10 个时刻；报「仍在 DOM、可见内容非空、但从未有哪一刻有效 opacity > 0.5」的元素。
> **修复前 16（涉及 11 个 beat）→ 修复后 0**。

合并说明见 `algorithms/DEAD_FIX_ch22_23.md`；四项门禁原文 `algorithms/audit/deadfix-ch22-ch23.txt`。

## 一个根因：排期正好落在 beat 的终点标记上（15 个）

这一章没有「临时元素互相杀」，全部是**挂在最后一个标记上，而那个标记的时间 == `dur`**：

| beat | dur | 元素 | 原标记 | 改到 |
|---|---|---|---|---|
| `intro` | 38.35 | 🎥 /「H.264 视频压缩」整行 | `today` 38.35 | `ratio + 0.9`（31.99） |
| `fixed-length` | 40.03 | F 行（F → 001 频率:5） | `reduce` 40.03 | `same`（33.39，与 E 行同句） |
| `fixed-length` | 40.03 | 「让高频字符用更短编码…」 | `reduce` 40.03 | `reduce - 2.0`（38.03） |
| `variable-length` | 29.11 | 「✅ 解决：前缀编码…」 | `prefix` 29.11 | `confusion + 0.8`（26.72） |
| `prefix-code` | 30.72 | 「霍夫曼编码 = 最优前缀编码」 | `optimal` 30.72 | `huffman + 0.8`（26.50） |
| `huffman-tree-demo` | 66.67 | 「这棵树就是最优前缀编码的基础」 | `tree` 66.67 | `done + 0.8`（64.43） |
| `encode-decode-demo` | 65.54 | 「解码结果：A A B D A C ✅」 | `done` 65.54 | `rest + 0.8`（61.28） |
| `implementation` | 45.86 | 「有了编码表，编码和解码都是简单查表」 | `simple` 45.86 | `leaf + 1.0`（43.18） |
| `complexity` | 47.45 | 「空间复杂度 O(n)…」 | `space` 47.45 | `decode + 1.0`（43.87） |
| `optimality` | 51.41 | 「✅ 霍夫曼编码 = 最优前缀编码」 | `optimal` 51.41 | `optimal - 1.5`（49.91） |
| `applications` | 43.63 | 「霍夫曼编码是数据压缩的基石」 | `foundation` 43.63 | `foundation - 3.0`（40.63） |
| `limitations` | 62.69 | 「掌握霍夫曼编码…」 | `master` 62.69 | `classic + 0.8`（58.90） |

标记 = 句界。最后一个标记在 beat 末，所以那一句的**起点**是倒数第二个标记 —— 新时间点都落在
「旁白正在说这一句」的区间里，每处还有 1.5–6 秒可读。

## 第二处：同一根标题建了两枚（1 个）

`intro` 先 `T(...)` 建一枚临时标题，再 `T(...)` 建第二枚去 `tw` 淡入；第一枚永远留在 `o:0`。
现在只建一枚（`introTitle`）。

## 附带：F 行出现后，底部行距拉开

F 行原来从不出现，所以没人发现它离「问题：A 出现45次…」只有 40px。现在把
`problem` y 540 → 554、`hint` 590 → 606。

## 门禁（四项，原文）

```
$ node algorithms/scripts/dead-elements.js ch22
ch22  ✓  从未显示的元素   0  涉及 beat 0

$ node algorithms/scripts/visual-audit.js --strict ch22
ch22  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0

$ node algorithms/scripts/contrast-audit.js ch22 ch23
对比度 <2 的章节: 0/2

$ node verify_ch.js ch22
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
（12 个 beat 的 ratio 0.85–0.98，覆盖 0.85–0.99）
```

## 截图

| 文件 | 看什么 |
|---|---|
| `ch22/audit/deadfix/intro-h264-90.png` | `intro` 90% ——「🎥 H.264 视频压缩」整行在了 |
| `ch22/audit/deadfix/fixed-length-F-99.png` | `fixed-length` 99% —— F 行 + 「让高频字符用更短编码…」 |
| `ch22/audit/deadfix/limitations-master-97.png` | `limitations` 97% ——「掌握霍夫曼编码…」 |
| `ch22/audit/deadfix/tree-demo-tree-99.png` | `huffman-tree-demo` 99% ——「这棵树就是最优前缀编码的基础」 |

只改了本章 `index.html`；未动 `lib/`、`narration.zh.json`、timings、mp3，未增删 beat。