# ch27 视觉体检记录（文字压文字）

工具：`node algorithms/scripts/visual-audit.js ch27`
判据：两个可见文本包围盒相交 > 较小者的 40% 且 > 120px²；每个 beat 采 20/40/60/80/100% 五个时刻。

## 结论

| | OVERLAP | OUTSIDE | ORIGIN | EMPTY | ERROR |
|---|---|---|---|---|---|
| 修复前 | **14** | 0 | 0 | 0 | 0 |
| 修复后 | **0** | 0 | 0 | 0 | 0 |

`verify_ch.js ch27` 三项指标未回退（末行：`比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无`）。

## 修复前命中（14 条，原文）

- manhattan@80/100% 「网格移动的最短距离下界」×「最优路径必经的最短距离」相交 4811px²
- admissible@60/80/100% 「宁可低估，不要高估」×「可接纳性保证最优解」相交 4199px²
- dijkstra@60/80/100% 「当 h(n) = 0 时，A* 退化」×「Dijkstra 是 A* 的特例」相交 3343px²
- dijkstra@60/80/100% 「当 h(n) = 0 时，A* 退化」×「Dijkstra → A*」相交 2240px²
- applications@60/80/100% 「A* 是最经典的启发式搜索算法」×「✓ 广泛应用」相交 3071px²

## 怎么修的

四处的病因是同一个：后加的「补覆盖」文字都往 `x: 400` 的中线上塞，纵向只差 10 个单位，两行就叠成一行。全部改成**按行排开**，每行间距 25~60 个画布单位（约 22~53 屏幕像素）。

| beat | 行 | 原来 y | 现在 y |
|---|---|---|---|
| manhattan | 「如果能斜走…」 | 480（压在网格最后一行上） | 525 |
| manhattan | 「网格移动的最短距离下界」 | 520 | 575 |
| manhattan | 「最优路径必经的最短距离」 | 520（与上一行同点） | 625 |
| admissible | 「宁可低估，不要高估」 | 530 | 530（不动） |
| admissible | 「可接纳性保证最优解」 | 540 | 600 |
| dijkstra | 「Dijkstra 是 A* 的特例」 | 490 | 490（不动） |
| dijkstra | 「当 h(n) = 0 时，A* 退化为 Dijkstra」 | 500 | 535 |
| dijkstra | 「Dijkstra → A*」 | 520 | 595 |
| dijkstra | 「h=0 时 A*=Dijkstra」 | 550 | 650 |
| applications | 「A* 是最经典的启发式搜索算法」 | 520（压在最后一张卡片上） | 555 |
| applications | 「✓ 广泛应用」 | 530 | 610 |
| applications | 「游戏·导航·机器人」 | 560 | 660 |

文案一字未改，`narration.zh.json` 的 `[[mark]]`、timings、mp3 都没碰。

修复后实测行间距（屏幕像素）：

- manhattan：`如果能斜走…` 473-497 → `下界` 514-544 → `最优路径必经…` 563-587（网格底边 458）
- admissible：`宁可低估…` 470-504 → `可接纳性保证最优解` 542-572
- dijkstra：`特例` 439-466 → `退化` 479-506 → `→ A*` 528-562 → `h=0` 581-603
- applications：四张卡片底边 480 → `最经典` 496-525 → `✓ 广泛应用` 542-576 → `游戏·导航·机器人` 594-618

## 截图

- [audit/after-manhattan-100.png](audit/after-manhattan-100.png)
- [audit/after-admissible-100.png](audit/after-admissible-100.png)
- [audit/after-dijkstra-100.png](audit/after-dijkstra-100.png)
- [audit/after-applications-100.png](audit/after-applications-100.png)

## 不是缺陷、故意保留

- **文字压在图形上**：网格格子里 `h:5 / 实际=7`、卡片上的标题与说明、`✓`/`✗` 圆内的符号 —— 都是标签落在图形里，属设计，工具只报 text×text，未动。
- **深色底 + `TEXT_COLOR = #2c3e50` 对比度极低**：`从 A(1,1) 到 B(4,5)`、`A* 是最经典的…`、卡片标题等在深色板上几乎看不见。本章通病（ch24/ch30 同样），属对比度问题而非重叠问题，未在本次范围内改动。

## 附：指标抖动的说明

`verify_ch.js` 的「覆盖」指标本身有跑间抖动（同一份代码连跑两次，ch27 `finish` 分别给出 0.937 与 0.825；ch30 `build_hull` 在 0.700~1.000 之间跳）。本次改动的 4 个 beat 前后两次测值完全一致（manhattan 0.925 / admissible 0.875 / dijkstra 0.825 / applications 0.863），未触碰的 beat 的差异属抖动，不是回退；三章所有 beat 仍全部「合格」，最低值 0.712（阈值 0.7）。

## 复现

```bash
cd ~/course
node algorithms/scripts/visual-audit.js ch24 ch27 ch30
node verify_ch.js ch27
```
