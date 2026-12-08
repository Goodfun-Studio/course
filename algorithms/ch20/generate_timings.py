#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""第20章 时间轴生成 = 用 WordBoundary 词边界重建 marks + ffprobe 实测重写 dur。

原来这个文件 `from scripts.timing_generator import generate_timings_for_chapter` ——
那个模块在仓库里根本不存在，所以脚本从来没跑通，audio/zh/timings.js 是手写的
整数秒（40 / 38 / 35 …），和旁白时长没有关系（实测本章旁白 529s，那份 timings 合计 475s）。

现在直接复用 scripts/audio_generator.py：mp3 已存在就复用（reuse_audio 用本地词边界缓存），
只重算 marks 和 dur；要重录音频就带上 `--resynth`。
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
        chapter_number=20,
        chapter_dir=HERE,
        narration=narration,
        language='zh',
        reuse_audio='--resynth' not in sys.argv,
    )


if __name__ == '__main__':
    main()
