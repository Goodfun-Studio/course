#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 en/<ch>/narration.part*.json 合并成 narration.en.json，并按源文件校验。

用法: python3 algorithms/en/merge_parts.py ch42 [ch43 ...]

校验（任一不过就不落盘）：
  1. 段数、段名与 narration.zh.json 完全一致
  2. 每段 [[mark]] 的名称与**顺序**与中文源逐一致
  3. 每段无中文残留
  4. 段落按中文源顺序重排（音频录制顺序必须与中文一致）
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))


def marks(txt):
    return re.findall(r'\[\[([^\]]+)\]\]', txt)


def main():
    chs = sys.argv[1:]
    if not chs:
        print('用法: merge_parts.py chNN [...]')
        sys.exit(2)

    bad = 0
    for ch in chs:
        d = os.path.join(ROOT, ch)
        zh = json.load(open(os.path.join(ROOT, '..', ch, 'narration.zh.json'), encoding='utf-8'))
        parts = sorted(glob.glob(os.path.join(d, 'narration.part*.json')))
        if not parts:
            print(f'{ch}: 没有 part 文件'); bad += 1; continue

        merged = {}
        for p in parts:
            merged.update(json.load(open(p, encoding='utf-8')))

        missing = [k for k in zh if k not in merged]
        extra = [k for k in merged if k not in zh]
        ordered = {k: merged[k] for k in zh if k in merged}

        probs = []
        if missing: probs.append(f'缺段 {missing}')
        if extra: probs.append(f'多余段 {extra}')
        for k, v in ordered.items():
            zm, em = marks(zh[k]), marks(v)
            if zm != em:
                probs.append(f'{k}: mark 不一致 {len(zm)}→{len(em)}')
            if re.search(r'[\u4e00-\u9fff]', v):
                probs.append(f'{k}: 中文残留')

        total_marks = sum(len(marks(v)) for v in ordered.values())
        if probs:
            bad += 1
            print(f'{ch}: ✗ {len(parts)} 个 part / {len(ordered)} 段')
            for x in probs[:6]:
                print('     ', x)
        else:
            out = os.path.join(d, 'narration.en.json')
            json.dump(ordered, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
            print(f'{ch}: ✓ {len(parts)} 个 part → {len(ordered)} 段 / {total_marks} 个 mark 已合并')

    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()