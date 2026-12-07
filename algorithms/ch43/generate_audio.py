#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""第 43 章音频 + 时间戳。

1) 用 edge-tts 合成真实 mp3（zh-CN-YunxiNeural），写到 audio/zh/<beat>.mp3
2) 从 edge-tts 的 WordBoundary 事件对齐旁白里的 [[mark]]，得到**真实**时刻
3) 用 ffprobe 读**真实**时长，写 audio/zh/timings.js

禁止任何"按字数估算"。dur 全部来自 ffprobe。
"""
import asyncio
import json
import os
import re
import subprocess

import edge_tts

VOICE = 'zh-CN-YunxiNeural'
HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO_DIR = os.path.join(HERE, 'audio', 'zh')
NARRATION = os.path.join(HERE, 'narration.zh.json')
TIMINGS = os.path.join(AUDIO_DIR, 'timings.js')


def split_marks(text):
    """把旁白拆成 (纯文本, {mark: 该 mark 在纯文本里的字符下标})"""
    clean, marks, pos = [], {}, 0
    for part in re.split(r'(\[\[[^\]]*\]\])', text):
        if not part:
            continue
        if part.startswith('[[') and part.endswith(']]'):
            marks[part[2:-2]] = len(''.join(clean))
        else:
            clean.append(part)
    return ''.join(clean), marks


def locate(clean, cursor, word):
    """在 clean 里从 cursor 之后找到 word（或其前缀），返回 (起址, 消耗长度)"""
    for k in range(len(word), 0, -1):
        idx = clean.find(word[:k], cursor)
        if idx >= 0:
            return idx, k
    return None


async def synth(beat_id, clean_text):
    """合成并返回 [(起点字符下标, 秒)] 的 WordBoundary 列表"""
    comm = edge_tts.Communicate(clean_text, VOICE, boundary='WordBoundary')
    chunks, words = [], []
    cursor = 0
    async for chunk in comm.stream():
        if chunk['type'] == 'audio':
            chunks.append(chunk['data'])
        elif chunk['type'] == 'WordBoundary':
            w = chunk['text']
            hit = locate(clean_text, cursor, w)
            if hit is None:
                continue
            idx, used = hit
            cursor = idx + used
            words.append((idx, chunk['offset'] / 10_000_000))
    out = os.path.join(AUDIO_DIR, f'{beat_id}.mp3')
    with open(out, 'wb') as f:
        for c in chunks:
            f.write(c)
    return words


def probe(mp3):
    r = subprocess.run(
        ['ffprobe', '-v', 'quiet', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3],
        capture_output=True, text=True, check=True)
    return round(float(r.stdout.strip()), 2)


def main():
    os.makedirs(AUDIO_DIR, exist_ok=True)
    with open(NARRATION, encoding='utf-8') as f:
        narration = json.load(f)

    timings = {}
    for beat_id, text in narration.items():
        clean, mark_pos = split_marks(text)
        words = asyncio.run(synth(beat_id, clean))
        mp3 = os.path.join(AUDIO_DIR, f'{beat_id}.mp3')
        dur = probe(mp3)

        marks = {}
        for name, cpos in mark_pos.items():
            t = 0.0
            for idx, sec in words:
                if idx >= cpos:
                    t = sec
                    break
            else:
                t = words[-1][1] if words else 0.0
            if cpos == 0:
                t = 0.0
            marks[name] = round(min(t, max(0.0, dur - 0.2)), 2)

        timings[beat_id] = {'dur': dur, 'marks': marks, 'cues': []}
        print(f'  ✓ {beat_id:20s} dur={dur:6.2f}s  marks={len(marks):2d}  words={len(words):3d}')

    lines = ['window.TIMINGS = {']
    items = list(timings.items())
    for i, (k, v) in enumerate(items):
        comma = ',' if i < len(items) - 1 else ''
        lines.append(
            f'  {json.dumps(k)}: {{ "dur": {v["dur"]}, '
            f'"marks": {json.dumps(v["marks"])}, "cues": [] }}{comma}')
    lines.append('};')
    with open(TIMINGS, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')

    total = sum(v['dur'] for v in timings.values())
    print(f'\n{len(timings)} beats, 总时长 {total:.1f}s = {total/60:.2f} min')
    print(f'写入 {TIMINGS}')


if __name__ == '__main__':
    main()
