# 英文版进度与操作手册（交接用）

> 最后更新：2026-12-20 · 英文版 28 章 / 235.7 分钟 · 中文站零改动

## 一、已完成（28 章，全部 6 道门禁通过、已上线）

| 章 | 主题 | beats | 时长 | 旁白来源 | 画面串来源 |
|---|---|---|---|---|---|
| 05 | Dijkstra's Shortest Path | 12 | 3.9 | 我 | 我 |
| 06 | QuickSort | 12 | 18.6 | worker | worker |
| 14 | 0-1 Knapsack | 14 | 3.5 | 我 | 我 |
| 37 | Nim and SG Functions | 14 | 5.4 | worker | worker |
| 38 | Bloom Filters | 12 | 10.4 | worker | worker |
| 39 | Maximum Bipartite Matching | 12 | 8.1 | worker | worker |
| 40 | AVL Trees | 12 | 11.8 | worker | worker |
| 41 | Linear-Time Sorting | 11 | 10.4 | worker | worker |
| 42 | Closest Pair of Points | 13 | 12.8 | 我 | 我 |
| 43 | Red-Black Trees | 13 | 13.8 | 我 | 我 |
| 44 | Weighted Bipartite Matching (KM) | 14 | 14.0 | 我 | 我 |
| 45 | Rabin-Karp Rolling Hash | 14 | 11.9 | 我 | 我 |
| 07 | Minimum Spanning Trees | 12 | 3.9 | 我 | 我 |
| 36 | Segment Intersection | 13 | 2.6 | 我 | 我 |
| 24 | Maximum Flow (Ford-Fulkerson) | 12 | 3.3 | 我 | 我 |
| 46 | NP-Completeness I | 13 | 8.5 | 我 | 我 |
| 47 | NP-Completeness II | 11 | 10.3 | worker | worker |
| 48 | Hash Tables | 12 | 9.4 | worker | worker |
| 49 | Treap & Skip Lists | 11 | 6.4 | 我 | 我 |
| 50 | Randomized Algorithms | 11 | 8.2 | worker | worker |
| 51 | The Fast Fourier Transform | 10 | 6.6 | worker | worker |
| 52 | Linear Programming | 11 | 7.7 | worker | worker |
| 10 | Merge Sort: The Model of Divide and Conquer | 11 | 2.8 | 我 | 我 |
| 11 | Binary Search | 11 | 8.6 | 我 | 我 |
| 12 | Heap Sort: Guaranteed and In Place | 13 | 8.2 | 我 | 我 |
| 13 | Topological Sort: Ordering Dependencies | 14 | 11.4 | 我 | 我 |
| 15 | Breadth-First Search | 12 | 7.5 | 我 | 我 |
| 16 | Depth-First Search | 13 | 7.9 | 我 | 我 |

## 二、剩余（24 章）

`ch01 ch02 ch03 ch04 ch08 ch09 ch17 ch17 ch18 ch19 ch20 ch21 ch22 ch23 ch25 ch26 ch27 ch28 ch29 ch30 ch31 ch32 ch33 ch34 ch35`

进度顺序：按本行从左到右（ch17 是下一个）。

**注意 ch01–ch03 特殊**：没有 `narration.zh.json`，旁白文本就是画面上的字（`T(p, '...')`），
需要从 index.html 抽中文串当旁白，且它们的 `generate_audio.py` 可能是老版本（跳过已有 mp3、无 WordBoundary）。


### 零 mark 章（纯绝对时间）的四个坑 —— ch07 / ch36 / ch24 实测

1. **`pad_tail.py` 在零 mark 章会崩**（`max()` 空集）。已加守卫，零 mark 章直接跳过补尾。
2. **手写时间轴不可整体拉伸**。`let t = 3.3; t += 1.1` 这种，字面量被放大后排到了
   *未被放大* 的 `t + 0.34` 之后，顺序颠倒 —— ch36 的 `{ }` 因此在结尾又亮回来。
   `build-en-chapter.js` 现在检测到 `t +=` / `t + 数字` 就整节跳过拉伸。
3. **beat 签名可能是 `()`，没有 `dur` 参数**。给它加 `Math.min(t, dur - 2.0)` 会得到
   `NaN` 并让整个 beat 崩（visual-audit 报 `ERROR 1`，报错信息只在 stderr）。
   改签名成 `(m, dur)` 即可。
4. **自声明 `const factor = X` 的两个陷阱**（ch24）：
   - 用法是 `8 * factor` → 可静态重算（0.9×dur / 最大乘数）。
   - 用法含 `(1.0 + i * 0.2) * factor` 表达式 → **静态算不出**，此时任何裸数字乘数
     （如 `0.5 * factor`）都是假的最大值。ch24 因此把 6.327 算成 25.776，
     5 条要点全排在 dur 之外（dead 13）。现在检测到表达式乘数就走「按中英时长比例缩放原系数」。
5. **旁白为「句子数组」的老章节**（ch24）：`narration.zh.json` 的值是 list，
   中文生成器 `'。'.join(...)`。`build_audio.py` 只吃字符串 —— 英文侧直接写合并后的整段即可。

### 交叉淡入淡出别重叠（ch36）
`{ }` 淡出用 0.2s、淡入 0.09s 后就起 → 同位置重影（画面出现 `{ ⌐B, C, D }`），
`visual-audit` 报 OVERLAP 但差值只有 25px。做法：淡出提前 0.04s、淡入推后 0.11s，
**淡出结束后才允许淡入**。

## 三、一章的标准流程（照做即可）

```bash
cd ~/course

# 1) 旁白：写 algorithms/en/chNN/narration.en.json
#    - 逐段译，**每个 [[mark]] 原名、原顺序、不可丢**（放在与中文对应位置那句之前）
#    - 校验（必须 0 问题才继续）：
python3 - <<'EOF'
import json,re
def pos(t):
    out={};c='';i=0
    while i<len(t):
        if t.startswith('[[',i):
            j=t.index(']]',i);out[t[i+2:j]]=len(c);i=j+2
        else: c+=t[i]; i+=1
    L=max(1,len(c));return {k:v/L for k,v in out.items()}
zh=json.load(open('chNN/narration.zh.json',encoding='utf-8'))
en=json.load(open('en/chNN/narration.en.json',encoding='utf-8'))
for k,v in en.items():
    zm=re.findall(r'\[\[([^\]]+)\]\]',zh[k]); em=re.findall(r'\[\[([^\]]+)\]\]',v)
    if zm!=em: print('mark 不一致',k,len(zm),len(em))
    if re.search(r'[\u4e00-\u9fff]',v): print('中文残留',k)
EOF

# 2) 画面串：先用词法器把中文串全抽出来，再逐条译
python3 algorithms/en/zhkeys.py chNN            # 列出须译的中文串（含 mark 标识符提醒）
#    写 algorithms/en/chNN/strings.en.json
#    键 = 中文原串**逐字一致**（含前导空格、全角标点、NBSP、模板里的真实换行）
#    另加 {"__title": "...", "__minutes": N}（__minutes 现已不生效，见下）
python3 algorithms/en/zhkeys.py chNN --check    # 三项自检，后两项必须都是 0

# 3) 装配 + 门禁（音频在没生成时自动合成）
bash algorithms/en/pipeline.sh chNN

# 4) 补尾（让收尾动画有地方演；有 mark 之后动画的章用 0.87，其余 0.90）
python3 algorithms/en/pad_tail.py chNN --ratio 0.90
#     ⚠ 只要动过 frames（strings.en.json / 装配），装配后必须再让 pipeline 跑一遍，
#     它内部的 ④ 步会重刷 transcript.html + 每章 <noscript> 正文 + 目录 + sitemap：
bash algorithms/en/pipeline.sh chNN
node algorithms/scripts/build-en-chapter.js chNN   # ← 单独跑会把 noscript 正文冲掉
node verify_ch.js en/chNN
node algorithms/scripts/dead-elements.js en/chNN
node algorithms/scripts/visual-audit.js en/chNN --strict

# 5) 目检（门禁替不了）：每章至少 3 张关键帧，人眼确认无残中文、无出框、无压字
node algorithms/scripts/shoot-beat.js en/chNN <beatId> 90 /tmp/x.png

# 6) 登记 + 提交（pipeline.sh 的 ④ 步已经做过这三件事，手动改过文件时才需要补跑）
node algorithms/scripts/build-transcripts.js en/chNN     # 文字稿 transcript.html
node algorithms/scripts/build-chapter-noscript.js en/chNN # 每章 <noscript> 正文（SEO）
python3 algorithms/en/build_index.py                     # 目录页从 timings 自动生成
node algorithms/scripts/build-course-seo.js              # robots + sitemap
git add -A && git commit -m "en: chNN <标题> 上线"
git push origin main
```


## 三点五、SEO 静态面（AdSense 再审时加的，别漏）

章节播放页整节课活在 `<script>` 里，关掉 JS 只剩十几个汉字 —— AdSense 把「以动画为主的网站」
明确列为不予批准的原因，所以每章现在都有一层纯文字外壳。**这些都由 `pipeline.sh` 第 ④ 步自动刷新**，
正常流程不用手动管；只有你绕过 pipeline 直接跑 `build-en-chapter.js` 时才需要手动补：

```
node algorithms/scripts/build-transcripts.js en/chNN     # 纯文字稿页 transcript.html
node algorithms/scripts/build-chapter-noscript.js en/chNN # 塞进 index.html 末尾的 <noscript> 正文
node algorithms/scripts/build-updates.js                  # 更新日志页（日期取自 git 提交）
node algorithms/scripts/build-course-seo.js               # 目录 noscript + sitemap + 首页正文
```

硬注意事项：
- `build-en-chapter.js` 会**重写整个 index.html**，在它之前注入的 `<noscript>` 会被冲掉 —— 顺序必须是「装配 → 注入」。
- 时长一律以 `audio/<lang>/timings.js` 求和为准。中文侧有 `algorithms/scripts/align-minutes.js`
  把声明时长对齐到实测（曾 33 章漂移，ch10 写 11 分钟、实测 2.8 分钟）。
- 别再把 `__minutes` 当权威：英文侧 `build-en-chapter.js` 已按 timings 实测重算封面时长。

## 四、踩过的坑（每条都真实付出过代价）

### 4.1 布局类
1. **英文比中文窄** —— 正文宽度基本相当，不要预设要重排。
2. **但窄格副标题会串行**：四列卡片每张 300–340px，副标题超过 ~20 字符就会压到隔壁。
   派活模板里要写明这条；自己译时同理。
3. **行标签也会撑破**：如「每次增广」→ `Per augmentation` 会把值列挤掉 → 用 `Per round`。
4. **文字超出画布** `visual-audit` 查不到（它只测元素相交），必须截图看。
5. **中文原版也可能有压字**：ch06 的 `stability` 字幕 y=500 正落在两行列表之间；
   ch40 的 `deletion` 三行说明过长。修源头，中英一起受益。

### 4.2 时间轴类
6. **英文 TTS 句尾没有静音**（中文有 5–10 秒），所以排在最后一个 mark 之后的动画会被
   钳到 `dur-0.8`，一秒内一起闪。用 `pad_tail.py` 按「最晚 mark 占 dur 的 ratio」补/裁。
   **不要统一补固定秒数**——第一版补 4 秒把 ch06 从 18.3 分钟撑到 20.7，白加静音。
7. **`m('x') + K` 的钳位正则要认任意函数名**：ch41 用的是 `mk_('done') + 1.5`，
   只匹配 `m(` 的旧正则漏掉，导致 `radix_demo` 一行字从未显示。
8. **「静默标记」**：ch40 的 `wrong-way`、ch41 的 9 处 `recap` 都是**没有对应旁白句**的标记，
   中文靠旧 timings 的手工值撑着，一旦重新合成音频就崩。修法：给代码加容错
   （如 ch41 的 `rec(name, dur)` 退回 `dur-3.5`），或把标记补回旁白文本（不加词）。

### 4.3 文字类
9. **撇号 `'` 会打断 JS 单引号字符串** → build 里统一换成 `’`。
10. **按长度倒序替换**，否则短串先替换会把长串拆碎（`最低` → `最low`）。
11. **三种字符串都要抓**：单引号 / 双引号 / 模板字面量；模板里的 `${k}` 要原样保留。
12. **`<html lang>` 决定界面文案**，`CHAPTER.language` 只决定音频目录。英文版必须
    `<html lang="en">`，否则画面英文、封面按钮还是「播放」。

### 4.4 worker 相关
13. **并发上限 3**：一次性派 8 条会让执行器整体挂掉（8 条同时 `executor_lost`）。
14. **派活前先探活**：一条「只回 ok」的任务，60 秒不回就自己上。
15. **worker 的产出质量可核**：mark 位置偏差 0.012–0.027，画面串 100% 逐字命中，
    而且它两次主动纠正了我在派活简报里写反的章节标题。

### 4.5 目检与截图类
22. **`shoot-beat.js` 第三个参数是百分比，不是秒**（`... intro 85 out.png` = beat 进度 85%）。
    写 `12` 会截到 12% 处的画面，看起来像「元素一个都没出现」——别误判成动画被排到了 dur 之外，
    更不要为此去改装配器。核对办法：看生成文件里 `tw(...)` 的第三个参数，
    或改用 `?beat=N&t=秒` 直接 seek。
23. **「同一行三个 ✓」的节英文容易撞行**（ch10 intro）：中间项超过 ~19 字符
    （`✓ O(n log n) guaranteed`）就压上右边项。改短即过：
    `✓ Always O(n log n)` + `✓ External sort`，`visual-audit` 从 OVERLAP 2 → 0。
    这种情况只改译文措辞，不动源码布局。
24. **中文 mark 名必须保留，且装配器的「残留中文」检查要放过它**（ch11 首次遇到）：
    `m('防溢出')` / `{ mark: '简洁' }` 里的中文是时间轴锚点名，必须和中文旁白 `[[防溢出]]` 逐字一致，
    **不能当画面文字去译**，否则 mark 永远对不上、那一行字永远不出现。
    `strings.en.json` 里不要出现这些裸键（只给含它的完整画面串一个键）。
    装配器的残留检查曾经把 `m('简洁')` 当成「残留中文 1 条」报错，已在检查前先抹掉
    `m('…')` 与 `mark: '…'` 两处标识符位置（标识符不是屏幕文案）。
25. **「名字双语」题头的章，英文版会出现重影**（ch11）：中文版标题「二分查找」+ 副标题
    「Binary Search」是教学性对照；英文化后标题与副标题都是 `Binary Search`。
    画面串只认中文键，改不了这行（源码里本来就是英文），暂时保留。
    若要治，得给装配器加一个小钩子（如 `__fixups`），否则手改 `en/chNN/index.html` 会被下次装配覆盖。
26. **图节点标签在源码里被截成 2 个字**（ch13 `drawGraphNode` 用 `name.substring(0, 2)`）：
    把「数据结构」译成 `Data structures` 会显示成 `Da`。节点的英文名必须**直接给 2 字符**
    （ch13 用 MA / PG / DS / AL / OS / CP / AA），且这些名字同时是 `courses` 的键、`deps`
    的端点、以及每条边的键 `起点-终点` —— 三种用法一起换，边的键要单独给条目
    （`数学-数据结构` → `MA-DS`），否则删边时找错 key，动画会静默失效。
27. **同一个中文字面量被用在两处时，译文要同时读得通**（ch15）：「特性」既是 beat 标题、
    又是对比表的列头，我译成 `BFS vs DFS` 后页面顶部和表头各出现一次，像标题重复。
    改成 `Traits` 两处都对。**译完对着截图核一遍标题/表头位置**，这类重复只有看图才发现。
28. **`pad_tail.py --ratio` 会把「画面早于旁白结束」的 beat 拦腰截断**（ch12 intro 实例）：
    intro 只有一个 mark 在 1.1s，而旁白还有 8 秒；`want = last/0.9` 会把 mp3 裁到 1.3s，
    整段旁白消失。已加两道守卫：最晚 mark 占比 < 0.5 的 beat 直接跳过；一次不裁掉当前时长的 25% 以上。
    推论：**不要对每章无脑跑 pad_tail**。先 `--check` 看一眼，只有「画面演完 ≈ 旁白说完」的章才该跑。
29. **`build-course-seo.js` 曾经每跑一次给 `algorithms/index.html` 多加 2 个空行**（已修）：
    它只摘 `<noscript>` 块本体，块前后残留的空行越积越多（实测积了 36 行）。
    现在摘块时一并吃掉前后空行、插回时统一写成 `</main>\n\n<块>\n\n`，已验二遍幂等。
    注意：该脚本会重写中文目录页的空白，**但不动任何章节内容**。

30. **`build-en-chapter.js` 单独跑会冲掉 SEO 静态面**（2026-12 起）：装配器会整份重写
    `en/chNN/index.html`，把 `<!-- chapter-noscript:start … :end -->` 那块给爬虫/AdSense 看的
    正文冲掉，`transcript.html` 也留在旧内容。pipeline.sh 的 ④ 步会自动补
    （`build-transcripts.js` + `build-chapter-noscript.js` + 目录 + sitemap），
    **所以改了字符串就直接 `bash algorithms/en/pipeline.sh chNN`，别只跑装配器**。
    工具栏的「Transcript」按钮和封面的「Read the full transcript →」是 `lib/engine.js`
    按 `<html lang>` 注入的，不在章节 HTML 里，不用逐章处理。
## 五、工具清单（`algorithms/en/` 与 `algorithms/scripts/`）

| 文件 | 作用 |
|---|---|
| `en/zhkeys.py <ch> [--all\|--check]` | 词法扫描抽中文画面串 + 覆盖自检（三项：条目数/键找不到/未覆盖） |
| `en/build_audio.py <ch>` | 英文 TTS（en-US-AndrewNeural）+ WordBoundary 时间轴 |
| `en/pad_tail.py <ch> [--ratio R] [--check]` | 按「最晚 mark 占 dur」自适应补/裁尾部静音 |
| `en/merge_parts.py <ch>` | 分段旁白合并 + 四重校验（段数 / mark 顺序 / 中文 / 重排） |
| `en/build_index.py` | 英文目录页从各章 timings 自动生成 |
| `en/pipeline.sh <ch...>` | 音频 → 装配 → 门禁 一条命令 |
| `scripts/build-en-chapter.js <ch>` | 按 strings.en.json 装配（倒序替换 / 路径 / 钳位 / 残留检查） |
| `scripts/build-course-seo.js` | robots + sitemap + 中文目录页的 `<noscript>` 静态索引 |
| `scripts/play-smoke.js <ch...>` | 真实播放冒烟（含界面语言检查） |

## 六、门禁六项（每章必须全绿）

`verify_ch`（比值/覆盖/变色）· `visual-audit --strict`（重叠/出界/原点）·
`dead-elements`（从未显示）· `contrast-audit`（WCAG <2.0）·
`play-smoke`（真实播放 + 界面语言）· `tween-args`（t0/dur 写反）

另有 `ship-check.js chNN` 一键跑 11 项（含音频真实性、timings 格式、目录登记、DESIGN.md 对账），
但 `ship-check` 的目录登记/设计文档两项对 `en/chNN` 不适用，英文版用上面六项。