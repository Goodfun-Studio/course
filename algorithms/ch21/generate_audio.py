#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""第21章 音频 + 时间轴生成（调用共享的 scripts/audio_generator.py）。

原实现用 macOS `say -v Tingting` + ffmpeg 转码，且不带词边界：marks 只能靠
generate_timings.py 按「字符比例 × dur」估算（间隔只有 2 个唯一值），跟真实语音
完全对不上。

现在：edge-tts(zh-CN-YunxiNeural) + WordBoundary 真实词边界 → 真实 marks；
dur = ffprobe 实测 + 1.0s（与 ch45 / ch25 / ch11 口径一致）。
旁白文本一字未改（narration.zh.json 原样读取）。

用法：
    python3 ch21/generate_audio.py            # 有本地词边界缓存就复用
    python3 ch21/generate_audio.py --resynth  # 强制重录（本章旧 mp3 无缓存，必走网络）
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
