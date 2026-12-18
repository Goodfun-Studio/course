#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""重生成英文课程目录页（algorithms/en/index.html）的 Available now 列表。

每次新增/改动英文章后跑一次：标题、beat 数、时长全部从各章实际产物读，
不再手写（手写会和 timings 漂）。
"""
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.abspath(__file__))


def load_timings(path):
    src = open(path, encoding='utf-8').read()
    m = re.search(r'window\.TIMINGS\s*=\s*(\{[\s\S]*\});?\s*$', src)
    return json.loads(m.group(1))


def main():
    rows = []
    for d in sorted(glob.glob(os.path.join(ROOT, 'ch*'))):
        ch = os.path.basename(d)
        if not os.path.isfile(os.path.join(d, 'index.html')):
            continue
        tp = os.path.join(d, 'audio', 'en', 'timings.js')
        if not os.path.exists(tp):
            continue
        T = load_timings(tp)
        html = open(os.path.join(d, 'index.html'), encoding='utf-8').read()
        m = re.search(r"title: '([^']*)'", html)
        title = m.group(1) if m else ch
        mins = sum(v['dur'] for v in T.values()) / 60
        rows.append((int(ch[2:]), title, len(T), mins))
    rows.sort(reverse=True)

    lis = '\n'.join(
        f'''    <li><a href="ch{n:02d}/index.html">
      <span class="no">{n:02d}</span>
      <span class="t">{tt.replace("&", "&amp;")}</span>
      <span class="m">{b} beats · {m:.1f} min</span>
    </a></li>''' for n, tt, b, m in rows)

    p = os.path.join(ROOT, 'index.html')
    s = open(p, encoding='utf-8').read()
    a = s.index('  <h2>Available now</h2>')
    b = s.index('  <h2>Coming next</h2>')
    s = s[:a] + '  <h2>Available now</h2>\n  <ul>\n' + lis + '\n  </ul>\n\n' + s[b:]
    for n, _, _, _ in rows:
        s = re.sub(rf'\s*<li class="soon"><span class="no">{n:02d}</span>.*?</li>', '', s)
    open(p, 'w', encoding='utf-8').write(s)

    total = sum(m for _, _, _, m in rows)
    print(f'✓ 目录 {len(rows)} 章 / {total:.1f} 分钟')
    for n, tt, b, m in rows:
        print(f'   {n:02d}  {tt[:44]:46s} {b:2d} beats · {m:4.1f} min')


if __name__ == '__main__':
    main()