#!/usr/bin/env python3
"""第6章旁白合成（ch06 重建版，同 ch42/ch45 做法）。

- 用 edge-tts 逐 beat 合成真实 mp3（voice: zh-CN-YunxiNeural）
- 同时开启 WordBoundary，用真实语音边界（不是按字数估算）算出每个 [[mark]] 的时刻
- 结果写入 audio/zh/marks.json，供 generate_timings.py 合并

旁白文本不改（narration.zh.json 一个字不动），只是重新合成。
运行: python3 generate_audio.py
"""
import asyncio
import json
import os
import re
import sys

import edge_tts

VOICE = 'zh-CN-YunxiNeural'
HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO_DIR = os.path.join(HERE, 'audio', 'zh')
MARKERS = re.compile(r'\[\[([^\]]*)\]\]')


def split_marked(text):
    """把带标记的旁白拆成 (干净文本, [(mark 名, 干净文本中的字符下标)])。"""
    clean = []
    marks = []
    pos = 0
    i = 0
    for mo in MARKERS.finditer(text):
        clean.append(text[i:mo.start()])
        pos += mo.start() - i
        marks.append((mo.group(1), pos))
        i = mo.end()
    clean.append(text[i:])
    return ''.join(clean), marks


async def synth(text, out_path, tries=4):
    """合成一个 beat，返回 WordBoundary 列表 [(token, 绝对秒), ...]。"""
    last = None
    for k in range(tries):
        try:
            com = edge_tts.Communicate(text, VOICE, boundary='WordBoundary')
            bounds = []
            with open(out_path, 'wb') as f:
                async for chunk in com.stream():
                    if chunk['type'] == 'audio':
                        f.write(chunk['data'])
                    elif chunk['type'] == 'WordBoundary':
                        bounds.append((chunk['text'], chunk['offset'] / 1e7))
            if not bounds:
                raise RuntimeError('没有收到 WordBoundary')
            return bounds
        except Exception as e:  # 网络抖动重试
            last = e
            print(f'    重试 {k + 1}/{tries}: {e}', flush=True)
            await asyncio.sleep(1.5 * (k + 1))
    raise RuntimeError(f'合成失败: {last}')


def marks_from_bounds(clean, marks, bounds):
    """把 WordBoundary 的 (token, 秒) 对齐到干净文本的字符下标，再定位每个 mark。"""
    pos, events = 0, []
    for token, t in bounds:
        tok = token.strip()
        if not tok:
            continue
        idx = clean.find(tok, pos)
        if idx < 0:          # 分词/数字规范化导致对不上，跳过这一个
            continue
        events.append((idx, t))
        pos = idx + len(tok)

    out = {}
    for name, at in marks:
        t = None
        for idx, et in events:
            if idx >= at:
                t = et
                break
        if t is None:        # 标记落在最后一段之后
            t = events[-1][1] if events else 0.0
        out[name] = round(max(0.0, t), 2)
    return out


async def main():
    with open(os.path.join(HERE, 'narration.zh.json'), encoding='utf-8') as f:
        narration = json.load(f)
    os.makedirs(AUDIO_DIR, exist_ok=True)

    all_marks = {}
    for beat_id, raw in narration.items():
        clean, marks = split_marked(raw)
        clean = clean.strip()
        out = os.path.join(AUDIO_DIR, f'{beat_id}.mp3')
        bounds = await synth(clean, out)
        mm = marks_from_bounds(clean, marks, bounds)
        all_marks[beat_id] = mm
        size = os.path.getsize(out)
        print(f'  ✓ {beat_id:16s} {size:>8d}B  {len(bounds):>4d} words  {len(mm)} marks', flush=True)

    with open(os.path.join(AUDIO_DIR, 'marks.json'), 'w', encoding='utf-8') as f:
        json.dump(all_marks, f, ensure_ascii=False, indent=2)
    print(f'\n{len(all_marks)} beats → {AUDIO_DIR}', flush=True)


if __name__ == '__main__':
    if not os.path.exists(os.path.join(HERE, 'narration.zh.json')):
        sys.exit('缺少 narration.zh.json')
    asyncio.run(main())
