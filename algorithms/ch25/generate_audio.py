#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""第25章 音频 + 时间轴生成（调用共享的 scripts/audio_generator.py）。

原来的实现用 macOS `say -v Ting-Ting` 合成：没有词边界，marks 只能按「均匀分布」
瞎分（generate_timings.py 里就是 duration/len(marks)*i），而且从没跑成功过 ——
audio/zh 里 0 个 mp3、timings 全章 20.0s / marks 全空。

现在：edge-tts(zh-CN-YunxiNeural) + WordBoundary 真实词边界 → 真实 marks；
dur = ffprobe 实测 + 1.0s。
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
from scripts.audio_generator import generate_audio_for_chapter   # noqa: E402


def main():
    with open(os.path.join(HERE, 'narration.zh.json'), encoding='utf-8') as f:
        narration = json.load(f)
    generate_audio_for_chapter(
        chapter_number=25,
        chapter_dir=HERE,
        narration=narration,
        language='zh',
    )


if __name__ == '__main__':
    main()
