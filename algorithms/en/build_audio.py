#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""英文版音频合成 + 真实时间轴生成。

用法:  python3 algorithms/en/build_audio.py ch49 [ch05 ...]

输入:  algorithms/en/<ch>/narration.en.json      （含 [[mark]]，mark 键必须与中文版一致）
输出:  algorithms/en/<ch>/audio/en/<beat>.mp3    （en-US-AndrewNeural）
        algorithms/en/<ch>/audio/en/timings.js    （window.TIMINGS，dur 为 ffprobe 实测 + 1s 尾）

与中文版的区别（英文踩过的坑，别再踩）：
  1. TERM 要含 . ! ? —— 否则句末定位失效
  2. 游标匹配窗口 12 → 40 —— polynomial / probabilistic 这类长单词会超出 12 字符被丢弃
  3. 英文撇号在旁白里无所谓，但在 index.html 的单引号字符串里必须用 ’（见 build-en-chapter.js）
"""
import asyncio
import json
import os
import re
import subprocess
import sys

import edge_tts

ROOT = os.path.dirname(os.path.abspath(__file__))
VOICE = 'en-US-AndrewNeural'
TAIL = 1.0                                  # 章尾余量（与中文版一致）

SKIP = set('，。、？！：；“”‘’「」（）()[]{}<>,.!?;: \n\t\r—…·~～"\'’')
TERM = '。！？.!?\n'
WINDOW = 40


def split_marks(text):
    out, marks, i = [], {}, 0
    while i < len(text):
        if text.startswith('[[', i):
            j = text.index(']]', i)
            marks[text[i + 2:j]] = len(out)
            i = j + 2
        else:
            out.append(text[i]); i += 1
    return ''.join(out), marks


def char_times(clean, boundaries):
    pairs, cursor = [], 0
    for wb in boundaries:
        t = wb['offset'] / 1e7
        for ch in wb['text']:
            if ch in SKIP:
                continue
            j = cursor
            while j < len(clean) and j < cursor + WINDOW and clean[j] != ch:
                j += 1
            if j >= len(clean) or j >= cursor + WINDOW:
                continue
            cursor = j
            pairs.append((cursor, t))
            cursor += 1
    return pairs


def time_of(pairs, idx, total):
    for i, t in pairs:
        if i >= idx:
            return round(t, 2)
    return round(total, 2)


def probe(path):
    r = subprocess.run(['ffprobe', '-v', 'quiet', '-show_entries', 'format=duration',
                        '-of', 'csv=p=0', path], capture_output=True, text=True)
    return float(r.stdout.strip())


async def synth(beat_id, text):
    clean, marks = split_marks(text)
    com = edge_tts.Communicate(clean, VOICE, boundary='WordBoundary')
    share, boundaries, chunks = None, [], []
    async for chunk in com.stream():
        if chunk['type'] == 'audio':
            chunks.append(chunk['data'])
        elif chunk['type'] == 'WordBoundary':
            boundaries.append(chunk)
    return clean, marks, boundaries, b''.join(chunks)


async def main(ch):
    here = os.path.join(ROOT, ch)
    narration_path = os.path.join(here, 'narration.en.json')
    if not os.path.exists(narration_path):
        print(f'{ch}: 缺 narration.en.json'); return False
    audio_dir = os.path.join(here, 'audio', 'en')
    os.makedirs(audio_dir, exist_ok=True)

    with open(narration_path, encoding='utf-8') as f:
        narration = json.load(f)

    out = {}
    for beat_id, text in narration.items():
        await asyncio.sleep(1.0)
        res = None
        for attempt in range(4):
            try:
                res = await asyncio.wait_for(synth(beat_id, text), timeout=120)
                break
            except Exception as e:
                if attempt == 3:
                    print(f'  ✗ {beat_id} 连续失败: {type(e).__name__}: {e}')
                    return False
                await asyncio.sleep(5 * (attempt + 1))
        clean, marks, boundaries, audio = res

        mp3 = os.path.join(audio_dir, f'{beat_id}.mp3')
        with open(mp3, 'wb') as f:
            f.write(audio)
        total = probe(mp3)
        pairs = char_times(clean, boundaries)
        times = {k: time_of(pairs, i, total) for k, i in marks.items()}
        out[beat_id] = {'dur': round(total + TAIL, 2), 'marks': times, 'cues': []}
        print(f'  ✓ {beat_id:16s} {total:6.2f}s  marks {len(times)}')

    tjs = os.path.join(audio_dir, 'timings.js')
    with open(tjs, 'w', encoding='utf-8') as f:
        f.write('window.TIMINGS = ')
        f.write(json.dumps(out, ensure_ascii=False, indent=2))
        f.write(';\n')
    total_dur = sum(v['dur'] for v in out.values())
    print(f'{ch}: {len(out)} beats, 总时长 {total_dur:.1f}s = {total_dur/60:.2f} 分钟')
    return True


if __name__ == '__main__':
    chs = sys.argv[1:]
    if not chs:
        print('用法: python3 algorithms/en/build_audio.py ch05 [ch06 ...]')
        sys.exit(2)
    ok = True
    for c in chs:
        ok = asyncio.run(main(c)) and ok
        print()
    sys.exit(0 if ok else 1)
