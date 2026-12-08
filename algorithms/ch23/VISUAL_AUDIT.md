# ch23 视觉体检（文字压文字）修复记录

范围：只改 `ch23/index.html`。未动 `lib/`、未增删 beat、未动 `narration.zh.json` 的 `[[mark]]` 与文案、未重算 mp3/timings。

## 门禁（原文输出）

`cd ~/course && node algorithms/scripts/visual-audit.js ch20 ch21 ch22 ch23`

修复前：

```
ch23  ⚠︎  OVERLAP 1 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
      [OVERLAP] kosaraju-impl@100%  「const scc = [];」×「第一次 DFS: O(V+E)」相交 922px²
```

修复后：

```
ch23  ✓  OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0
```

`cd ~/course && node verify_ch.js ch23` 末行：

```
→ 比值不达标 0, 覆盖不达标 0, demo无变色 0 | JS错误: 无
```

## 逐条修复

| # | beat | 缺陷 | 根因 | 处理 |
|---|------|------|------|------|
| 1 | `kosaraju-impl` @100% | 「第一次 DFS: O(V+E)」压住代码行 `const scc = [];`，相交 922px²；同组还有「时间复杂度：O(V + E)」「第二次 DFS」「空间: O(V) 栈+标记」也都落在代码列上 | 代码列只占 `x 50–~325`、纵向 `y 120–~680`；而四条要点分别锚在 `x=200 / 400 / 600`、`y=520 / 560` 居中，全部落在代码块内部 | 四条要点统一移到代码列右侧留白 `x=480, anchor:'start'`，纵向重排为 380 / 440 / 480 / 520 四行（原 520 / 560 挤成两行） |

字号、颜色、文案、出现时刻（`m('complexity')` / `m('detail')` / `m('linear')` / `m('space')`）全部不动，只改坐标与锚点。

## 截图

`audit/` 下（before 为 `git HEAD` 版本在同一 beat/时刻的渲染）：

- `audit/kosaraju-impl-notes-before.png` → `audit/kosaraju-impl-notes.png`

## 不是缺陷、故意保留

| 现象 | 为什么不改 |
|------|-----------|
| `tarjan-impl` 里相邻两行代码包围盒纵向重叠 2.7px、占较小者 16%（十余对，如「const scc = [];」×「let u;」） | 行高与 em 盒的正常相邻，字形不碰；工具的 40%/120px² 阈值正是为排除这类而设 |
| `tarjan-demo` 的「dfn=0」×「low=0」纵向叠 1.8px、「0」×「SCC: {0,1,2}」叠 5px | 同一节点旁的两行属性、以及节点与旁注的贴边，字形不碰 |
| `scc-concept` 的序号「1/3/4」与图注「SCC1 → SCC2，但 SCC2 ↛ SCC1」叠 3.2px | 图注压在图形上的同时与节点序号贴边，叠 3.2px 不可见 |
| `applications` 里每条「标题 + 副标题」相邻行叠 6.3px（占 22–26%） | 标题与自己的说明行紧排，字形不碰 |
