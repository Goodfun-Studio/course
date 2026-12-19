#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""给英文版每个 beat 的 mp3 补一段尾部静音，并把 timings.dur 同步加上。

为什么要补：中文 TTS 句尾常带 5–10 秒静音，所以「最后一个 mark 之后」还有大片时间，
收尾动画（等值线扫过、结论卡落下等）能正常展开。英文 TTS 念完最后一个词就结束，
我们只加了 1 秒尾巴 —— 于是任何排在最后一个 mark 之后的动画都被钳到 dur-0.8，
一秒内一起闪出来，看起来像"动画被吞了"。

补静音不改变音色与原时间轴（marks 不动），只是给尾部腾时间，行为对齐中文版。

用法:
  python3 algorithms/en/pad_tail.py <chNN> [秒数=4]     # 默认补 4 秒
  python3 algorithms/en/pad_tail.py <chNN> --check      # 只报告每 beat 尾部余量
"""
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
DEFAULT_PAD = 4.0


def load_timings(path):
    src = open(path, encoding='utf-8').read()
    m = re.search(r'window\.TIMINGS\s*=\s*(\{[\s\S]*\});?\s*$', src)
    return json.loads(m.group(1))


def probe(path):
    r = subprocess.run(['ffprobe', '-v', 'quiet', '-show_entries', 'format=duration',
                        '-of', 'csv=p=0', path], capture_output=True, text=True)
    return float(r.stdout.strip())


def set_len(src, dst, seconds):
    """把 mp3 调成指定时长：长了裁、短了补静音。"""
    cur = probe(src)
    if seconds > cur + 0.05:
        r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src,
                            '-af', f'apad=pad_dur={seconds - cur:.3f}', '-c:a', 'libmp3lame', '-q:a', '4', dst],
                           capture_output=True, text=True)
    else:
        r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src, '-t', f'{seconds:.3f}',
                            '-c:a', 'libmp3lame', '-q:a', '4', dst], capture_output=True, text=True)
    return r.returncode == 0, r.stderr


def adjust(ch, ratio):
    """按「最晚 mark 落在 dur 的 ratio 处」倒推每个 beat 的时长。"""
    here = os.path.join(ROOT, ch, 'audio', 'en')
    tpath = os.path.join(here, 'timings.js')
    T = load_timings(tpath)
    n = 0
    for k, v in T.items():
        last = max(v['marks'].values()) if v['marks'] else 0
        if not last:
            continue
        # 画面很早就演完的 beat（如 ch12 intro：唯一的 mark 在 1 秒处，后面还有 8 秒旁白）
        # 不能按 ratio 去裁：want = last/0.9 会把旁白拦腰截断。直接放过。
        if last < 0.5 * v['dur']:
            print(f'  · {k}: 最晚 mark 只占 {last/v["dur"]:.2f}，画面早于旁白结束，跳过裁剪')
            continue
        want = last / ratio
        want = max(want, last + 1.2)          # 至少给 1.2 秒余量
        mp3 = os.path.join(here, f'{k}.mp3')
        # 兜底：一次不要裁掉当前时长的 25% 以上（旁白语速低于视觉节奏的 beat 很容易被误伤）
        cur = probe(mp3)
        want = max(want, (cur + 1.0) * 0.75)
        tmp = mp3 + '.adj.mp3'
        ok, err = set_len(mp3, tmp, want - 1.0)
        if not ok:
            print(f'  ✗ {k}: {err.strip()[:100]}'); continue
        os.replace(tmp, mp3)
        v['dur'] = round(probe(mp3) + 1.0, 2)
        n += 1
    with open(tpath, 'w', encoding='utf-8') as f:
        f.write('window.TIMINGS = ')
        f.write(json.dumps(T, ensure_ascii=False, indent=2))
        f.write(';\n')
    total = sum(v['dur'] for v in T.values())
    ratios = [max(v['marks'].values()) / v['dur'] for v in T.values() if v['marks'] and v['dur']]
    worst = max(ratios) if ratios else 0.0
    print(f'{ch}: 调整 {n} 条 → {total:.1f}s = {total/60:.2f} 分钟，最晚 mark 占比 {worst:.2f}')


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    ch = sys.argv[1]
    if '--ratio' in sys.argv:
        r = float(sys.argv[sys.argv.index('--ratio') + 1])
        adjust(ch, r)
        return
    args = [a for a in sys.argv[2:] if not a.startswith('--')]
    pad = float(args[0]) if args else DEFAULT_PAD
    check_only = '--check' in sys.argv

    here = os.path.join(ROOT, ch, 'audio', 'en')
    tpath = os.path.join(here, 'timings.js')
    if not os.path.exists(tpath):
        print(f'{ch}: 缺 {tpath}')
        sys.exit(1)
    T = load_timings(tpath)

    # 报告尾部余量
    print(f'{"beat":18s}{"dur":>7s}{"最后mark":>9s}{"余量":>7s}')
    worst = 0
    for k, v in T.items():
        last = max(v['marks'].values()) if v['marks'] else 0
        slack = v['dur'] - last
        worst = max(worst, last / v['dur'] if v['dur'] else 0)
        print(f'{k:18s}{v["dur"]:7.1f}{last:9.1f}{slack:7.1f}')
    print(f'\n最晚 mark 占 dur 比例: {worst:.2f}（越接近 1，收尾动画越没有余地）')
    if check_only:
        return

    changed = 0
    for k, v in T.items():
        mp3 = os.path.join(here, f'{k}.mp3')
        if not os.path.exists(mp3):
            continue
        tmp = mp3 + '.pad.mp3'
        r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', mp3,
                            '-af', f'apad=pad_dur={pad}', '-c:a', 'libmp3lame', '-q:a', '4', tmp],
                           capture_output=True, text=True)
        if r.returncode != 0:
            print(f'  ✗ {k}: ffmpeg 失败 {r.stderr.strip()[:120]}')
            continue
        os.replace(tmp, mp3)
        real = probe(mp3)
        v['dur'] = round(real + 1.0, 2)          # 与 build_audio.py 的 TAIL=1.0 口径一致
        changed += 1

    with open(tpath, 'w', encoding='utf-8') as f:
        f.write('window.TIMINGS = ')
        f.write(json.dumps(T, ensure_ascii=False, indent=2))
        f.write(';\n')
    total = sum(v['dur'] for v in T.values())
    print(f'\n{ch}: 补了 {changed} 条，{pad}s/条 → 总时长 {total:.1f}s = {total/60:.2f} 分钟')


if __name__ == '__main__':
    main()
