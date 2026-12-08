# ch22 视觉体检（文字压文字）修复记录

范围：只改 `ch22/index.html`。未动 `lib/`、未增删 beat、未动 `narration.zh.json` 的 `[[mark]]` 与文案、未重算 mp3/timings。

## 门禁（原文输出）

`cd ~/course && node algorithms/scripts/visual-audit.js ch20 ch21 ch22 ch23`

修复前（29 条，节选自工具有限的输出行数）：

```
ch22  ⚠︎  OVERLAP 29 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
      [OVERLAP] huffman-tree-demo@20%  「D」×「16」相交 181px²
      [OVERLAP] huffman-tree-demo@40%  「D」×「16」相交 181px²
      [OVERLAP] huffman-tree-demo@60%  「D」×「16」相交 181px²
      [OVERLAP] huffman-tree-demo@60%  「六个字符及频率，放入优先队列」×「0」相交 147px²
      [OVERLAP] huffman-tree-demo@60%  「FE」×「14」相交 214px²
      [OVERLAP] huffman-tree-demo@60%  「Step 2：C(12) + B(1」×「25」相交 445px²
```

修复后：

```
ch22  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
```

`cd ~/course && node verify_ch.js ch22` 末行：

```
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

## 29 条归因（两条根因覆盖全部）

### 根因 A：节点内「字符 + 权重」两行挤在一起（18 条）

`drawNode()` 在 `r=30` 的圆里排两行：字符 `size:24` 在 `y=-5`，权重 `size:18` 在 `y=12`，中心距只有 17px。而这两号字在浏览器里的实际包围盒高约 30 / 22.5，需要 ≥26 的中心距才不叠 —— 于是每行的字符都压着自己的权重。

命中：`D×16`（huffman 5 次 + tree-to-code 3 次 = 8）、`FE×14`（3）、`CB×25`（3）、`30×30`（2）、`55×55`（1）、`Root×100`（1），合计 18 条。

处理 —— 只调偏移、不缩字号、不放大圆：

```diff
- const text1 = T(g, label, { x: 0, y: -5,  ... });
- const text2 = T(g, String(freq), { x: 0, y: 12, ... });
+ const text1 = T(g, label, { x: 0, y: -12, ... });
+ const text2 = T(g, String(freq), { x: 0, y: 18, ... });
```

净空由「重叠 10.7px」变为「空 0.8px」，且 24px 字顶在 −27、18px 字底在 +29.25，仍落在 `r=30` 圆内（数字字形实际墨水离圆边还有余量）。改的是共用函数，`huffman-tree-demo` 与 `tree-to-code` 同时受益。

副作用处理：权重行下移后，根节点 `Root(100)` 的「100」伸进了「✅ 霍夫曼树构建完成！」，故 `done` 与 `treeNote` 各下移 20 / 30：

```diff
- done:     y: 620   → + y: 640
- treeNote: y: 660   → + y: 690
```

### 根因 B：八条讲解文字全锚在 `x=400` 居中，正压在左半场这棵树上（11 条）

本 beat 的树占 `x 100–700 / y 150–600`，而 `freq / queue / step1 / back / step2 / step3 / step4 / final` 这八条全部 `x:400, anchor:'middle'`，纵向排在 `y 220–460` —— 也就是树的正中间。八条从左到右横跨 `x≈240–640`，把 `CB(25)`、`FE(14)`、`FED(30)` 的权重和边的 `0/1` 标签全压住。

命中：`六个字符…×0`（3）、`Step 1…×1`（2）、`Step 2…×25`（3）、`Step 4…×0`（1）、`30×Step 5…`（2），合计 11 条。

处理：画布是 1600×900，这棵树实际只用了左半场（`x<740`），右半场全空。把八条统一移到右侧专栏 `x=880, anchor:'start'`，纵向按出现顺序重排为非重叠行：

| 文字 | 原 `(x, y, anchor)` | 新 `(x, y, anchor)` |
|------|--------------------|---------------------|
| 六个字符及频率，放入优先队列 | 400, 220, middle | 880, 160, start |
| 优先队列（最小堆）：每次取最小两个合并 | 400, 255, middle | 880, 205, start |
| Step 1：F(5) + E(9) = 14 | 400, 290, middle | 880, 250, start |
| 新节点 FE(14) 放回队列 | 400, 325, middle | 880, 300, start |
| Step 2：C(12) + B(13) = 25 | 400, 355, middle | 880, 360, start |
| Step 3：FE(14) + D(16) = 30 | 400, 390, middle | 880, 420, start |
| Step 4：CB(25) + FED(30) = 55 | 400, 425, middle | 880, 480, start |
| Step 5：A(45) + 55 = 100（根节点） | 400, 460, middle | 880, 540, start |

字号线宽全部不动，文案一字不改 —— 舞步日志在右栏从上往下累积，读起来比原来叠在树上更清楚。

### 额外一条（工具漏报、肉眼可见）

| beat | 缺陷 | 根因 | 处理 |
|------|------|------|------|
| `implementation` @100% | 小标题「Step 4: 生成编码表」**整个压在** Step 3 最后一行代码 `heappush(heap,(f1+f2,merged))` 上，相交 185×9 = 1668px² | Step 4 块 `y=510`，其标题盒顶在 ≈499；而 Step 3 有 5 行代码，最后一行盒底在 ≈494 —— 只差 5px，实际渲染下就叠上了。占较小者 38%，**刚好卡在工具 40% 阈值之下所以工具没报** | Step 4 块 `y 510 → 530`；末句「有了编码表，编码和解码都是简单查表」`y 650 → 700` 让出位置 |

## 截图

`audit/` 下（before 为 `git HEAD` 版本在同一 beat/时刻的渲染）：

- `audit/huffman-node-labels-before.png` → `audit/huffman-node-labels.png`（根因 A，60% 时刻）
- `audit/huffman-step-column-before.png` → `audit/huffman-step-column.png`（根因 B，100% 时刻）
- `audit/tree-to-code-node-labels-before.png` → `audit/tree-to-code-node-labels.png`（根因 A 在另一 beat 的收益）
- `audit/implementation-step4-clear-before.png` → `audit/implementation-step4-clear.png`（额外一条）

## 不是缺陷、故意保留

| 现象 | 为什么不改 |
|------|-----------|
| `applications` 里每条「标题 + 副标题」相邻两行的包围盒纵向叠 5.4px（如「ZIP/GZIP」×「文件压缩的核心算法」，占较小者 14–20%） | 主标题与它自己的说明行本就紧排，字形不碰；叠的是 em 盒的上下留白，截图可复核 |
| `limitations` / `tree-to-code` 等处 1–5px 级的行高相邻 | 同上，正常排版 |
| 节点圆内「字符在上、权重在下」两行贴得很近（净空 ~1px 包围盒 / 视觉 ~10px） | 这是霍夫曼树节点的标准画法；已从「重叠 10.7px」改为「净空」，继续拉开就要么出圆、要么缩字号——两者都被明确禁止 |
| 树只占画布左半场、右半场靠讲解专栏填充 | 本次只做「消除文字互压」，不做整章构图重排；beat 数与旁白时序都不能动 |
