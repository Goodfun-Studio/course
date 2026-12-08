#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""音频合成 + 真实时间轴（edge-tts / zh-CN-YunxiNeural）。

做三件事，全部实测、不估算：
1. 用 edge-tts 合成每个 beat 的 mp3 → audio/zh/<beat>.mp3
2. 合成时用 WordBoundary 事件拿每个词的**真实**起始时间（100ns 单位）
3. 旁白里的 [[mark]] 映射到真实时间；mp3 时长用 ffprobe 实测；写 audio/zh/timings.js

mark 定位：清掉 [[...]] 得到纯文本，记录每个 mark 在纯文本里的字符下标；WordBoundary
逐词推进游标，于是字符下标 → 真实秒数；mark 时间 = 第一处下标 >= mark 下标的词的起始时间，
并回退到它所在那句话的句首（免得 mark 落在语流中间）。

口径与 ch45 一致：timings.dur = 实测时长 + 1.0s 尾部留白（tail ∈ ship-check 允许区间）。
mark 永远 < spoken < dur，所以最后一个 mark 不会落在 dur 上。

用法：
    python3 algorithms/scripts/audio_generator.py ch17 [ch20 ch25]   # 在仓库根或 anywhere
    from scripts.audio_generator import generate_audio_for_chapter     # 章节内脚本调用
"""
import asyncio
import json
import os
import re
import subprocess
import sys

import edge_tts

VOICE = 'zh-CN-YunxiNeural'
TAIL = 1.0
CACHE = os.environ.get('TTS_CACHE', '/tmp/tts_cache')   # WordBoundary 缓存（只存词边界，不是音频）

# 朗读时不发音的字符（游标匹配时跳过）
SKIP = set('，。、？！：；“”‘’「」（）()[]{}<>,.!?;: \n\t\r—…·~～')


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
            j = cursor
            while j < len(clean) and j < cursor + 12 and clean[j] != ch:
                j += 1
            if j >= len(clean) or j >= cursor + 12:
                continue
            cursor = j
            pairs.append((cursor, t))
            cursor += 1
    return pairs


TERM = '。！？\n'


def sentence_start(clean, k):
    """token 落在句中：回退到它所在句子的句首下标。"""
    i = k - 1
    while i >= 0 and (clean[i] in TERM or clean[i] in ' \t\u3000'):
        i -= 1
    while i >= 0 and clean[i] not in TERM:
        i -= 1
    return i + 1


def time_of(pairs, idx, total):
    """mark 时间 = 第一个「下标 >= mark 下标」的词的起始时间（精确到词，不回退到句首）。

    不回退的理由：这几章的 [[mark]] 是按**分句/短语**撒的（ch25 一句话里有 2-4 个 mark），
    回退到句首会把同一句里的 mark 全压成同一个时间点 —— 实测 ch25 lazy_intro 的
    push_down（文本 95% 处）被压到 9.84s / 21.9s，收尾动画提前一半时长就讲完了。
    """
    for i, t in pairs:
        if i >= idx:
            return round(t, 2)
    return round(max(0.0, total - 0.5), 2)


def probe(path):
    r = subprocess.run(
        ['ffprobe', '-v', 'quiet', '-show_entries', 'format=duration',
         '-of', 'csv=p=0', path],
        capture_output=True, text=True)
    return float(r.stdout.strip())


def _cache_file(out_dir, beat_id):
    # out_dir = <chapter>/audio/zh  → 缓存按章分目录
    chapter = os.path.basename(os.path.dirname(os.path.dirname(os.path.abspath(out_dir))))
    return os.path.join(CACHE, chapter, f'{beat_id}.json')


async def synth(beat_id, text, out_dir, voice=VOICE, reuse=False):
    """合成一个 beat。reuse=True 且缓存命中时不再走网络，直接复用词边界 + 已存在的 mp3。"""
    clean, marks = split_marks(text)
    cf = _cache_file(out_dir, beat_id)
    cand = json.load(open(cf, encoding='utf-8')) if os.path.exists(cf) else None
    out = os.path.join(out_dir, f'{beat_id}.mp3')
    if reuse and cand and cand.get('text') == clean and os.path.exists(out) \
            and os.path.getsize(out) > 0:
        boundaries = cand['boundaries']
    else:
        com = edge_tts.Communicate(clean, voice, boundary='WordBoundary')
        audio = bytearray()
        boundaries = []
        async for chunk in com.stream():
            if chunk['type'] == 'audio':
                audio.extend(chunk['data'])
            elif chunk['type'] == 'WordBoundary':
                boundaries.append({'offset': chunk['offset'], 'text': chunk['text']})
        if not audio:
            raise RuntimeError(f'{beat_id}: edge-tts 返回 0 字节音频')
        with open(out, 'wb') as f:
            f.write(audio)
        os.makedirs(os.path.dirname(cf), exist_ok=True)
        with open(cf, 'w', encoding='utf-8') as f:
            json.dump({'text': clean, 'boundaries': boundaries}, f, ensure_ascii=False)
    spoken = probe(out)
    pairs = char_times(clean, boundaries)
    timed = {k: time_of(pairs, idx, spoken) for k, idx in marks.items()}
    # 尾部安全：marks 必须严格小于 spoken，最后一个 mark 绝不能压在 dur 上
    timed = {k: min(t, round(spoken - 0.3, 2)) for k, t in timed.items()}
    return dict(dur=round(spoken + TAIL, 2), spoken=round(spoken, 2), marks=timed)


def write_timings(timings, path):
    lines = ['window.TIMINGS = {']
    items = list(timings.items())
    for i, (k, v) in enumerate(items):
        comma = ',' if i < len(items) - 1 else ''
        lines.append(f'  {json.dumps(k)}: {{ "dur": {v["dur"]}, "marks": '
                     f'{json.dumps(v["marks"], ensure_ascii=False)}, "cues": [] }}{comma}')
    lines.append('};')
    with open(path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')


def generate_audio_for_chapter(chapter_number, chapter_dir, narration,
                                language='zh', voice=VOICE, reuse_audio=True):
    """合成整章音频并重写 audio/<lang>/timings.js。返回 timings dict。"""
    out_dir = os.path.join(chapter_dir, 'audio', language)
    os.makedirs(out_dir, exist_ok=True)
    print(f'== ch{chapter_number:02d}  语音 {voice}  → {out_dir}')
    timings = {}

    async def run():
        for beat_id, text in narration.items():
            r = await synth(beat_id, text, out_dir, voice=voice, reuse=reuse_audio)
            timings[beat_id] = dict(dur=r['dur'], marks=r['marks'], cues=[])
            print(f"  ✓ {beat_id}.mp3  实测 {r['spoken']:.2f}s → dur {r['dur']}  marks {len(r['marks'])}")
            sys.stdout.flush()

    asyncio.run(run())

    tpath = os.path.join(out_dir, 'timings.js')
    if timings:
        write_timings(timings, tpath)
        total = sum(v['dur'] for v in timings.values())
        print(f'  {len(timings)} beats，总时长 {total:.1f}s = {total / 60:.2f} 分钟')
        print(f'  written {tpath}')
    return timings


def main(argv):
    for ch in argv:
        ch = ch.strip().rstrip('/')
        cdir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ch)
        npath = os.path.join(cdir, 'narration.zh.json')
        if not os.path.exists(npath):
            print(f'!! {npath} 不存在，跳过 {ch}')
            continue
        with open(npath, encoding='utf-8') as f:
            narration = json.load(f)
        num = int(re.sub(r'\D', '', ch))
        generate_audio_for_chapter(num, cdir, narration)


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    main(sys.argv[1:])
