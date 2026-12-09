# ch25 时间轴映射表（旧绝对秒 → 新 m('mark')）

由 `git diff HEAD -- ch25/index.html` 生成；`at()` 为 beat 内计数器闭包（query_demo/lazy_demo 建树用），
`rowMarks[i]`/`appMarks[i]`/`pointMarks[i]` 为按行轮转的 mark 数组。

## intro

| 元素 | 旧写法 | 新写法 |
|---|---|---|
| `title` | `15.83` | `tl(title, m('arrays', -2.72), { o: 1 });` |
| `problem1` | `15.83` | `tl(problem1, m('arrays'), { o: 1 });` |
| `problem2` | `15.83` | `tl(problem2, m('arrays', 1.1), { o: 1 });` |
| `problem3` | `15.83` | `tl(problem3, m('arrays', 2.0), { o: 1 });` |
| `naive` | `19.01` | `tl(naive, m('operations'), { o: 1 });` |
| `solution` | `19.01` | `tl(solution, m('naive'), { o: 1 });` |
## problem

| 元素 | 旧写法 | 新写法 |
|---|---|---|
| `title` | `17.62` | `tl(title, m('problem', -0.75), { o: 1 });` |
| `arrayVis.g` | `17.62` | `tl(arrayVis.g, m('problem'), { o: 1 });` |
| `op1Label` | `17.62` | `tl(op1Label, m('two_ops'), { o: 1 });` |
| `arrayVis.cells[i].rect` | `10.58` | `tl(arrayVis.cells[i].rect, m('two_ops', 0.5 + idx * 0.25), { fill: COLOR_QUERY_PATH });` |
| `result1` | `17.62` | `tl(result1, m('two_ops', 2.2), { o: 1 });` |
| `op2Label` | `17.62` | `tl(op2Label, m('query'), { o: 1 });` |
| `arrayVis.cells[2].rect` | `10.58` | `tl(arrayVis.cells[2].rect, m('query', 0.9), { fill: COLOR_NODE_ACTIVE });` |
| `arrayVis.cells[2].text` | `10.58` | `tl(arrayVis.cells[2].text, m('query', 1.1), { textContent: '7' });` |
| `problem` | `21.15` | `tl(problem, m('update'), { o: 1 });` |
| `dilem` | `(新增)` | `tl(dilem, m('dilemma'), { o: 1 });` |
| `direct` | `(新增)` | `tl(direct, m('direct'), { o: 1 });` |
| `need` | `21.15` | `tl(need, m('prefix'), { o: 1 });` |
## structure

| 元素 | 旧写法 | 新写法 |
|---|---|---|
| `title` | `14.22` | `tl(title, m('tree', -2.1), { o: 1 });` |
| `root.g` | `14.22` | `tl(root.g, m('node_info'), { o: 1 });` |
| `left1.g` | `14.22` | `tl(left1.g, m('root', 0.4), { o: 1 });` |
| `right1.g` | `14.22` | `tl(right1.g, m('root', 0.7), { o: 1 });` |
| `line1` | `8.53` | `tl(line1, m('root'), { o: 1 });` |
| `line2` | `8.53` | `tl(line2, m('root'), { o: 1 });` |
| `leaf1.g` | `11.38` | `tl(leaf1.g, m('split', 0.5), { o: 1 });` |
| `leaf2.g` | `11.38` | `tl(leaf2.g, m('split', 0.8), { o: 1 });` |
| `leaf3.g` | `11.38` | `tl(leaf3.g, m('split', 1.1), { o: 1 });` |
| `line3` | `8.53` | `tl(line3, m('split'), { o: 1 });` |
| `line4` | `8.53` | `tl(line4, m('split', 0.1), { o: 1 });` |
| `line5` | `8.53` | `tl(line5, m('split', 0.2), { o: 1 });` |
| `desc1` | `14.22` | `tl(desc1, m('tree'), { o: 1 });` |
| `desc2` | `17.06` | `tl(desc2, m('leaf'), { o: 1 });` |
| `desc2` | `(新增)` | `tl(desc2, m('height'), { fill: COLOR_NODE_VISITED });` |
## build_intro

| 元素 | 旧写法 | 新写法 |
|---|---|---|
| `title` | `'<'` | `tl(title, m('build', -1.5), { o: 1 });` |
| `arrLabel` | `'>1.65'` | `tl(arrLabel, m('build'), { o: 1 });` |
| `arrayVis.g` | `'>1.10'` | `tl(arrayVis.g, m('build', 0.3), { o: 1 });` |
| `strategy` | `'>2.76'` | `tl(strategy, m('array'), { o: 1 });` |
| `step1` | `'>1.65'` | `tl(step1, m('bottom_up'), { o: 1 });` |
| `step2` | `'>1.10'` | `tl(step2, m('sum'), { o: 1 });` |
| `step3` | `'>1.10'` | `tl(step3, m('bottom_up', 1.2), { o: 1 });` |
| `note` | `'>2.21'` | `tl(note, m('from_leaf'), { o: 1 });` |
## build_demo

| 元素 | 旧写法 | 新写法 |
|---|---|---|
| `title` | `21.08` | `tl(title, m('start', -1.5), { o: 1 });` |
| `arrayVis.g` | `21.08` | `tl(arrayVis.g, m('start'), { o: 1 });` |
| `fmt` | `(新增)` | `tl(fmt, m('leaves'), { o: 1 });` |
| `node.g` | `16.87` | `tl(node.g, m('start', 0.5 + i * 0.42), { o: 1 });` |
| `node.g` | `16.87` | `tl(node.g, m('format', i * 0.55), { o: 1 });` |
| `line1` | `12.65` | `tl(line1, m('format', 0.3 + i * 0.55), { o: 1 });` |
| `line2` | `12.65` | `tl(line2, m('format', 0.75 + i * 0.55), { o: 1 });` |
| `node.valueText` | `16.87` | `tl(node.valueText, m('merge_up', i * 0.5), { textContent: data.value });` |
| `node.rect` | `12.65` | `tl(node.rect, m('merge_up', 0.25 + i * 0.5), { fill: COLOR_NODE_VISITED });` |
| `node1.g` | `16.87` | `tl(node1.g, m('union'), { o: 1 });` |
| `line1_1` | `12.65` | `tl(line1_1, m('union', 0.4), { o: 1 });` |
| `line1_2` | `12.65` | `tl(line1_2, m('union', 0.8), { o: 1 });` |
| `node1.valueText` | `16.87` | `tl(node1.valueText, m('union', 1.5), { textContent: '16' });` |
| `node1.rect` | `12.65` | `tl(node1.rect, m('union', 1.8), { fill: COLOR_NODE_VISITED });` |
| `node2.g` | `16.87` | `tl(node2.g, m('add'), { o: 1 });` |
| `line2_1` | `12.65` | `tl(line2_1, m('add', 0.4), { o: 1 });` |
| `line2_2` | `12.65` | `tl(line2_2, m('add', 0.8), { o: 1 });` |
| `node2.valueText` | `16.87` | `tl(node2.valueText, m('add', 1.5), { textContent: '32' });` |
| `node2.rect` | `12.65` | `tl(node2.rect, m('add', 1.8), { fill: COLOR_NODE_VISITED });` |
| `root.g` | `21.08` | `tl(root.g, m('add', 2.3), { o: 1 });` |
| `rootLine1` | `16.87` | `tl(rootLine1, m('add', 2.7), { o: 1 });` |
| `rootLine2` | `16.87` | `tl(rootLine2, m('add', 3.0), { o: 1 });` |
| `root.valueText` | `21.08` | `tl(root.valueText, m('animate'), { textContent: '36' });` |
| `root.rect` | `16.87` | `tl(root.rect, m('animate', 0.5), { fill: COLOR_NODE_ACTIVE });` |
| `complete` | `25.30` | `tl(complete, m('animate', 2.1), { o: 1 });` |
## query_intro

| 元素 | 旧写法 | 新写法 |
|---|---|---|
| `title` | `14.49` | `tl(title, m('query_strategy', -1.2), { o: 1 });` |
| `target` | `14.49` | `tl(target, m('query_strategy'), { o: 1 });` |
| `step1` | `14.49` | `tl(step1, m('target'), { o: 1 });` |
| `step2` | `14.49` | `tl(step2, m('from_root'), { o: 1 });` |
| `step2b` | `14.49` | `tl(step2b, m('from_root', 0.35), { o: 1 });` |
| `step3` | `14.49` | `tl(step3, m('contained'), { o: 1 });` |
| `step4` | `14.49` | `tl(step4, m('recurse'), { o: 1 });` |
| `complexity` | `17.39` | `tl(complexity, m('merge'), { o: 1 });` |
## query_demo

| 元素 | 旧写法 | 新写法 |
|---|---|---|
| `title` | `24.09` | `tl(title, m('query_start', -1.5), { o: 1 });` |
| `root.g` | `19.29` | `tl(root.g, at(), { o: 1 });` |
| `node_02.g` | `19.29` | `tl(node_02.g, at(), { o: 1 });` |
| `node_35.g` | `19.29` | `tl(node_35.g, at(), { o: 1 });` |
| `line_r_l` | `14.46` | `tl(line_r_l, at(), { o: 1 });` |
| `line_r_r` | `14.46` | `tl(line_r_r, at(), { o: 1 });` |
| `node_01.g` | `19.29` | `tl(node_01.g, at(), { o: 1 });` |
| `node_22.g` | `19.29` | `tl(node_22.g, at(), { o: 1 });` |
| `line_02_01` | `14.46` | `tl(line_02_01, at(), { o: 1 });` |
| `line_02_22` | `14.46` | `tl(line_02_22, at(), { o: 1 });` |
| `node_34.g` | `19.29` | `tl(node_34.g, at(), { o: 1 });` |
| `node_55.g` | `19.29` | `tl(node_55.g, at(), { o: 1 });` |
| `line_35_34` | `14.46` | `tl(line_35_34, at(), { o: 1 });` |
| `line_35_55` | `14.46` | `tl(line_35_55, at(), { o: 1 });` |
| `node_00.g` | `14.46` | `tl(node_00.g, at(), { o: 1 });` |
| `node_11.g` | `14.46` | `tl(node_11.g, at(), { o: 1 });` |
| `node_33.g` | `14.46` | `tl(node_33.g, at(), { o: 1 });` |
| `node_44.g` | `14.46` | `tl(node_44.g, at(), { o: 1 });` |
| `line_01_00` | `14.46` | `tl(line_01_00, at(), { o: 1 });` |
| `line_01_11` | `14.46` | `tl(line_01_11, at(), { o: 1 });` |
| `line_34_33` | `14.46` | `tl(line_34_33, at(), { o: 1 });` |
| `line_34_44` | `14.46` | `tl(line_34_44, at(), { o: 1 });` |
| `root.rect` | `19.29` | `tl(root.rect, m('query_range'), { fill: COLOR_QUERY_PATH });` |
| `node_02.rect` | `19.29` | `tl(node_02.rect, m('root_check'), { fill: COLOR_QUERY_PATH });` |
| `line_r_l` | `14.46` | `tl(line_r_l, m('root_check'), { stroke: COLOR_QUERY_PATH, 'stroke-width': 3 });` |
| `node_35.rect` | `24.09` | `tl(node_35.rect, m('left_tree'), { fill: COLOR_NODE_ACTIVE });` |
| `line_r_r` | `14.46` | `tl(line_r_r, m('left_tree'), { stroke: COLOR_NODE_ACTIVE, 'stroke-width': 3 });` |
| `match1` | `24.09` | `tl(match1, m('left_tree', 0.5), { o: 1 });` |
| `node_22.rect` | `24.09` | `tl(node_22.rect, m('right_match'), { fill: COLOR_NODE_ACTIVE });` |
| `line_02_22` | `14.46` | `tl(line_02_22, m('right_match'), { stroke: COLOR_NODE_ACTIVE, 'stroke-width': 3 });` |
| `match2` | `24.09` | `tl(match2, m('right_match', 0.5), { o: 1 });` |
| `line_r_l` | `(新增)` | `tl(line_r_l, m('left_result'), { stroke: COLOR_HIGHLIGHT, 'stroke-width': 4 });` |
| `result` | `28.92` | `tl(result, m('highlight'), { o: 1 });` |
| `note` | `24.09` | `tl(note, m('sum_result'), { o: 1 });` |
## update_point

| 元素 | 旧写法 | 新写法 |
|---|---|---|
| `title` | `14.70` | `tl(title, m('point_update', -1.7), { o: 1 });` |
| `operation` | `14.70` | `tl(operation, m('point_update'), { o: 1 });` |
| `step1` | `14.70` | `tl(step1, m('position'), { o: 1 });` |
| `step2` | `14.70` | `tl(step2, m('find_leaf'), { o: 1 });` |
| `step3` | `14.70` | `tl(step3, m('modify'), { o: 1 });` |
| `pathLabel` | `14.70` | `tl(pathLabel, m('update_ancestors'), { o: 1 });` |
| `path` | `17.64` | `tl(path, m('update_ancestors', 1.0), { o: 1 });` |
| `complexity` | `17.64` | `tl(complexity, m('complexity'), { o: 1 });` |
| `pathLabel` | `(新增)` | `tl(pathLabel, m('path_update'), { fill: COLOR_NODE_ACTIVE });` |
## lazy_intro

| 元素 | 旧写法 | 新写法 |
|---|---|---|
| `title` | `17.34` | `tl(title, m('range_update', -1.3), { o: 1 });` |
| `problem` | `17.34` | `tl(problem, m('range_update'), { o: 1 });` |
| `challenge` | `17.34` | `tl(challenge, m('range_update', 1.5), { o: 1 });` |
| `naive` | `17.34` | `tl(naive, m('add_x'), { o: 1 });` |
| `solution` | `17.34` | `tl(solution, m('naive_update'), { o: 1 });` |
| `idea1` | `17.34` | `tl(idea1, m('lazy'), { o: 1 });` |
| `idea2` | `17.34` | `tl(idea2, m('mark'), { o: 1 });` |
| `idea3` | `17.34` | `tl(idea3, m('delay'), { o: 1 });` |
| `benefit` | `20.81` | `tl(benefit, m('push_down'), { o: 1 });` |
## lazy_demo

| 元素 | 旧写法 | 新写法 |
|---|---|---|
| `title` | `18.79` | `tl(title, m('lazy_example', -1.2), { o: 1 });` |
| `operation` | `18.79` | `tl(operation, m('lazy_example'), { o: 1 });` |
| `root.g` | `15.04` | `tl(root.g, at(), { o: 1 });` |
| `node_02.g` | `15.04` | `tl(node_02.g, at(), { o: 1 });` |
| `node_35.g` | `15.04` | `tl(node_35.g, at(), { o: 1 });` |
| `line1` | `11.28` | `tl(line1, at(), { o: 1 });` |
| `line2` | `11.28` | `tl(line2, at(), { o: 1 });` |
| `node_01.g` | `11.28` | `tl(node_01.g, at(), { o: 1 });` |
| `node_22.g` | `11.28` | `tl(node_22.g, at(), { o: 1 });` |
| `node_34.g` | `11.28` | `tl(node_34.g, at(), { o: 1 });` |
| `node_55.g` | `11.28` | `tl(node_55.g, at(), { o: 1 });` |
| `line3` | `11.28` | `tl(line3, at(), { o: 1 });` |
| `line4` | `11.28` | `tl(line4, at(), { o: 1 });` |
| `line5` | `11.28` | `tl(line5, at(), { o: 1 });` |
| `line6` | `11.28` | `tl(line6, at(), { o: 1 });` |
| `node_22.rect` | `18.79` | `tl(node_22.rect, m('cover'), { fill: COLOR_NODE_ACTIVE });` |
| `node_34.rect` | `18.79` | `tl(node_34.rect, m('cover', 0.5), { fill: COLOR_NODE_ACTIVE });` |
| `lazy1` | `18.79` | `tl(lazy1, m('cover', 1.3), { o: 1 });` |
| `lazy2` | `18.79` | `tl(lazy2, m('cover', 1.6), { o: 1 });` |
| `node_22.valueText` | `15.04` | `tl(node_22.valueText, m('mark_nodes'), { textContent: '7' });` |
| `node_34.valueText` | `15.04` | `tl(node_34.valueText, m('mark_nodes', 0.5), { textContent: '20' });` |
| `explain` | `18.79` | `tl(explain, m('update_sum'), { o: 1 });` |
| `node_22.rect` | `(新增)` | `tl(node_22.rect, m('defer'), { stroke: COLOR_HIGHLIGHT });` |
| `node_34.rect` | `(新增)` | `tl(node_34.rect, m('defer'), { stroke: COLOR_HIGHLIGHT });` |
| `node_22.rect` | `(新增)` | `tl(node_22.rect, m('later'), { fill: COLOR_NODE_VISITED });` |
| `node_34.rect` | `(新增)` | `tl(node_34.rect, m('later'), { fill: COLOR_NODE_VISITED });` |
| `note` | `22.55` | `tl(note, m('push'), { o: 1 });` |
## implementation

| 元素 | 旧写法 | 新写法 |
|---|---|---|
| `title` | `18.00` | `tl(title, m('impl', -1.35), { o: 1 });` |
| `tech1` | `18.00` | `tl(tech1, m('impl'), { o: 1 });` |
| `detail1` | `18.00` | `tl(detail1, m('array_tree'), { o: 1 });` |
| `detail2` | `18.00` | `tl(detail2, m('array_tree', 1.8), { o: 1 });` |
| `tech2` | `18.00` | `tl(tech2, m('indexing'), { o: 1 });` |
| `tech3` | `18.00` | `tl(tech3, m('space'), { o: 1 });` |
| `text` | `18.00` | `tl(text, m('space', 0.6 + i * 0.7), { o: 1 });` |
| `lazy` | `21.60` | `tl(lazy, m('functions'), { o: 1 });` |
| `lazy` | `(新增)` | `tl(lazy, m('lazy_array'), { fill: COLOR_HIGHLIGHT });` |
## complexity

| 元素 | 旧写法 | 新写法 |
|---|---|---|
| `title` | `20.45` | `tl(title, m('complexity_summary', -1.5), { o: 1 });` |
| `labelText` | `16.36` | `tl(labelText, m(rowMarks[i]), { o: 1 });` |
| `complexityText` | `16.36` | `tl(complexityText, m(rowMarks[i], 0.5), { o: 1 });` |
| `descText` | `16.36` | `tl(descText, m(rowMarks[i], 0.9), { o: 1 });` |
| `conclusion` | `24.54` | `tl(conclusion, m('space_complexity'), { o: 1 });` |
## applications

| 元素 | 旧写法 | 新写法 |
|---|---|---|
| `title` | `17.64` | `tl(title, m('applications', -1.83), { o: 1 });` |
| `titleText` | `17.64` | `tl(titleText, m(appMarks[i]), { o: 1 });` |
| `descText` | `17.64` | `tl(descText, m(appMarks[i], 0.5), { o: 1 });` |
| `summary` | `17.64` | `tl(summary, m('sweep'), { o: 1 });` |
| `conclusion` | `21.17` | `tl(conclusion, m('dynamic'), { o: 1 });` |
## vs_fenwick

| 元素 | 旧写法 | 新写法 |
|---|---|---|
| `title` | `23.54` | `tl(title, m('comparison', -1.9), { o: 1 });` |
| `header1` | `23.54` | `tl(header1, m('comparison', -1.7), { o: 1 });` |
| `header2` | `23.54` | `tl(header2, m('comparison', -1.4), { o: 1 });` |
| `aspectText` | `18.84` | `tl(aspectText, m(rowMarks[i]), { o: 1 });` |
| `segText` | `18.84` | `tl(segText, m(rowMarks[i], 0.4), { o: 1 });` |
| `fenText` | `18.84` | `tl(fenText, m(rowMarks[i], 0.6), { o: 1 });` |
| `suggestion` | `23.54` | `tl(suggestion, m('simplicity'), { o: 1 });` |
| `suggestion2` | `28.25` | `tl(suggestion2, m('suggestion'), { o: 1 });` |
## summary

| 元素 | 旧写法 | 新写法 |
|---|---|---|
| `title` | `19.33` | `tl(title, m('summary', -2.27), { o: 1 });` |
| `text` | `16.08` | `tl(text, m(pointMarks[i]), { o: 1 });` |
| `conclusion` | `22.53` | `tl(conclusion, m('balance'), { o: 1 });` |

说明：query_demo 中 `at()` = `m('query_start') + (treeStep++) * 0.11`（21 个树元素铺满 query_start 窗口）；
lazy_demo 中 `at()` = `m('range_add') + (treeStep++) * 0.25`（13 个树元素）。