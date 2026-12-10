#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""第13章 音频 + 时间轴生成（调用共享的 scripts/audio_generator.py）。

原实现直接调 edge_tts 但不带 WordBoundary：marks 只能靠 generate_timings.py
按「字符比例 × dur」估算，跟真实语音对不上；正则 `\\w+` 还漏掉全部带连字符
的 mark（go-deep、back-track、kahn-pro……）。

现在：edge-tts(zh-CN-YunxiNeural) + WordBoundary 真实词边界 → 真实 marks；
dur = ffprobe 实测 + 1.0s（与 ch45 / ch25 口径一致）。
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
        chapter_number=13,
        chapter_dir=HERE,
        narration=narration,
        language='zh',
        reuse_audio='--resynth' not in sys.argv,
    )


if __name__ == '__main__':
    main()