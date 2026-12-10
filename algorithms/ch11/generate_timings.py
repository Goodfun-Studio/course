#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""第11章 时间轴重建（同 generate_audio.py，复用已存在的 mp3 与词边界缓存）。

原实现把每个 [[mark]] 按 `pos_ratio * duration` 撒点 —— 纯字符比例估算，
且正则 `\\[\\[(\\w+)\\]\\]` 匹配不到带连字符的 mark 名。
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
        chapter_number=11,
        chapter_dir=HERE,
        narration=narration,
        language='zh',
        reuse_audio='--resynth' not in sys.argv,
    )


if __name__ == '__main__':
    main()