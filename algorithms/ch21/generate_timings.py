#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""第21章 时间轴生成 = 用 WordBoundary 词边界重建 marks + ffprobe 实测重写 dur。

原实现按「字符比例 × dur」估算 marks（相邻间隔只有 2 个唯一值），和真实语音
对不上 —— 那种估算已被 ch21 的 marks-audit 判定为假词边界。本文件现在只做一件事：
委托 scripts/audio_generator.py（与 ch20 同名脚本同构）。mp3 已存在且有本地词边界
缓存就复用缓存重算 marks/dur；要重录音频带 `--resynth`（或直接跑 generate_audio.py）。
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
        chapter_number=21,
        chapter_dir=HERE,
        narration=narration,
        language='zh',
        reuse_audio='--resynth' not in sys.argv,
    )


if __name__ == '__main__':
    main()
