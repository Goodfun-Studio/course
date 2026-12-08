#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""只重做一个（或几个）beat 的音频与 marks，其余 beat 一个字节都不动。

为什么需要它：`scripts/audio_generator.py chNN` 会把整章重新合成一遍 —— 所有 beat 的
时长都可能漂移，而各章动画里大量 tw 时间点是照着当时的时长手调的，一动就是几十处错位。
改旁白时真正要改的往往只有一句（ch05 的「2 加 5 等于 7」），所以这里只重合成被点名
的 beat，其余 beat 的 dur/marks/cues 原样保留在 timings.js 里。

用法：
    python3 algorithms/scripts/resynth_beat.py ch05 demo_middle demo_end
    python3 algorithms/scripts/resynth_beat.py ch08 demo_iteration --dry

口径与 audio_generator.py 完全一致（同一个 synth()：edge-tts + WordBoundary + ffprobe
实测 + 1.0s 尾留白），marks 位置来自 narration.zh.json 里的 [[mark]]。
"""
import asyncio
import json
import subprocess
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from audio_generator import synth, CACHE  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load_timings(path):
    src = open(path, encoding='utf-8').read()
    body = src[src.index('{', src.index('window.TIMINGS')): src.rindex('}') + 1]
    return json.loads(body)


def dump_timings(timings, path, indent):
    with open(path, 'w', encoding='utf-8') as f:
        f.write('window.TIMINGS = ')
        json.dump(timings, f, indent=indent, ensure_ascii=False)
        f.write(';\n')


def mp3_len(path):
    r = subprocess.run(['ffprobe', '-v', 'quiet', '-show_entries', 'format=duration',
                        '-of', 'csv=p=0', path], capture_output=True, text=True)
    return float(r.stdout.strip())


def chapter_tail(cdir, timings):
    """本章「timings.dur − mp3 实测」的中位值。

    ship-check 的口径是：先取全章 (dur − 实测) 的中位数当作本章 tail，再要求每个
    beat 相对该 tail 的偏差 ≤ 0.15s。ch05/ch08/ch09/ch11 的既有 beat 是 tail ≈ 0
    （dur 就等于实测时长），而 audio_generator 默认 +1.0s。重合成时若照默认走，
    这一章就有一条 1 秒的「离群」，门禁 [6] 立刻报错 —— 所以要沿用本章自己的尾巴。
    """
    diffs = []
    for b, v in timings.items():
        f = os.path.join(cdir, 'audio', 'zh', f'{b}.mp3')
        if os.path.exists(f):
            diffs.append(round(v['dur'] - mp3_len(f), 2))
    if not diffs:
        return 1.0
    diffs.sort()
    return diffs[len(diffs) // 2]


def detect_indent(path):
    for line in open(path, encoding='utf-8').read().splitlines()[1:3]:
        m = re.match(r'^( +)', line)
        if m:
            return len(m.group(1))
    return 1


def main(argv):
    dry = '--dry' in argv
    reuse = '--reuse' in argv
    argv = [a for a in argv if not a.startswith('--')]
    if len(argv) < 2:
        print(__doc__)
        return 2
    ch, beats = argv[0], argv[1:]
    cdir = os.path.join(ROOT, ch)
    narration = json.load(open(os.path.join(cdir, 'narration.zh.json'), encoding='utf-8'))
    tpath = os.path.join(cdir, 'audio', 'zh', 'timings.js')
    timings = load_timings(tpath)
    indent = detect_indent(tpath)
    tail = chapter_tail(cdir, timings)
    print(f'{ch}: 本章 tail 约定 = {tail:+.2f}s（沿用既有 beat，不引入离群值）')
    out_dir = os.path.join(cdir, 'audio', 'zh')

    async def run():
        for b in beats:
            if b not in narration:
                print(f'!! {b}: narration.zh.json 里没有这个 beat，跳过')
                continue
            old = timings.get(b, {})
            r = await synth(b, narration[b], out_dir, reuse=reuse)
            r['dur'] = round(r['spoken'] + tail, 2)
            print(f'{ch} {b}: dur {old.get("dur")} → {r["dur"]}  (spoken {r["spoken"]})')
            if old.get('marks'):
                print(f'   旧 marks {json.dumps(old["marks"], ensure_ascii=False)}')
            print(f'   新 marks {json.dumps(r["marks"], ensure_ascii=False)}')
            timings[b] = dict(dur=r['dur'], marks=r['marks'], cues=old.get('cues', []))

    asyncio.run(run())
    if dry:
        print('--dry：不写 timings.js')
        return 0
    dump_timings(timings, tpath, indent)
    total = sum(v['dur'] for v in timings.values())
    print(f'written {tpath}  ({len(timings)} beats, 总时长 {total:.1f}s)')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
