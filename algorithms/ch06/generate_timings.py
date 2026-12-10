#!/usr/bin/env python3
"""用 ffprobe 实测每个 mp3 的真实时长，合并 generate_audio.py 算出的真实 mark 时刻，
生成 audio/zh/timings.js。

时长一律来自 ffprobe，绝不按文本长度估算。
tail 约定：全章统一 TAIL = 1.00s（同 ch44/ch45，ship-check 允许 tail ∈ [-0.15, 3.0]，
并给 beat 尾部留出收尾动画的空间）。dur = ffprobe 实测 + TAIL。
"""
import json
import os
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO_DIR = os.path.join(HERE, 'audio', 'zh')
TIMINGS = os.path.join(AUDIO_DIR, 'timings.js')
MARKS = os.path.join(AUDIO_DIR, 'marks.json')
TAIL = 1.00


def probe(path):
    out = subprocess.run(
        ['ffprobe', '-v', 'quiet', '-show_entries', 'format=duration', '-of', 'csv=p=0', path],
        capture_output=True, text=True, check=True,
    ).stdout.strip()
    return float(out)


def main():
    with open(MARKS, encoding='utf-8') as f:
        marks = json.load(f)

    rows, total = [], 0.0
    for beat_id in marks:
        mp3 = os.path.join(AUDIO_DIR, f'{beat_id}.mp3')
        if not os.path.exists(mp3):
            raise SystemExit(f'缺少音频: {mp3}')
        raw = probe(mp3)                          # 真实时长
        dur = round(raw + TAIL, 2)                # 实测 + 统一 tail
        total += dur
        rows.append((beat_id, dur, marks[beat_id]))
        print(f'  {beat_id:16s} ffprobe={raw:7.2f}s  dur={dur:7.2f}s  marks={len(marks[beat_id])}')

    lines = ['window.TIMINGS = {']
    for i, (beat_id, dur, mm) in enumerate(rows):
        marks_str = json.dumps(mm, ensure_ascii=False)
        comma = ',' if i < len(rows) - 1 else ''
        lines.append(f'  "{beat_id}": {{ "dur": {dur}, "marks": {marks_str}, "cues": [] }}{comma}')
    lines.append('};')
    with open(TIMINGS, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')

    print(f'\ntail = {TAIL:.2f}s（全章统一）')
    print(f'{len(rows)} beats, 总时长 {total:.2f}s = {total / 60:.2f} 分钟')
    print(f'→ {TIMINGS}')


if __name__ == '__main__':
    main()
