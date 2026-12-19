#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从中文源章 index.html 抽出全部含中文的字符串字面量，并校验 strings.en.json 的覆盖。

用法:
  python3 algorithms/en/zhkeys.py ch13            # 列出全部「须翻译」的中文串（保序、去重）
  python3 algorithms/en/zhkeys.py ch13 --all      # 连 mark 标识符一起列出
  python3 algorithms/en/zhkeys.py ch13 --check    # 三项自检：条目数 / 键找不到 / 未覆盖

为什么不用「先删 // 注释再正则抠引号」那种做法（踩过）：
  源码里本来就有字符串包含 `//`（`mid = left + (right-left)//2` 这种），朴素地按 `//`
  截断会咬掉半行，引号配对随之错位，后面的字面量全部抽不出来 —— ch11 因此只抽出
  72 条（实际 121 条）。本脚本走真词法扫描：逐字符前进，维护「注释 / 引号」状态。

两个坑（见 HANDOFF 4.3 / 4.5）：
  · 模板字面量（反引号）里的中文串可能跨行，strings.en.json 的键要用**真实换行**，
    不能写成 `\\n` 两个字符（ch12 的 heap_sort 代码块就踩过）。
  · `m('防溢出')` / `{ mark: '简洁' }` 里的中文是时间轴锚点名，不是画面文案：
    不许翻译（要和中文旁白 [[防溢出]] 逐字一致），本脚本默认把它们排除在「须译」之外。
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))       # algorithms/en
ALG = os.path.dirname(ROOT)                             # algorithms
CJK = re.compile(r'[\u4e00-\u9fff]')


def scan(src):
    """真词法扫描：返回 [(字面量原文, 引号类型)]，注释和代码符号一律跳过。"""
    out, i, n = [], 0, len(src)
    while i < n:
        c = src[i]
        if c == '/' and i + 1 < n and src[i + 1] == '/':
            j = src.find('\n', i)
            i = n if j < 0 else j + 1
            continue
        if c == '/' and i + 1 < n and src[i + 1] == '*':
            j = src.find('*/', i + 2)
            i = n if j < 0 else j + 2
            continue
        if c in '\'"`':
            q, j, buf = c, i + 1, []
            while j < n:
                if src[j] == '\\':
                    buf.append(src[j:j + 2]); j += 2; continue
                if src[j] == q:
                    break
                buf.append(src[j]); j += 1
            out.append((''.join(buf), q))
            i = j + 1
            continue
        i += 1
    return out


def mark_ids(src):
    """被当作时间轴锚点在用的中文串（m('x') 与 { mark: 'x' }）。"""
    ids = set()
    for m in re.finditer(r"\bm\s*\(\s*'((?:[^'\\]|\\.)*)'\s*\)", src):
        ids.add(m.group(1))
    for m in re.finditer(r"\bmark\s*:\s*'((?:[^'\\]|\\.)*)'", src):
        ids.add(m.group(1))
    return ids


def zh_literals(src, drop=None):
    """含中文的字面量（去重、保序）；drop 里的串（mark 标识符）默认剔除。"""
    seen = []
    for lit, _q in scan(src):
        if not CJK.search(lit) or lit in seen:
            continue
        if drop and lit in drop:
            continue
        seen.append(lit)
    return seen


def main():
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(2)
    ch = sys.argv[1]
    src = open(os.path.join(ALG, ch, 'index.html'), encoding='utf-8').read()
    ids = mark_ids(src)

    if '--check' in sys.argv:
        mapf = os.path.join(ROOT, ch, 'strings.en.json')
        if not os.path.exists(mapf):
            print(f'{ch}: 缺 {mapf}'); sys.exit(1)
        smap = json.load(open(mapf, encoding='utf-8'))
        keys = [k for k in smap if not k.startswith('__')]
        print(f'字符串条目数: {len(keys)}')
        miss = [k for k in keys if k not in src]
        print(f'键在源码里找不到: {len(miss)}')
        for k in miss:
            print('   ·', repr(k))
        s = src
        for k, v in sorted(smap.items(), key=lambda kv: -len(kv[0])):
            s = s.replace(k, str(v).replace("'", '’'))
        left = zh_literals(s, drop=ids)
        print(f'源码中文串未覆盖: {len(left)}  (须译共 {len(zh_literals(src, drop=ids))} 条)')
        for v in left:
            print('   ✗', repr(v))
        return

    shown = zh_literals(src, drop=None if '--all' in sys.argv else ids)
    print(len(shown))
    for v in shown:
        print(repr(v))
    if ids & set(zh_literals(src)):
        print('\n# 以下中文串是 mark 标识符，不许翻译：')
        for x in sorted(ids & set(zh_literals(src))):
            print('   *', repr(x))


if __name__ == '__main__':
    main()