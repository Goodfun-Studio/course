# ch38 视觉体检修复记录（布隆过滤器）

修复时间：2026-12-08　｜　工具：`algorithms/scripts/visual-audit.js`

## 修复前后 audit 输出

修复前（11 条 OVERLAP）：

```
ch38  ⚠︎  OVERLAP 11 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
      [OVERLAP] insert_demo@80%   「1」×「1」相交 272px²   ×3
      [OVERLAP] insert_demo@100%  「1」×「1」相交 272px²   ×3
      [OVERLAP] parameters@60%    「哈希函数 = 7 个」×「示例2：1000万用户，0.1%误判」相交 1124px²
      [OVERLAP] parameters@80%    「哈希函数 = 7 个」×「示例2：1000万用户，0.1%误判」相交 1124px²
      [OVERLAP] parameters@80%    「哈希函数 = 10 个」×「示例3：100万商品，5%误判率」相交 1220px²
      [OVERLAP] parameters@100%   「哈希函数 = 7 个」×「示例2：1000万用户，0.1%误判」相交 1124px²
      [OVERLAP] parameters@100%   「哈希函数 = 10 个」×「示例3：100万商品，5%误判率」相交 1220px²
```

修复后：

```
ch38  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
```

> 注：任务单猜的是「位数组索引标签与相邻格子标签相压」。实测**不是**索引标签——索引在 35px 格距下排得开、不重叠。真实原因是下面两处，索引标签没有动过。

## 逐条根因与改法

### 1. `insert_demo`：同一个「1」被画了两遍

`drawBitArray()` 给每个格子已经自带一个数值文字（`cell.text`，初始 `'0'`），插入动画里又用
`tw(cell.text, { _text: '1', c_fill: '#ffffff' })` 把它改成 `'1'` —— 这是对的。
但紧接着**又多画了一个** `'1'`：

```js
const bitText = T(p, '1', { x: cellX + 16, y: bitArrayY + 20, ... });  // ← 多余
```

它与格子自带文字只差 0.5px，于是三个位置（3 / 7 / 12）各有一处「1」压「1」，合计 6 条。

**改法：删掉重复的那个 `'1'`。** 索引标签、格子数、颜色都没动。

#### 删掉后暴露的第二个问题（顺手修掉）

重复的 `'1'` 其实是**在替**一个更高层的元素遮丑：`insert_demo` 还在格子之上盖了一个
`highlight` 矩形（`fill: color, o: 0.8`），0.8 不透明的色块把格子里的白色数字洗成了淡色。
原先那个多余的 `'1'` 恰好画在它上面，看起来才「正常」。

所以只删重复文字，格子里的 `1` 会变成浅色（实测 3、7、12 三格全部变浅）。改法：
`highlight` 改成**只描边不填色**的强调框 —— 格子本体的颜色早就由 `cell.rect` 的 `c_fill` 补间改完了，
这个色块本来就是冗余的填色：

```js
fill: 'none', stroke: '#ffffff', 'stroke-width': 3, rx: 3, o: 0
tw(highlight, { o: 0.9 }, m(marks[i]));
```

这样数字保持纯白清晰，强调改用白描边，语义不变。

### 2. `parameters`：组间距 130px 小于组自身高度

每个示例组是「标题 + 4 行明细」，纵向占 110px，但组间距只给了 130px（y = 130 / 260 / 390），
于是下一组标题压住上一组的最后一行（`哈希函数 = N 个`）。

改法：组间距 130 → **150**，并把收束句一起下移，避免与第三组尾行相碰：

| 元素 | 修复前 y | 修复后 y |
|---|---|---|
| 示例1 | 130 | 115 |
| 示例2 | 260 | 265 |
| 示例3 | 390 | 415 |
| `误判率越低，需要的空间越大` | 540 | 585 |

## 改动

仅 `algorithms/ch38/index.html`（+6 / −10）。未改 `lib/engine.js`、未增删 beat、未动 `narration.zh.json`、未重算 `mp3/timings`。位数组 16 格、三个哈希函数、三组参数示例的内容全部保留。

## 截图

| 文件 | 说明 |
|---|---|
| `audit/before-insert_demo-100pct.png` | 修复前：3 / 7 / 12 三格的「1」有重影（画了两遍） |
| `audit/insert_demo-100pct.png` | 修复后：每个「1」只画一次，纯白，外加白描边强调 |
| `audit/before-parameters-100pct.png` | 修复前：示例2 标题压住示例1 的「哈希函数 = 7 个」，示例3 同病 |
| `audit/parameters-100pct.png` | 修复后：三组各自独立，收束句在下方 |

位数组局部的对比（放大 2×）：

| 文件 | 说明 |
|---|---|
| `audit/before-bitarray-zoom.png` | 修复前：3 / 7 / 12 三格的 `1` 明显重影；索引标签 0…15 本身无重叠 |
| `audit/bitarray-zoom.png` | 修复后：`1` 单次绘制、纯白，外加白描边强调；索引标签未改动 |

## 门禁

```
$ node algorithms/scripts/visual-audit.js ch38
ch38  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
合计 0 条；有问题章节 0 个

$ node verify_ch.js ch38
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```
