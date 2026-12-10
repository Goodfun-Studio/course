# Mark 接线证据表（ch04 / ch05 / ch08 / ch12）

生成方式：narration.zh.json 的 `[[mark]]` 语义 = 紧跟其后那句的句首；
每个 mark 列出：时刻（timings.js 实测）/ 它开启的旁白句 / index.html 中引用它的接线。

## ch04

| beat | mark | 时刻 | 旁白句（mark 开启） | 接线（index.html） |
|---|---|---|---|---|
| intro | mark | 6.12 | 它和编辑距离是一对姐妹问题，都属于动态规划的范畴。 | tw(twins, { o: 1 }, m('mark'), 0.6); |
| intro | apps | 29.50 | LCS 被广泛应用于版本控制、基因测序、文档比对等领域。 | tw(apps, { o: 1 }, m('apps'), 0.8); |
| example | first | 3.80 | 第一眼看，两个串都有 G、T、A、B 这些字母。 | tw(h1, { o: 0.8 }, m('first') + 0.5, 0.5);; tw(h2, { o: 0.8 }, m('first') + 1.0, 0.5);; t = m('first'); |
| example | try | 11.86 | 你可能想试着手工匹配：两边都有 G，那就选 G。 | tw(hint, { o: 1 }, m('try'), 0.6); |
| example | more | 16.69 | 然后找下一个共同字母。 | tw(warning, { o: 1 }, m('more'), 0.6); |
| example | count | 23.00 | 暴力枚举会变成指数级的问题。 | tw(brute, { o: 1 }, m('count'), 0.6); |
| example | answer | 26.10 | 答案是 GTAB，长度为四。 | tw(answer, { o: 1 }, m('answer'), 0.7);; tw(answerHint, { o: 1 }, m('answer'), 0.6); |
| vs_edit | twins | 2.96 | 其实它们是双胞胎。 | tw(lcs, { o: 1 }, m('twins'), 0.5);; tw(edit, { o: 1 }, m('twins') + 0.3, 0.5); |
| vs_edit | formula | 9.81 | 编辑距离等于两个串的总长度，减去两倍的 LCS 长度。 | tw(link, { o: 0.6 }, m('formula') - 2.0, 0.4);; tw(formula, { o: 1 }, m('formula'), 0.7); |
| vs_edit | explain | 16.25 | 因为公共部分不需要改动，非公共部分要么删除，要么插入。 | tw(explain, { o: 1 }, m('explain'), 0.6); |
| vs_edit | reverse | 21.73 | 反过来，如果允许的操作只有插入和删除，编辑距离和 LCS 就完全等价了。 | tw(git, { o: 1 }, m('reverse') + 3.0, 0.7); |
| dp_state | define | 2.73 | 用 dp[i][j] 表示第一个序列的前 i 个字符，和第二个序列的前 j 个字… | tw(def, { o: 1 }, m('define'), 0.7); |
| dp_state | zero | 11.76 | 注意，i 和 j 从零开始，i 等于零表示空序列。 | tw(ex1, { o: 1 }, m('zero'), 0.5); |
| dp_state | target | 17.30 | 最终要求的答案，就是 dp[m][n]，也就是两个完整序列的 LCS 长度。 | tw(ex2, { o: 1 }, m('target'), 0.6); |
| dp_state | key | 24.50 | 关键是，怎么从小的子问题推出大的子问题？。 | tw(question, { o: 1 }, m('key') - 2.0, 0.7);; if (t > m('key')) { |
| transition | case1 | 2.75 | 如果当前两个字符相同，那它一定在 LCS 里。 | tw(case1Title, { o: 1 }, m('case1'), 0.5); |
| transition | add | 6.91 | LCS 长度就是左上角的值加一。 | tw(case1Formula, { o: 1 }, m('add'), 0.6); |
| transition | case2 | 10.29 | 如果不同呢？那这两个字符不可能同时在 LCS 里。 | tw(case2Title, { o: 1 }, m('case2'), 0.5); |
| transition | skip | 15.18 | 我们有两个选择：要么跳过第一个序列的当前字符，要么跳过第二个序列的当前字符。 | tw(case2Explain, { o: 1 }, m('skip'), 0.5); |
| transition | max | 22.14 | 选哪个呢？选让 LCS 更长的那个。 | tw(case2Formula, { o: 1 }, m('max'), 0.6); |
| transition | beauty | 36.92 | 这个转移非常优美，只有匹配和跳过两种情况，比编辑距离还简单。 | tw(beauty, { o: 1 }, m('beauty'), 0.7); |
| table_setup | draw | 2.05 | 行代表第一个序列 AGGTAB，列代表第二个序列 GXTXAYB。 | tw(seq1, { o: 1 }, m('draw'), 0.5);; tw(seq2, { o: 1 }, m('draw') + 0.6, 0.5); |
| table_setup | size | 6.76 | 和编辑距离一样，需要多加一行一列来表示空序列。 | tw(table, { o: 1 }, m('size') - 1.0, 0.7);; tw(label, { o: 1 }, m('size') - 0.4 + i * 0.1, 0.3);; tw(label, { o: 1 }, m('size') +  |
| table_setup | grid | 11.53 | 所以六个字母对七个字母，表格是七行八列。 | tw(hint, { o: 1 }, m('grid'), 0.6); |
| table_setup | cell | 16.14 | 每个格子存的是一个 LCS 长度。 | tw(target, { o: 1 }, m('cell'), 0.6);; if (t > m('cell')) { |
| base_fill | row | 1.68 | 第一行全是零，因为空序列和任何序列的 LCS 都是零。 | tw(val, { o: 1 }, m('row') + j * 0.15, 0.3); |
| base_fill | col | 7.05 | 第一列也全是零，道理相同。 | tw(val, { o: 1 }, m('col') + i * 0.15, 0.3); |
| base_fill | foundation | 10.04 | 这些零看起来平淡无奇，却是整张表的基础。 | tw(explain, { o: 1 }, m('foundation'), 0.6); |
| base_fill | ready | 14.11 | 边界填好了，就可以开始填内部了。 | tw(ready, { o: 1 }, m('ready'), 0.6); |
| inner_fill | order | 2.06 | 从左到右，从上到下。 | let t = m('order'); |
| inner_fill | first | 4.94 | 第一格，A 和 G 不相同，取上方和左方的最大值，都是零。 | tw(h1, { o: 0.8 }, m('first') + 0.5, 0.5);; tw(h2, { o: 0.8 }, m('first') + 1.0, 0.5);; t = m('first'); |
| inner_fill | second | 10.89 | 第二格，A 和 G 还是不相同，继续取零。 | tw(hl, { o: 0 }, m('second') - 2.0, 0.3); |
| inner_fill | match | 15.25 | 走到 G 和 G，字母匹配了！。 | tw(hl, { o: 0 }, m('match') - 1.0, 0.3);; t = m('match'); |
| inner_fill | inherit | 17.99 | 左上角是零，加一等于一，这就是第一次找到公共字符。 | tw(hl, { o: 0 }, m('inherit') + 1.0, 0.3); |
| inner_fill | continue | 23.48 | 继续往后，每一格都按规则填。 | t = m('continue'); |
| inner_fill | highlight | 26.55 | 相同就加一，不同就取最大。 | t = m('highlight'); |
| inner_fill | steady | 29.57 | 一格一格稳步推进，表格逐渐填满。 | if (tt > m('steady')) { |
| inner_fill | corner | 33.25 | 最后右下角填出四，就是 GTAB 的长度。 | if (tt > m('corner')) { |
| traceback | question | 2.89 | 我们知道长度是四，可具体是哪四个字母呢？。 | tw(question, { o: 1 }, m('question'), 0.6); |
| traceback | answer | 7.12 | 需要回溯。 | tw(answer, { o: 1 }, m('answer'), 0.7);; tw(answerHint, { o: 1 }, m('answer'), 0.6); |
| traceback | start | 8.60 | 从右下角出发，反向走回左上角。 | let t = m('start'); |
| traceback | rule1 | 12.26 | 如果当前格子是从左上角继承的，说明这个位置的字符是匹配的，记下来。 | if (i === 0) t = m('rule1'); |
| traceback | rule2 | 18.99 | 如果是从上方或左方来的，说明跳过了某个字符，不记录。 | else if (i === 1) t = m('rule2'); |
| traceback | path | 24.26 | 沿着这条路走，就重建出了 LCS。 | t = m('path'); |
| traceback | result | 28.06 | 对 AGGTAB 和 GXTXAYB 来说，回溯路径是：G、T、A、B，正好拼成… | tw(result, { o: 1 }, m('result'), 1.5);; const pointTimes = [m('steps'), m('transfer'), m('boundary'), m('result'), m('result') +  |
| complexity | time | 1.94 | 表格大小是 m 乘 n，每格是常数时间，所以时间复杂度是 O(mn)。 | tw(timeTitle, { o: 1 }, m('time'), 0.5);; tw(timeFormula, { o: 1 }, m('time') + 2.6, 0.6);; tw(timeExplain, { o: 1 }, m('time') +  |
| complexity | compare | 8.79 | 和暴力枚举的指数级相比，这是飞跃式的提升。 | tw(compare, { o: 1 }, m('compare'), 0.7); |
| complexity | space | 12.96 | 空间上，也是 m 乘 n。 | tw(spaceTitle, { o: 1 }, m('space'), 0.5); |
| complexity | optimize | 15.54 | 和编辑距离一样，可以用滚动数组优化到 O(min(m,n))。 | tw(spaceFormula, { o: 1 }, m('optimize'), 0.6); |
| complexity | tradeoff | 21.19 | 但要注意，空间优化后就没法回溯路径了，只能拿到 LCS 的长度。 | tw(spaceExplain, { o: 1 }, m('tradeoff'), 0.5);; if (t > m('tradeoff')) { |
| applications | git | 2.70 | Git 和 SVN 的 diff 命令，核心就是 LCS。 | { icon: '📝', name: 'Git Diff', desc: '版本对比核心算法', y: 220, t: m('git') }, |
| applications | bio | 14.11 | 生物信息学里，比对 DNA 或蛋白质序列，也用 LCS 或类似算法。 | { icon: '🧬', name: 'DNA比对', desc: '生物信息学序列分析', y: 320, t: m('bio') }, |
| applications | plagiarism | 20.41 | 文本查重，判断两篇文章有多相似，LCS 是一种简单有效的方法。 | { icon: '📄', name: '文本查重', desc: '判断文章相似度', y: 420, t: m('plagiarism') }, |
| applications | subtitle | 26.76 | 字幕时间轴对齐，翻译对照，也能用 LCS 找对应关系。 | { icon: '🎬', name: '字幕对齐', desc: '时间轴与翻译匹配', y: 520, t: m('subtitle') } |
| applications | everywhere | 32.16 | 只要涉及序列匹配，LCS 就可能派上用场。 | tw(summary, { o: 1 }, m('everywhere'), 0.8); |
| summary | review | 1.71 | 我们学了最长公共子序列，看到了它和编辑距离的联系。 | tw(review, { o: 1 }, m('review'), 0.6); |
| summary | steps | 6.79 | 定义状态：dp[i][j] 是前 i 个和前 j 个字符的 LCS 长度。 | const pointTimes = [m('steps'), m('transfer'), m('boundary'), m('result'), m('result') + 2.2]; |
| summary | transfer | 14.15 | 状态转移：相同就加一，不同就取最大。 | const pointTimes = [m('steps'), m('transfer'), m('boundary'), m('result'), m('result') + 2.2]; |
| summary | boundary | 18.46 | 边界条件：第一行第一列都是零。 | const pointTimes = [m('steps'), m('transfer'), m('boundary'), m('result'), m('result') + 2.2]; |
| summary | result | 21.79 | 填表得到长度，回溯得到序列。 | tw(result, { o: 1 }, m('result'), 1.5);; const pointTimes = [m('steps'), m('transfer'), m('boundary'), m('result'), m('result') +  |
| summary | power | 25.25 | 这就是 DP 的威力：把指数问题变成多项式问题。 | tw(power, { o: 1 }, m('power'), 0.7);; if (t > m('power')) { |
| summary | practice | 30.06 | 多做几道 DP 题，你会发现套路都差不多：定义状态，找转移，填表，回溯。 | tw(practice, { o: 1 }, m('practice'), 0.8); |

## ch05

| beat | mark | 时刻 | 旁白句（mark 开启） | 接线（index.html） |
|---|---|---|---|---|
| intro | route | 4.96 | 这背后就是大名鼎鼎的Dijkstra算法。 | tw(routeIcon, { o: 1 }, m('route'), 0.6); |
| intro | dijkstra | 8.56 | 由荷兰计算机科学家狄克斯特拉在1956年发明，只用了二十分钟构思出来。 | tw(inventor, { o: 1 }, m('dijkstra'), 0.7); |
| intro | invented | 15.31 | 今天我们一步步来理解它。 | if (t > m('invented')) { |
| graph_intro | weighted | 2.86 | 图由节点和边组成，每条边有一个权重，表示距离或代价。 | tw(graph, { o: 1 }, m('weighted'), 0.8);; tw(desc1, { o: 1 }, m('weighted') + 1.5, 0.5);; tw(desc2, { o: 1 }, m('weighted') + 3.0, |
| graph_intro | structure | 8.55 | 我们的例子：六个城市，用道路相连，数字是路程公里数。 | tw(eg, { o: 1 }, m('structure'), 0.5); |
| graph_intro | example | 13.94 | 目标是从城市A出发，找到到达每个城市的最短路径。 | tw(goal, { o: 1 }, m('example'), 0.7);; if (t > m('example')) { |
| naive | explore | 4.65 | 但路径数量会爆炸式增长，城市越多越慢。 | tw(problem, { o: 1 }, m('explore'), 0.7); |
| naive | explosion | 8.86 | Dijkstra的核心思想是贪心：每次选择当前距离最近的节点。 | tw(solution, { o: 1 }, m('explosion'), 0.7); |
| naive | greedy | 13.78 | 这个贪心策略为什么正确？。 | tw(question, { o: 1 }, m('greedy'), 0.7); |
| greedy_proof | insight | 6.41 | 因为所有边的权重都是正数，经过更多节点只会让路径更长。 | tw(strategy, { o: 1 }, m('insight') - 3.0, 0.6);; tw(insight, { o: 1 }, m('insight'), 0.5); |
| greedy_proof | positive | 11.96 | 就像高速公路只能越走越远，不会走回头路让距离变小。 | tw(proof1, { o: 1 }, m('positive') - 1.0, 0.5);; tw(proof2, { o: 1 }, m('positive'), 0.5);; tw(proof3, { o: 1 }, m('positive') + 1 |
| greedy_proof | proof | 16.95 | 这就保证了贪心策略的正确性。 | tw(analogy, { o: 1 }, m('proof'), 0.7); |
| relax | relax | 3.30 | 当我们通过节点u到达节点v时，如果dist[u] + w(u,v) 小于 dis… | tw(def, { o: 1 }, m('relax'), 0.6); |
| relax | update | 14.24 | 这就像发现了一条更近的路，立刻更新地图。 | }, m('update'), 0.001);; tw(vDist, { s: 1.4 }, m('update'), 0.3, out);; tw(vDist, { s: 1 }, m('update') + 0.3, 0.4, io); |
| relax | analogy | 18.18 | 每次松弛都可能找到更短的路径。 | tw(result, { o: 1 }, m('analogy'), 0.7); |
| priority_queue | pq | 3.01 | 每次要选「距离最近的未访问节点」，如果暴力扫描需要O(n)时间。 | tw(naive, { o: 1 }, m('pq'), 0.5); |
| priority_queue | naive_scan | 9.22 | 用最小堆实现的优先队列，每次取出最小值只需O(log n)。 | tw(heap, { o: 1 }, m('naive_scan'), 0.5);; tw(heapG, { o: 1 }, m('naive_scan') + 1.0, 0.7); |
| priority_queue | heap | 15.26 | 这把总时间复杂度从O(n²)降到了O((n+m)log n)。 | tw(complexity, { o: 1 }, m('heap'), 0.7);; if (t > m('heap')) { |
| demo_step | run | 2.00 | 起点A的距离设为0，其他所有节点设为无穷大。 | tw(title, { o: 1 }, m('run') - 1.0, 0.5);; tw(graph, { o: 1 }, m('run'), 0.5);; tw(labels, { o: 1 }, m('run') + 0.5, 0.5); |
| demo_step | init | 6.66 | 把A加入优先队列，开始循环：取出距离最小的节点，松弛它的所有邻居。 | updateDistance(labels, 'A', 0, m('init'));; updateNodeColor(graph._nodes, 'A', CURRENT, m('init') + 0.5);; tw(step, { o: 1 }, m('i |
| demo_step | loop | 13.59 | 看着距离标签一个个被更新。 | tw(loop, { o: 1 }, m('loop'), 0.6);; tw(watch, { o: 1 }, m('loop') + 1.0, 0.6); |
| demo_middle | first_step | 4.70 | C更近，先处理C。 | tw(title, { o: 1 }, m('first_step') - 2.0, 0.5);; tw(graph, { o: 1 }, m('first_step') - 1.5, 0.3);; tw(labels, { o: 1 }, m('first_ |
| demo_middle | pick_c | 7.24 | 通过C可以更新D：2加8等于10，D的距离从无穷变成10。 | updateNodeColor(graph._nodes, 'A', VISITED, m('pick_c'));; updateNodeColor(graph._nodes, 'C', CURRENT, m('pick_c') + 0.5); |
| demo_middle | update_d | 12.85 | 通过C也能更新B：2加1等于3，比直接从A走的4更近！。 | // 旧版这里写的是 updateDistance(labels, 'D', 7, m('update_d'))，旁白也念「2加5等于7」。; highlightEdge(graph._edges, 'C', 'D', EDGE_ACTIVE, m('upda |
| demo_middle | update_b | 18.43 | B的距离从4更新到3。 | highlightEdge(graph._edges, 'C', 'B', EDGE_ACTIVE, m('update_b') - 0.5);; updateDistance(labels, 'B', 3, m('update_b'));; tw(note, |
| demo_end | pick_b | 3.14 | 通过B把D从10更新到8：3加5等于8。 | updateNodeColor(graph._nodes, 'B', VISITED, m('pick_b'));; highlightEdge(graph._edges, 'B', 'D', EDGE_ACTIVE, m('pick_b') + 0.4); |
| demo_end | relax_d | 7.31 | 取出D，距离8，松弛E和F：8加2等于10，8加6等于14。 | tw(note, { o: 1 }, m('relax_d'), 0.4);; updateDistance(labels, 'D', 8, m('relax_d') + 0.3); |
| demo_end | pick_d | 13.71 | E再把F从14松弛到13：10加3等于13。 | updateNodeColor(graph._nodes, 'D', CURRENT, m('pick_d'));; highlightEdge(graph._edges, 'D', 'E', EDGE_ACTIVE, m('pick_d') + 0.3);; |
| demo_end | relax_f | 18.46 | 最终每个节点都被确定了最短距离。 | updateNodeColor(graph._nodes, 'E', CURRENT, m('relax_f'));; highlightEdge(graph._edges, 'E', 'F', EDGE_ACTIVE, m('relax_f') + 0.2) |
| demo_end | final | 21.66 | 已确定的节点用绿色标记，路径清晰呈现。 | updateNodeColor(graph._nodes, 'E', VISITED, m('final') - 0.6);; updateNodeColor(graph._nodes, 'F', VISITED, m('final') - 0.2);; tw |
| complexity | time | 6.91 | 空间复杂度：O(V+E)，存储距离数组和图。 | tw(spaceTitle, { o: 1 }, m('time'), 0.5);; tw(spaceFormula, { o: 1 }, m('time') + 2.2, 0.6); |
| complexity | space | 12.06 | 注意：Dijkstra只适用于非负权重的图。 | tw(constraint, { o: 1 }, m('space'), 0.7); |
| complexity | constraint | 15.97 | 如果有负权重，要用Bellman-Ford算法。 | tw(alternative, { o: 1 }, m('constraint'), 0.5); |
| applications | apps | 2.51 | 导航地图、网络路由协议OSPF、游戏AI寻路。 | { icon: '🗺️', name: '地图导航', desc: 'Google Maps / 高德地图', y: 240, t: m('apps') }, |
| applications | examples | 8.21 | 它也是很多算法的基础，比如A*算法就是在Dijkstra上加了启发函数。 | { icon: '🌐', name: '网络路由', desc: 'OSPF 协议', y: 340, t: m('examples') },; { icon: '🎮', name: '游戏 AI', desc: '寻路算法', y: 440, t: m('e |
| applications | astar | 14.69 | 图算法是软件工程中的必备武器。 | tw(astar, { o: 1 }, m('astar'), 0.7); |
| summary | summary | 2.27 | 初始化：起点距离0，其他无穷大。 | tw(lead, { o: 1 }, m('summary'), 0.6);; const stepMarks = [m('summary') + 1.0, m('init_summary'), m('greedy_summary'), m('greedy_s |
| summary | init_summary | 5.89 | 贪心选择：每次取距离最小的未访问节点。 | const stepMarks = [m('summary') + 1.0, m('init_summary'), m('greedy_summary'), m('greedy_summary') + 1.8, m('relax_summary')]; |
| summary | greedy_summary | 9.85 | 松弛操作：更新邻居的最短距离。 | const stepMarks = [m('summary') + 1.0, m('init_summary'), m('greedy_summary'), m('greedy_summary') + 1.8, m('relax_summary')]; |
| summary | relax_summary | 13.19 | 重复直到所有节点处理完毕。 | const stepMarks = [m('summary') + 1.0, m('init_summary'), m('greedy_summary'), m('greedy_summary') + 1.8, m('relax_summary')]; |
| summary | done | 15.99 | 贪心加优先队列，简洁而高效！。 | tw(key, { o: 1 }, m('done'), 0.7);; tw(beauty, { o: 1 }, m('done') + 1.6, 0.7);; if (t > m('done')) { |

## ch08

| beat | mark | 时刻 | 旁白句（mark 开启） | 接线（index.html） |
|---|---|---|---|---|
| intro | limitation | 4.99 | 如果图里有条路「倒贴油费」，算法就会失效。 | tw(vs, { o: 1 }, m('limitation'), 0.6); |
| intro | negative | 8.91 | Bellman-Ford算法应运而生，专门解决这个问题。 | tw(bellman, { o: 1 }, m('negative'), 0.5); |
| intro | solution | 12.88 | 它不仅能处理负权边，还能检测负权环。 | tw(support, { o: 1 }, m('solution'), 0.7); |
| negative_weight | exist | 2.86 | 当然！外汇套利就是经典例子。 | { icon: '💱', name: '外汇套利', desc: '汇率链中的获利机会', y: 250, t: m('exist') }, |
| negative_weight | forex | 6.86 | 把汇率取对数变成加法，套利机会就是负权环。 | tw(arbitrage, { o: 1 }, m('forex'), 0.6); |
| negative_weight | arbitrage | 11.71 | 还有化学反应、时间旅行悖论，都能建模成负权图。 | { icon: '⚗️', name: '化学反应', desc: '放热反应（负能量）', y: 370, t: m('arbitrage') },; { icon: '⏰', name: '时间旅行', desc: '逆向时间流动', y: 490, t: |
| negative_weight | examples | 16.75 | Dijkstra的贪心策略在这里完全失效。 | tw(note, { o: 1 }, m('examples'), 0.7); |
| why_dijkstra_fails | why | 2.26 | 看这个例子：A到B直达距离是5，但通过C绕一圈只要-2。 | tw(exG, { o: 1 }, m('why'), 0.7); |
| why_dijkstra_fails | example | 8.55 | Dijkstra的贪心会先确定B为5，之后就不再更新。 | tw(issue, { o: 1 }, m('example'), 0.6); |
| why_dijkstra_fails | greedy_stuck | 13.03 | 但通过负权边，还有更短的路径！。 | tw(better, { o: 1 }, m('greedy_stuck'), 0.7); |
| why_dijkstra_fails | better_path | 16.21 | 贪心策略的前提是「越走越远」，负权边打破了这个假设。 | tw(conclusion, { o: 1 }, m('better_path'), 0.6);; tw(broken, { o: 1 }, m('better_path') + 1.0, 0.7); |
| bellman_ford_idea | relax_all | 4.00 | 不管三七二十一，把每条边都试一遍。 | tw(step1, { o: 1 }, m('relax_all'), 0.5);; tw(step2, { o: 1 }, m('relax_all') + 1.5, 0.5); |
| bellman_ford_idea | try_all | 7.33 | 重复n减1次，n是节点数。 | tw(step3, { o: 1 }, m('try_all'), 0.5); |
| bellman_ford_idea | n_minus_1 | 10.95 | 为什么是n减1次？因为最短简单路径最多经过n减1条边。 | tw(why, { o: 1 }, m('n_minus_1'), 0.5);; tw(reason, { o: 1 }, m('n_minus_1') + 2.5, 0.7);; tw(visual, { o: 1 }, m('n_minus_1') + 4 |
| relaxation | same | 2.48 | 如果通过u到v更近，就更新dist[v]。 | tw(same, { o: 1 }, m('same'), 0.5); |
| relaxation | formula | 6.54 | 公式是：dist[v] = min(dist[v], dist[u] + w(u… | tw(formula, { o: 1 }, m('formula'), 0.6);; tw(update, { o: 1 }, m('formula') + 1.0, 0.6); |
| relaxation | equation | 15.65 | 区别在于，Dijkstra只松弛已确定节点的邻居，。 | tw(diff, { o: 1 }, m('equation'), 0.5); |
| relaxation | dijkstra_selective | 19.65 | Bellman-Ford对所有边无差别松弛。 | tw(dijkstra, { o: 1 }, m('dijkstra_selective'), 0.5);; tw(bellman, { o: 1 }, m('dijkstra_selective') + 1.0, 0.7); |
| iteration_logic | why_n_minus_1 | 2.20 | 每轮松弛最多让路径延长一条边。 | tw(logic, { o: 1 }, m('why_n_minus_1'), 0.7); |
| iteration_logic | extend_one | 5.49 | 第一轮：找到1条边的最短路径。 | { round: '第 1 轮', result: '找到 1 条边的最短路径', t: m('extend_one') }, |
| iteration_logic | round_1 | 8.70 | 第二轮：找到2条边的最短路径。 | { round: '第 2 轮', result: '找到 2 条边的最短路径', t: m('round_1') }, |
| iteration_logic | round_2 | 12.06 | n减1轮后：找到n减1条边的最短路径，这就是最长简单路径。 | { round: '...', result: '...', t: m('round_2') },; { round: '第 n-1 轮', result: '找到 n-1 条边的最短路径', t: m('round_2') + 1.5 }; tw(round |
| iteration_logic | final | 18.14 | 简单路径不重复经过节点。 | tw(final, { o: 1 }, m('final'), 0.7); |
| demo_setup | demo | 1.94 | 6个节点的有向图，包含负权边。 | tw(graph, { o: 1 }, m('demo'), 0.8); |
| demo_setup | graph | 5.20 | 起点A的距离初始化为0，其他节点为无穷大。 | tw(labels, { o: 1 }, m('graph'), 0.6); |
| demo_setup | init | 9.88 | 6个节点最多要跑5轮松弛，每轮按顺序检查所有的边。 | updateDistance(labels, 'A', 0, m('init'));; tw(initNote, { o: 1 }, m('init'), 0.6); |
| demo_setup | rounds | 15.28 | 看看距离标签怎么一步步更新。 | tw(roundNote, { o: 1 }, m('rounds'), 0.5); |
| demo_iteration | round_1_start | 1.69 | 按顺序检查每一条边。 | tw(roundHint, { o: 1 }, m('round_1_start'), 0.5); |
| demo_iteration | update_b | 8.49 | A到C，权重2，C变成2。 | { e: ['A', 'B'], mark: 'update_b',       to: ['B', 4]  }, |
| demo_iteration | update_c | 12.76 | B到D，B已经是4，4加3等于7，D从无穷变成7。 | { e: ['A', 'C'], mark: 'update_c',       to: ['C', 2]  }, |
| demo_iteration | update_bd | 19.32 | 接着C到D，-5是负数！2加负5等于-3，D从7再降到-3。 | { e: ['B', 'D'], mark: 'update_bd',      to: ['D', 7]  }, |
| demo_iteration | negative_edge | 26.62 | B到E，4加2等于6。 | { e: ['C', 'D'], mark: 'negative_edge',  to: ['D', -3] }, |
| demo_iteration | update_be | 29.91 | D到E，-3加1等于-2，比6更近。 | { e: ['B', 'E'], mark: 'update_be',      to: ['E', 6]  }, |
| demo_iteration | update_de | 34.58 | D到F，-3加4等于1。 | { e: ['D', 'E'], mark: 'update_de',      to: ['E', -2] }, |
| demo_iteration | update_df | 37.81 | E到F，-2加负1等于-3，F也降了。 | { e: ['D', 'F'], mark: 'update_df',      to: ['F', 1]  }, |
| demo_iteration | update_ef | 42.38 | 第一轮结束，B、C、D、E、F五个节点都被更新过。 | { e: ['E', 'F'], mark: 'update_ef',      to: ['F', -3] }; let t = m('update_ef') + 1.2; |
| demo_convergence | round_2 | 3.10 | 这一次每个候选值都不比现有的更小，一个距离也没有变。 | { round: '...', result: '...', t: m('round_2') },; { round: '第 n-1 轮', result: '找到 n-1 条边的最短路径', t: m('round_2') + 1.5 }; tw(round |
| demo_convergence | round_3 | 8.15 | 按规矩还要再跑几轮确认，结果依旧不变。 | tw(round3, { o: 1 }, m('round_3'), 0.6); |
| demo_convergence | converge | 12.21 | 第5轮：所有距离都不再变化，算法收敛！。 | tw(converge, { o: 1 }, m('converge'), 0.7); |
| demo_convergence | final_result | 16.44 | 绿色标记的是最终确定的最短距离。 | tw(finalDist, { o: 1 }, m('final_result'), 0.7); |
| negative_cycle | cycle | 2.34 | 负权环就是总权重为负的环路。 | tw(def, { o: 1 }, m('cycle'), 0.6);; tw(cycleG, { o: 1 }, m('cycle') + 1.2, 0.7);; tw(sum, { o: 1 }, m('cycle') + 2.8, 0.6); |
| negative_cycle | definition | 5.45 | 在环上绕一圈，距离反而减少。 | tw(paradox, { o: 1 }, m('definition'), 0.7); |
| negative_cycle | paradox | 8.41 | Bellman-Ford用第n轮松弛检测：如果还能更新距离，说明有负权环。 | tw(detection, { o: 1 }, m('paradox'), 0.7); |
| negative_cycle | detection | 14.44 | 这时候根本不存在最短路径，可以无限减小。 | tw(noPath, { o: 1 }, m('detection'), 0.6);; if (t > m('detection')) { |
| complexity | time | 5.62 | 每轮O(E)，重复V减1轮。 | tw(calculation, { o: 1 }, m('time'), 0.5); |
| complexity | calculation | 9.32 | 空间复杂度：O(V)，只需存储距离数组。 | tw(spaceTitle, { o: 1 }, m('calculation'), 0.5);; tw(spaceFormula, { o: 1 }, m('calculation') + 2.0, 0.6); |
| complexity | space | 13.96 | 比Dijkstra的O((V+E)logV)慢很多，但能处理负权边。 | tw(tradeoff, { o: 1 }, m('space'), 0.5);; tw(benefit, { o: 1 }, m('space') + 3.5, 0.7); |
| complexity | tradeoff | 19.81 | 选择哪个算法，取决于图的性质。 | tw(choice, { o: 1 }, m('tradeoff'), 0.6); |
| comparison | compare | 1.98 | Dijkstra：贪心策略，需要优先队列，不支持负权边，更快。 | tw(dijkstraTitle, { o: 1 }, m('compare'), 0.5);; let t = m('compare') + 1.0; |
| comparison | dijkstra_summary | 7.71 | Bellman-Ford：动态规划，暴力松弛，支持负权边，能检测负权环，更慢。 | tw(bellmanTitle, { o: 1 }, m('dijkstra_summary'), 0.5);; t = m('dijkstra_summary') + 1.0; |
| comparison | bellman_summary | 14.47 | 如果确定没有负权边，优先用Dijkstra。 | tw(choice, { o: 1 }, m('bellman_summary'), 0.7); |
| comparison | choice | 17.99 | 需要处理负权边或检测套利机会，用Bellman-Ford。 | tw(recommendation, { o: 1 }, m('choice'), 0.7); |
| summary | summary | 2.31 | 初始化：起点0，其他无穷大。 | let t = m('summary');; t = [m('summary'), m('init_summary'), m('relax_summary')][i]; |
| summary | init_summary | 5.65 | 重复n减1轮：对所有边执行松弛操作。 | t = [m('summary'), m('init_summary'), m('relax_summary')][i]; |
| summary | relax_summary | 9.71 | 第n轮检测：如果还能更新，说明有负权环。 | t = [m('summary'), m('init_summary'), m('relax_summary')][i]; |
| summary | cycle_summary | 14.09 | 简单但强大，负权图的标准解法！。 | tw(power, { o: 1 }, m('cycle_summary'), 0.8);; tw(emoji, { o: 1 }, m('cycle_summary') + 1.2, 0.6); |

## ch12

| beat | mark | 时刻 | 旁白句（mark 开启） | 接线（index.html） |
|---|---|---|---|---|
| intro | heap | 2.51 | 一个兼具稳定性能和高效空间的经典排序算法。 | tw(feature1, { o: 1 }, m('heap'), 0.6);; tw(feature2, { o: 1 }, m('heap') + 1.5, 0.6);; tw(feature3, { o: 1 }, m('heap') + 3.0, 0. |
| motivation | quick | 2.61 | 快速排序平均时间 O(n log n)，实际最快，但最坏情况退化到 O(n²)。 | tw(quick, { o: 1 }, m('quick'), 0.7);; tw(quickRow, { o: 1 }, m('quick'), 0.7); |
| motivation | merge | 9.80 | 归并排序保证 O(n log n)，但需要 O(n) 额外空间，不是原地排序。 | tw(merge, { o: 1 }, m('merge'), 0.7);; tw(mergeRow, { o: 1 }, m('merge'), 0.7); |
| motivation | question | 16.61 | 能否做到：既保证 O(n log n)，又是原地排序？。 | tw(question, { o: 1 }, m('question'), 0.7); |
| motivation | answer | 22.09 | 答案就是堆排序。 | tw(answer, { o: 1 }, m('answer'), 0.8, back); |
| heap-intro | complete | 2.62 | 堆是一种完全二叉树。 | tw(complete, { o: 1 }, m('complete'), 0.6);; tw(done, { o: 1 }, m('complete') - 0.5, 0.5);; tw(complete, { o: 1 }, m('complete'),  |
| heap-intro | max-heap | 9.82 | 最大堆中，每个父节点都大于等于子节点。 | tw(heapG, { o: 1 }, m('max-heap'), 0.7); |
| heap-intro | min-heap | 15.82 | 最小堆则相反，父节点小于等于子节点。 | tw(minHeapG, { o: 1 }, m('min-heap'), 0.7); |
| heap-intro | note | 21.85 | 注意，堆不要求左右子节点的大小关系。 | tw(note, { o: 1 }, m('note'), 0.6); |
| heap-array | compact | 2.62 | 不需要指针，紧凑存储。 | tw(treeG, { o: 1 }, m('compact'), 0.7);; tw(elem.g, { o: 1 }, m('compact'), 0.7);; tw(arrayG, { o: 1 }, m('compact'), 0.7); |
| heap-array | left | 5.26 | 节点 i 的左子节点在位置 2i+1。 | tw(formula1, { o: 1 }, m('left'), 0.6); |
| heap-array | right | 8.89 | 右子节点在位置 2i+2。 | tw(formula2, { o: 1 }, m('right'), 0.6); |
| heap-array | parent | 11.79 | 反过来，节点 i 的父节点在 (i-1) 除以 2。 | tw(formula3, { o: 1 }, m('parent'), 0.6); |
| heap-array | example | 16.64 | 比如索引 5 的父节点是索引 2，左子节点是 11，右子节点是 12。 | tw(example, { o: 1 }, m('example'), 0.6);; tw(node1.circle, { c_fill: HEAPIFYING }, m('example') + 1.0, 0.4);; tw(node3.circle, {  |
| heapify-concept | sift | 2.14 | 也叫下沉操作，sift down。 | tw(subtitle, { o: 1 }, m('sift'), 0.5); |
| heapify-concept | start | 4.91 | 从某个节点开始向下调整。 | tw(heapG, { o: 1 }, m('start'), 0.7);; { text: '1. 从节点 3 开始', y: 600, delay: m('start') + 0.3 }, |
| heapify-concept | compare | 7.80 | 与左右子节点比较，找出三者中的最大值。 | { text: '2. 与子节点 8, 6 比较', y: 645, delay: m('compare') },; tw(node1.circle, { c_fill: COMPARING }, m('compare'), 0.3);; tw(node2.c |
| heapify-concept | swap | 11.80 | 如果子节点更大，就交换。 | { text: '3. 8 最大，交换 3 和 8', y: 690, delay: m('swap') },; tw(node0.circle, { c_fill: SWAPPING }, m('swap'), 0.4);; tw(node1.circle, |
| heapify-concept | repeat | 14.68 | 递归执行这个过程，直到满足堆性质。 | { text: '4. 递归执行，直到满足堆性质', y: 735, delay: m('repeat') } |
| heapify-concept | time | 18.55 | 时间复杂度是 O(log n)，因为树的高度是 log n。 | tw(complexity, { o: 1 }, m('time'), 0.7); |
| build-heap | naive | 1.91 | 朴素方法是逐个插入，时间 O(n log n)。 | tw(naive, { o: 1 }, m('naive'), 0.7); |
| build-heap | smart | 6.36 | 但有更聪明的方法，时间只要 O(n)。 | tw(smart, { o: 1 }, m('smart'), 0.7); |
| build-heap | last | 10.44 | 从最后一个非叶子节点开始，也就是索引 n/2 - 1。 | tw(elem.g, { o: 1 }, m('last') + 0.4 + i * 0.12, 0.5);; tw(processG, { o: 1 }, m('last'), 0.7); |
| build-heap | why | 14.91 | 为什么从后往前？因为叶子节点本身就满足堆性质。 | { text: '3. 叶子节点已满足堆性质', y: 730, delay: m('why') } |
| build-heap | forward | 20.16 | 逐个向前，对每个节点执行堆化。 | { text: '1. 从索引 2 开始向前', y: 650, delay: m('forward') },; { text: '2. 对每个节点执行堆化', y: 690, delay: m('forward') + 1.3 }, |
| build-heap | magic | 23.60 | 神奇的是，这样时间复杂度是 O(n)，而不是 O(n log n)。 | tw(magic, { o: 1 }, m('magic'), 0.8, back); |
| build-heap | reason | 29.41 | 因为大部分节点在底层，下沉距离短。 | tw(reason, { o: 1 }, m('reason'), 0.7); |
| heap-sort-demo | array | 1.77 | 无序数组：4, 10, 3, 5, 1, 8, 2，共 7 个元素。 | tw(arrayLabel, { o: 1 }, m('array'), 0.5);; tw(elem.g, { o: 1 }, m('array'), 0.5);; tw(arrayG, { o: 1 }, m('array'), 0.5); |
| heap-sort-demo | build-start | 9.19 | 第一阶段：构建最大堆。 | tw(phase1, { o: 1 }, m('build-start'), 0.6); |
| heap-sort-demo | last-parent | 11.97 | 最后一个非叶子节点是索引 2，值是 3。 | tw(treeG, { o: 1 }, m('last-parent') - 1.2, 0.7); |
| heap-sort-demo | heapify-1 | 15.89 | 从索引 2 开始堆化。 | cmp(2, [5, 6], m('heapify-1'));; doSwap(2, 5, m('heapify-1') + 1.9); |
| heap-sort-demo | heapify-2 | 20.84 | 继续索引 1，值是 10。 | cmp(1, [3, 4], m('heapify-2'));; cmpOff(1, [3, 4], m('heapify-2') + 2.4); |
| heap-sort-demo | heapify-3 | 27.89 | 最后索引 0，值是 4。 | cmp(0, [1, 2], m('heapify-3'));; doSwap(0, 1, m('heapify-3') + 2.0); |
| heap-sort-demo | heapify-4 | 35.15 | 4 下沉到索引 1，再与 5 和 1 比较，5 更大，交换。 | cmp(1, [3, 4], m('heapify-4'));; doSwap(1, 3, m('heapify-4') + 1.0); |
| heap-sort-demo | heap-done | 40.15 | 最大堆构建完成：10, 5, 8, 4, 1, 3, 2。 | tw(heapDone, { o: 1 }, m('heap-done'), 0.7); |
| heap-sort-demo | sort-start | 49.08 | 第二阶段：排序过程。 | tw(phase2, { o: 1 }, m('sort-start') - 1.2, 0.6);; tw(phase1, { o: 0 }, m('sort-start') - 1.2, 0.5);   // 阶段一标题退场，别和「阶段二」同屏挂着 |
| heap-sort-demo | swap-1 | 51.64 | 交换根节点 10 和最后元素 2。 | doSwap(0, 6, m('swap-1'));                 // → [2,5,8,4,1,3 | 10]; markSorted(6, m('swap-1') + 0.5); |
| heap-sort-demo | heapify-root-1 | 57.19 | 对根节点 2 堆化。 | cmp(0, [1, 2], m('heapify-root-1'));; doSwap(0, 2, m('heapify-root-1') + 0.9);   // → [8,5,2,4,1,3]; doSwap(2, 5, m('heapify-root- |
| heap-sort-demo | swap-2 | 61.09 | 再次交换根节点 8 和末尾元素 2。 | doSwap(0, 5, m('swap-2'));                 // → [2,5,3,4,1 | 8,10]; markSorted(5, m('swap-2') + 0.5); |
| heap-sort-demo | heapify-root-2 | 65.64 | 堆化根节点，堆大小缩减为 5。 | cmp(0, [1, 2], m('heapify-root-2'));; doSwap(0, 1, m('heapify-root-2') + 0.9);   // → [5,2,3,4,1]; doSwap(1, 3, m('heapify-root-2' |
| heap-sort-demo | swap-3 | 68.78 | 继续交换根节点 5 和末尾。 | doSwap(0, 4, m('swap-3'));                 // → [1,4,3,2 | 5,8,10]; markSorted(4, m('swap-3') + 0.5); |
| heap-sort-demo | heapify-root-3 | 72.90 | 堆化，堆大小为 4。 | cmp(0, [1, 2], m('heapify-root-3'));; doSwap(0, 1, m('heapify-root-3') + 0.7);   // → [4,1,3,2]; doSwap(1, 3, m('heapify-root-3')  |
| heap-sort-demo | continue | 75.16 | 重复这个过程。 | tw(ffNote, { o: 1 }, m('continue'), 0.5);; snap([[0, 3], [1, 2], [2, 1], [3, 4]], m('continue'));; markSorted(3, m('continue') + 0 |
| heap-sort-demo | complete | 76.97 | 最终得到有序数组：1, 2, 3, 4, 5, 8, 10。 | tw(complete, { o: 1 }, m('complete'), 0.6);; tw(done, { o: 1 }, m('complete') - 0.5, 0.5);; tw(complete, { o: 1 }, m('complete'),  |
| algorithm | step1 | 1.96 | 第一步：构建最大堆。 | tw(step1Box, { o: 1 }, m('step1'), 0.7); |
| algorithm | step2 | 10.34 | 第二步：逐个取出最大元素。 | tw(step2Box, { o: 1 }, m('step2'), 0.7);; tw(codeText, { o: 1 }, m('step2'), 0.7); |
| algorithm | swap | 13.22 | 交换根节点和最后一个元素。 | { text: '3. 8 最大，交换 3 和 8', y: 690, delay: m('swap') },; tw(node0.circle, { c_fill: SWAPPING }, m('swap'), 0.4);; tw(node1.circle, |
| algorithm | reduce | 18.70 | 缩小堆的大小，排除已排序元素。 | breathe(l2, 'reduce'); |
| algorithm | heapify-again | 22.02 | 对新根节点执行堆化，恢复堆性质。 | breathe(l3, 'heapify-again'); |
| algorithm | repeat-sort | 25.74 | 重复这个过程 n-1 次。 | breathe(l4, 'repeat-sort'); |
| algorithm | total-time | 32.38 | 两步相加，总时间 O(n log n)。 | tw(total, { o: 1 }, m('total-time'), 0.8); |
| complexity | build | 2.25 | 构建堆的时间是 O(n)。 | tw(timeTitle, { o: 1 }, m('build'), 0.6);; tw(buildTime, { o: 1 }, m('build') + 0.8, 0.7); |
| complexity | math | 10.60 | 精确计算是 n 减去树高，约等于 O(n)。 | tw(mathNote, { o: 1 }, m('math'), 0.6); |
| complexity | extract | 14.78 | n-1 次取出最大值，每次堆化 O(log n)，这部分是 O(n log n)… | tw(extractTime, { o: 1 }, m('extract'), 0.7); |
| complexity | total | 21.25 | 总时间复杂度：O(n) 加 O(n log n)，等于 O(n log n)。 | tw(totalTime, { o: 1 }, m('total'), 0.8); |
| complexity | best-worst | 27.84 | 最好、平均、最坏情况都是 O(n log n)。 | tw(cases, { o: 1 }, m('best-worst'), 0.7); |
| complexity | space | 35.55 | 空间复杂度 O(1)，只用常数额外空间，是原地排序。 | tw(spaceTitle, { o: 1 }, m('space'), 0.6);; tw(space, { o: 1 }, m('space') + 1.5, 0.7); |
| complexity | unstable | 40.91 | 缺点是不稳定。 | tw(unstable, { o: 1 }, m('unstable'), 0.7); |
| comparison | quick | 3.84 | 快速排序：平均 O(n log n)，最坏 O(n²)。 | tw(quick, { o: 1 }, m('quick'), 0.7);; tw(quickRow, { o: 1 }, m('quick'), 0.7); |
| comparison | merge | 12.93 | 归并排序：保证 O(n log n)，稳定排序，但需要 O(n) 额外空间。 | tw(merge, { o: 1 }, m('merge'), 0.7);; tw(mergeRow, { o: 1 }, m('merge'), 0.7); |
| comparison | heap | 19.86 | 堆排序：保证 O(n log n)，原地排序，但常数因子大。 | tw(feature1, { o: 1 }, m('heap'), 0.6);; tw(feature2, { o: 1 }, m('heap') + 1.5, 0.6);; tw(feature3, { o: 1 }, m('heap') + 3.0, 0. |
| comparison | cache | 25.65 | 关键差异在缓存性能。 | tw(keyTitle, { o: 1 }, m('cache'), 0.7);; tw(cache1, { o: 1 }, m('cache') + 2.5, 0.6); |
| comparison | heap-cache | 33.05 | 堆排序是跳跃式访问，父子节点在数组中距离较远，缓存不友好。 | tw(cache2, { o: 1 }, m('heap-cache'), 0.6); |
| comparison | practice | 39.52 | 实践中，快速排序通常最快。 | tw(practice, { o: 1 }, m('practice'), 0.7); |
| applications | priority-queue | 2.15 | 第一，优先队列。 | tw(app1, { o: 1 }, m('priority-queue'), 0.7); |
| applications | topk | 12.03 | 第二，Top K 问题。 | tw(app2, { o: 1 }, m('topk'), 0.7); |
| applications | schedule | 25.40 | 第三，任务调度。 | tw(app3, { o: 1 }, m('schedule'), 0.7); |
| applications | median | 31.56 | 第四，维护动态中位数。 | tw(app4, { o: 1 }, m('median'), 0.7);; tw(summary, { o: 1 }, m('median') + 3.0, 0.6);; tw(line, { o: 0.3 }, m('median') + 5.0, 0.5 |
| why-not | theory | 3.83 | 从理论上看，O(n log n) 时间加 O(1) 空间，完美。 | tw(theory, { o: 1 }, m('theory'), 0.7);; tw(but, { o: 1 }, m('theory') + 2.0, 0.5); |
| why-not | constant | 10.26 | 但实际性能受常数因子影响。 | tw(reason1, { o: 1 }, m('constant'), 0.6); |
| why-not | cache-bad | 16.90 | 更重要的是缓存性能。 | tw(reason2, { o: 1 }, m('cache-bad'), 0.6); |
| why-not | quick-better | 26.86 | 快速排序虽然最坏 O(n²)，但实际很少发生。 | tw(reason3, { o: 1 }, m('quick-better'), 0.6); |
| why-not | when | 37.33 | 堆排序适合什么场景？严格的内存限制，必须原地排序。 | tw(when, { o: 1 }, m('when'), 0.7);; tw(conclusion, { o: 1 }, m('when') + 3.0, 0.6);; tw(line, { o: 0.3 }, m('when') + 5.0, 0.5); |
| summary | guarantee | 2.10 | 保证 O(n log n) 时间复杂度和 O(1) 空间复杂度。 | { icon: '✓', text: '保证 O(n log n) 时间和 O(1) 空间', y: 220, delay: m('guarantee'), color: SORTED }, |
| summary | heap-structure | 7.99 | 利用堆这种完全二叉树结构，用数组紧凑存储。 | { icon: '🏗️', text: '利用堆这种完全二叉树结构', y: 300, delay: m('heap-structure'), color: PRIMARY }, |
| summary | two-phase | 12.39 | 算法分两阶段：先构建堆，再逐个取出最大值。 | { icon: '⚡', text: '两阶段：构建堆 + 排序', y: 380, delay: m('two-phase'), color: HEAPIFYING }, |
| summary | heapify | 17.15 | 核心操作是堆化，时间 O(log n)。 | { icon: '🔑', text: '核心操作：堆化（O(log n)）', y: 460, delay: m('heapify'), color: HIGHLIGHT }, |
| summary | trade-off | 20.62 | 理论性能优美，但实践中要考虑缓存性能。 | { icon: '⚖️', text: '理论优美，实践需权衡', y: 540, delay: m('trade-off'), color: SWAPPING }, |
| summary | choice | 24.93 | 选择排序算法要根据实际需求。 | { icon: '🎯', text: '选择算法要根据实际需求', y: 620, delay: m('choice'), color: PRIMARY } |
| summary | end | 34.44 | 理解堆排序，也就理解了算法设计中的权衡之道。 | tw(end, { o: 1 }, m('end'), 0.8, back);; tw(thanks, { o: 1 }, m('end') + 1.6, 0.7); |
