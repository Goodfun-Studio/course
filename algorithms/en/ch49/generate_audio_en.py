#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""第49章 音频合成 + 真实时间轴生成。

做三件事（顺序固定，不可估算）：
1. 用 edge-tts（zh-CN-YunxiNeural）合成每个 beat 的 mp3，写到 audio/zh/<beat>.mp3
2. 合成时用 WordBoundary 事件拿到每个词的**真实**起始时间（100ns 单位）
3. 把旁白里的 [[mark]] 映射到真实时间，mp3 时长用 ffprobe 实测，写出 timings.js

mark 的定位方式：清理掉 [[...]] 后得到纯文本，记录每个 mark 在纯文本里的字符下标；
WordBoundary 逐个词推进纯文本游标，于是每个字符下标对应一个真实秒数；
mark 的时间 = 第一处下标 >= mark 下标的词的起始时间。
"""
import asyncio
import json
import os
import re
import subprocess

import edge_tts

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = 'en-US-AndrewNeural'
AUDIO_DIR = os.path.join(HERE, 'audio', 'en')
NARRATION = os.path.join(HERE, 'narration.en.json')
TIMINGS = os.path.join(AUDIO_DIR, 'timings.js')

# 朗读时不发音的字符（游标匹配时跳过）
SKIP = set('，。、？！：；“”‘’「」（）()[]{}<>,.!?;: \n\t\r—…·~～"\'')


def split_marks(text):
    """返回 (纯文本, {mark: 纯文本字符下标})"""
    out = []
    marks = {}
    i = 0
    n = len(text)
    while i < n:
        if text.startswith('[[', i):
            j = text.index(']]', i)
            marks[text[i + 2:j]] = len(out)
            i = j + 2
        else:
            out.append(text[i])
            i += 1
    return ''.join(out), marks


def char_times(clean, boundaries):
    """把 WordBoundary 词序列映射成 [(纯文本下标, 起始秒)]"""
    pairs = []
    cursor = 0
    for wb in boundaries:
        t = wb['offset'] / 1e7
        for ch in wb['text']:
            if ch in SKIP:
                continue
            # 在游标附近的窗口里找到这个词的字符
            j = cursor
            while j < len(clean) and j < cursor + 40 and clean[j] != ch:
                j += 1
            if j >= len(clean) or j >= cursor + 40:
                continue
            cursor = j
            pairs.append((cursor, t))
            cursor += 1
    return pairs


TERM = '。！？.!?\n'


def sentence_start(clean, k):
    """token 落在句末：返回它前面那句话的起始下标。"""
    i = k - 1
    while i >= 0 and (clean[i] in TERM or clean[i] in ' \t\u3000'):
        i -= 1
    while i >= 0 and clean[i] not in TERM:
        i -= 1
    return i + 1


def time_of(pairs, idx, total):
    for i, t in pairs:
        if i >= idx:
            return round(t, 2)
    return round(total, 2)


def probe(path):
    r = subprocess.run(
        ['ffprobe', '-v', 'quiet', '-show_entries', 'format=duration',
         '-of', 'csv=p=0', path],
        capture_output=True, text=True)
    return float(r.stdout.strip())


async def synth(beat_id, text):
    clean, marks = split_marks(text)
    com = edge_tts.Communicate(clean, VOICE, boundary='WordBoundary')
    audio = bytearray()
    boundaries = []
    async for chunk in com.stream():
        if chunk['type'] == 'audio':
            audio.extend(chunk['data'])
        elif chunk['type'] == 'WordBoundary':
            boundaries.append(chunk)
    out = os.path.join(AUDIO_DIR, f'{beat_id}.mp3')
    with open(out, 'wb') as f:
        f.write(audio)
    spoken = probe(out)
    pairs = char_times(clean, boundaries)
    timed = {k: time_of(pairs, sentence_start(clean, idx), spoken) for k, idx in marks.items()}
    # 尾部留 1.0s 让最后一个动画收尾，和 ch40/ch41 口径一致
    return dict(dur=round(spoken + 1.0, 2), spoken=round(spoken, 2), marks=timed)


async def main():
    os.makedirs(AUDIO_DIR, exist_ok=True)
    with open(NARRATION, encoding='utf-8') as f:
        narration = json.load(f)
    timings = {}
    # 顺序合成，避免并发触发接口限流
    for beat_id, text in narration.items():
        # edge-tts 偶发 "No audio was received"（多为短时限流）。重试 3 次，间隔递增。
        r = None
        for attempt in range(4):
            try:
                r = await asyncio.wait_for(synth(beat_id, text), timeout=90)
                break
            except Exception as e:
                if attempt == 3:
                    raise
                wait = 5 * (attempt + 1)
                print(f'  ! {beat_id} 第 {attempt+1} 次失败（{type(e).__name__}），{wait}s 后重试')
                await asyncio.sleep(wait)
        timings[beat_id] = dict(dur=r['dur'], marks=r['marks'], cues=[])
        print(f"  ✓ {beat_id}.mp3  实测 {r['spoken']:.2f}s → dur {r['dur']}  marks {len(r['marks'])}")
    lines = ['window.TIMINGS = {']
    items = list(timings.items())
    for i, (k, v) in enumerate(items):
        comma = ',' if i < len(items) - 1 else ''
        lines.append(f'  {json.dumps(k)}: {{ "dur": {v["dur"]}, "marks": '
                     f'{json.dumps(v["marks"], ensure_ascii=False)}, "cues": [] }}{comma}')
    lines.append('};')
    with open(TIMINGS, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')
    total = sum(v['dur'] for v in timings.values())
    print(f'\n{len(timings)} beats, 总时长 {total:.1f}s = {total/60:.2f} 分钟')
    print(f'written {TIMINGS}')


asyncio.run(main())
