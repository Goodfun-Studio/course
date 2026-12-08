#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""第25章 时间轴重建（同 generate_audio.py，复用已存在的 mp3）。

原来的版本把 marks 按 `duration / len(matches) * i` **均匀撒开** —— 位置与语音无关；
而且写出的是顶层 `const timings = {...}`，不是页面读的 `window.TIMINGS`，
`if os.path.exists(audio_file)` 又因为 mp3 根本不存在而全章落到 duration: 10.0 的兜底。
现在统一走 scripts/audio_generator.py：WordBoundary 真实词边界 + ffprobe 实测。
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
        reuse_audio='--resynth' not in sys.argv,
    )


if __name__ == '__main__':
    main()
