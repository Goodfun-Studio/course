#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""第17章 音频 + 时间轴生成（调用共享的 scripts/audio_generator.py）。

原来的这个文件只 `open(audio_file, 'a')` 建了 14 个 **0 字节**占位 mp3 ——
建章时就是这样，git 里也是 0 字节，于是整章 14 个 beat 一直没有配音。
现在改成真合成：edge-tts(zh-CN-YunxiNeural) 出 mp3，同时用 WordBoundary
把旁白里的 [[mark]] 落到真实时间，dur 用 ffprobe 实测 + 1.0s 尾留白。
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
        chapter_number=17,
        chapter_dir=HERE,
        narration=narration,
        language='zh',
    )


if __name__ == '__main__':
    main()
