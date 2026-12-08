# ch40 视觉体检（文字压文字 / 出界）修复记录

范围：只改 `ch40/index.html`。未动 `lib/engine.js` 的渲染语义、未增删 beat、未动 `narration.zh.json` 的 `[[mark]]` 与文案、未重算 mp3/timings、未删任何旁白正在讲的内容。

## 门禁（原文输出）

`cd ~/course && node algorithms/scripts/visual-audit.js ch40 ch41 ch44`

修复前：

```
ch40  ⚠︎  OVERLAP 13 | OUTSIDE 3 | ORIGIN 0 | EMPTY 0 | ERROR 0
```

修复后：

```
ch40  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
```

`cd ~/course && node verify_ch.js ch40`

```
ch40 (标准B)  12 beats
beat                       | ratio | 覆盖  | 变色 | 判定
  degenerate                | 0.97 ✓ | 0.975 ✓ |   -  ✓ | 合格
  balance-factor            | 0.90 ✓ | 0.900 ✓ |   -  ✓ | 合格
  imbalance-ll              | 0.92 ✓ | 0.925 ✓ |   -  ✓ | 合格
  imbalance-rr              | 0.84 ✓ | 0.838 ✓ |   -  ✓ | 合格
  imbalance-lr              | 0.92 ✓ | 0.925 ✓ |   -  ✓ | 合格
  imbalance-rl              | 0.93 ✓ | 0.925 ✓ |   -  ✓ | 合格
  insert-flow               | 0.83 ✓ | 0.825 ✓ |   -  ✓ | 合格
  deletion                  | 0.89 ✓ | 0.887 ✓ |   -  ✓ | 合格
  complexity                | 0.89 ✓ | 0.900 ✓ |   -  ✓ | 合格
  comparison                | 0.86 ✓ | 0.862 ✓ |   -  ✓ | 合格
  applications              | 0.89 ✓ | 0.887 ✓ |   -  ✓ | 合格
  summary                   | 0.98 ✓ | 0.988 ✓ |   -  ✓ | 合格
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

与修复前逐 beat 一致（修复前同为 0/0/0，比值与覆盖未回退；覆盖列有 ±0.02 的采样抖动，属 `verify_ch` 已知的
采样不确定性，同一版本连跑两次也会变，见本仓 `verify_ch.js` 用墙钟 `retire()` 退场旧面板那一段）。

## 逐条修复（16 条命中）

| # | beat @采样点 | 缺陷 | 根因 | 处理 |
|---|------|------|------|------|
| 1–2 | `balance-factor` @80%@100% | 叶子节点标签「20」压住「树高 ≤ 1.44·log n → 全部 O(log n)」，313px² | 这句整体锚在 `(800,590)` 居中，横跨 `x 578–1022`，正好穿过右叶 20 的标签行（`y 587–617`） | 说明句移到树右侧留白：`(800,590) middle 28` → `(1245,575) middle 26`。树一个像素没动 |
| 3 | `imbalance-ll` @60% | `<text>「20」` 中心在画布外 | `tw(nL, { x: 700-560, y: 300-420 })` 把**差值**当绝对坐标传给引擎（`put/render` 写的是 `translate(x,y)`），节点被甩到 `(140,-120)` | 这段「位移预览」整体换成 `pulse(nL, r1)` / `pulse(nP, r1+0.6)`（原地脉冲强调「L 提上来／P 降下去」），真正的换位交给下面的 `finalG` |
| 4 | `imbalance-ll` @100% | 「修复：右旋（把 L 提上来）」整行压住「高度恢复，中序不变 ✓」，10071px² | 上一句没退场，两句同在 `(800,700)` | `tw(ann, { o: 0 }, rd, 0.5)` |
| 5–6 | `imbalance-rr` @40% | `<text>「10」「20」` 中心在画布外 | 同 3，`tw(nR, {x:700-840,...})` / `tw(nP,{x:560-700,...})` 传差值 | 同样改为 `pulse(nR, rst)` / `pulse(nP, rst+0.6)` |
| 7 | `imbalance-rr` @100% | 「修复：左旋（把 R 提上来）」压住「LL↔RR 完全镜像对称 ✓」，8014px² | 同 4 | `tw(ann, { o: 0 }, rdd + 0.8, 0.5)` |
| 8 | `imbalance-lr` @40% | 「25」压住「双旋：先对 L 左旋 → 转为 LL → 再对 P 右旋」，601px² | 该句在 `y=720` 居中，而三棵树的深层节点 25 依次落在 `(680,710)/(680,690)/(350,670)`，采样点都在这条带里 | 把这句挪到底部空带 `y=810`（下方无任何元素） |
| 9 | `imbalance-lr` @100% | 「双旋：…」整行压住「口诀：先反向转一步，再做主旋 ✓」，13021px² | 上一句没退场，两句同在 `(800,720)` | 两句一起下移到 `y=810`，并 `tw(ann,{o:0},rdd,0.5)` |
| 10–11 | `imbalance-rl` @80%@100% | 「右子(R)的左子树插入，BF(R) = +1（方向反了）」压住「总览」，1458px² | RL 定义句（`y=140`）一直没退场，而「总览」表标题在 `(800,150)` | `tw(def, { o: 0 }, ft, 0.5)`；同时 `tw(finalG, { o: 0 }, ft + 0.2, 0.6)` —— 总览表本来就整片盖在树上 |
| 12–13 | `insert-flow` @80%@100% | 「13」×「13」同坐标 722px² | 复制粘贴残留：`f13b` 与 `f13v` 是同一棵树同一位置的两个同名节点 | 删掉重复的 `f13v`（`f13b` 保留，画面内容不变） |
| 14–16 | `deletion` @60%@80%@100% | 「8」压住「删除：可能沿途多处失衡，旋转 O(log n) 次」，277px² | 「关键差异」三行以 `x=800` 居中，第二行穿过示意树根节点 8 的标签 | 整块移到右侧空栏 `x=1240`（`y=170/230/290` 不变），字号不变 |

只改了坐标、锚点、退场时序；没有缩小字号，没有删旁白正在讲的内容。

## 顺带修掉（`visual-audit` 未命中，但截图里一眼看得见）

`visual-audit` 的判据是「相交 > 较小者的 40% 且 > 120px²」，只压住对方一小截、或文字压在**图形**上的情况它不报。
以下几处属于同类缺陷，一并修了：

| beat | 现象 | 处理 |
|------|------|------|
| `imbalance-ll` @100% | `newEdges`（旋转过渡用的「补间近似」边）只淡入没淡出，最终树出来后仍留着 4 条错位的双线 | `tw(newEdges, { o: 0 }, r2 + 1.0, 0.5)` |
| `imbalance-ll` @100% | 最终树里 25 画在 30 的**上方**左斜，边从 30 往**上**长 | 最终树重排为 20 为根、10/30 左右子、5/25/40 挂下面（对称、与旁白「高度恢复」相符），边按圆心连线重算 |
| `imbalance-lr` @100% | 最终树里 25 挂在 10 的左侧、30 的左边子树指向**空处** | 同 LL 的最终布局（LR 双旋的结果形状与 LL 相同），并删掉那条悬空边 |
| `imbalance-lr` @53% | 第一次旋转后，20→25 那条边从空处起笔，悬在空中 | 改为从 20 圆心出发连到 25 圆心 |
| `imbalance-rl` @47%@100% | 最终树里 30 的左边子树连到 `(820,590)`，那里**没有节点** | 删掉这条悬空边 |
| `imbalance-rl` @47% | 「直接左旋？R 的左倾没解决 ✗」在 `y=760` 压住 15/40 圆圈的底边 | 下移到 `y=790` |
| `imbalance-rr` @100% | 「记忆诀…」`y=670` 顶到 15 的圆圈底边；「修复：左旋…」`y=720` 横穿 40 的圆圈 | 重排为 `700 / 745 / 790` 三行，与所有圆圈留出 ≥12px |
| `imbalance-rl` @100% | 总览时「直接左旋？…」还挂在下巴上 | `tw(wrong, { o: 0 }, ft, 0.5)` |
| `imbalance-lr` @65%+ | 主旋开始后「直接右旋？…」还挂在下巴上 | `tw(wrong, { o: 0 }, f2, 0.5)` |
| `balance-factor` @100% | 「左右子树高度最多相差一层」与「失衡了怎么办？——旋转」两行只隔 10px，字形贴在一起 | 后句 `y 760 → 790` |
| `deletion` @100% | 「回溯：更新高度 → 检查 BF」与「每次旋转 O(1) → 整体仍 O(log n)」横向咬合（相交 656px²，占较小者 16%，卡在 40% 阈值下没报） | 后句 `(800,360) → (800,760)`，作整章的收尾结论 |

## 加强自检（每 beat 91 个采样点，vs 工具默认 5 个）

工具默认每 beat 采 5 点，修完可能把缺陷挪到采样点之间。用同判据每 beat 采 91 点（`t = 0 … dur` 步长 1/91）复跑：

```
ch40: 0 次命中 / 0 类
合计 0 类
```

同一脚本跑 `git HEAD` 版本（`ROOT=/tmp/before`）是 11 类命中，说明这套自检本身有效、也确实覆盖了上面 16 条：

```
OVL balance-factor 「20」×「树高 ≤ 1.44·log n 」=313            (x30)
OUT imbalance-ll 「20」                                          (x8)
OVL imbalance-ll 「修复：右旋（把 L 提上来）」×「高度恢复，中序不变 ✓」=10071   (x8)
OUT imbalance-rr 「10」 / 「20」                                    (x2 / x2)
OVL imbalance-rr 「修复：左旋（把 R 提上来）」×「LL↔RR 完全镜像对称 ✓」=8014   (x16)
OVL imbalance-lr 「25」×「双旋：先对 L 左旋 → 转为 」=601          (x5)
OVL imbalance-lr 「双旋：先对 L 左旋 → 转为 」×「口诀：先反向转一步，再做主旋 ✓」=13021   (x9)
OVL imbalance-rl 「右子(R)的左子树插入，BF(R」×「总览」=1458       (x20)
OVL insert-flow 「13」×「13」=722                                 (x35)
OVL deletion 「8」×「删除：可能沿途多处失衡，旋转 O」=277           (x42)
```

## 截图

`audit/` 下，文件名 `beat-采样点.png`，与该章命中的 beat@% 一一对应（都是修复后的渲染）：

```
audit/balance-factor-80.png    audit/balance-factor-100.png
audit/imbalance-ll-60.png      audit/imbalance-ll-100.png
audit/imbalance-rr-40.png      audit/imbalance-rr-100.png
audit/imbalance-lr-40.png      audit/imbalance-lr-100.png
audit/imbalance-rl-80.png      audit/imbalance-rl-100.png
audit/insert-flow-80.png       audit/insert-flow-100.png
audit/deletion-60.png          audit/deletion-80.png       audit/deletion-100.png
```

修复前的渲染可用一条命令复现（把 `git HEAD` 版本放进临时目录，其余 `lib/`、`audio/` 软链过去）：

```sh
mkdir -p /tmp/before/ch40 && cd ~/course
git show HEAD:algorithms/ch40/index.html > /tmp/before/ch40/index.html
ln -s /Users/ivywu/course/algorithms/lib /tmp/before/lib
ln -s /Users/ivywu/course/algorithms/ch40/audio /tmp/before/ch40/audio
```

## 不是缺陷、故意保留

| 现象 | 为什么不改 |
|------|-----------|
| 节点圆里的键值标签与圆本身「重叠」 | 标签在框里是正常的；`visual-audit` 只报 text×text，这类本来就不算缺陷 |
| `h=2` 小字与节点 10 的圆顶相切、`BF=0` 与圆的间距很紧 | 标注紧贴节点是这套图的既定画法，字形与字形不碰 |
| `imbalance-ll` 前／后两棵树的高度分布不一致（`10` 在根下 120px、`30` 在根下 120px 已对齐；`beforeG` 那棵是插值位置的示意，不是最终布局） | 前树是「失衡现场」的示意，布局由插入路径决定，不对齐是正常的 |
| 各 beat 的深色底板上部分 `dim` 灰字对比度偏低 | 配色问题、非重叠；且是全 44 章共性问题，改色会牵动 `verify_ch` 的变色判定，超出本次边界 |

## 未动

`lib/engine.js`、`narration.zh.json`、`audio/`、`timings`、beat 数量与顺序。
