#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
生成音频时间戳文件
从 narration.zh.json 读取旁白，模拟生成 timings.js
"""

import json
import re
from pathlib import Path

def estimate_duration(text):
    """估算旁白时长（秒）"""
    # 移除标记
    clean_text = re.sub(r'\[\[.*?\]\]', '', text)
    # 中文按每秒6个字计算
    char_count = len([c for c in clean_text if '\u4e00' <= c <= '\u9fff'])
    # 其他字符按每秒10个计算
    other_count = len([c for c in clean_text if c.isalnum() and not ('\u4e00' <= c <= '\u9fff')])
    
    duration = char_count / 6.0 + other_count / 10.0
    # 最少3秒
    return max(3.0, duration)

def extract_marks(text):
    """提取旁白中的标记"""
    marks = {}
    current_pos = 0.0
    
    # 移除标记前的文本长度
    parts = re.split(r'(\[\[.*?\]\])', text)
    
    for part in parts:
        if part.startswith('[[') and part.endswith(']]'):
            mark_name = part[2:-2]
            marks[mark_name] = round(current_pos, 2)
        else:
            # 计算这段文本的时长
            char_count = len([c for c in part if '\u4e00' <= c <= '\u9fff'])
            other_count = len([c for c in part if c.isalnum() and not ('\u4e00' <= c <= '\u9fff')])
            duration = char_count / 6.0 + other_count / 10.0
            current_pos += duration
    
    return marks

def main():
    # 读取旁白文件
    narration_file = Path(__file__).parent / 'narration.zh.json'
    with open(narration_file, 'r', encoding='utf-8') as f:
        narrations = json.load(f)
    
    # 生成时间戳
    timings = {}
    
    for beat_id, text in narrations.items():
        duration = estimate_duration(text)
        marks = extract_marks(text)
        
        timings[beat_id] = {
            'dur': round(duration, 2),
            'marks': marks,
            'cues': []
        }
    
    # 生成 JavaScript 文件
    output_file = Path(__file__).parent / 'audio' / 'zh' / 'timings.js'
    output_file.parent.mkdir(parents=True, exist_ok=True)
    
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write('window.TIMINGS = ')
        json.dump(timings, f, ensure_ascii=False, indent=2)
        f.write(';\n')
    
    print(f'✓ 生成 timings.js: {len(timings)} 个 beat')
    print(f'  总时长: {sum(t["dur"] for t in timings.values()):.1f} 秒')
    print(f'  平均时长: {sum(t["dur"] for t in timings.values()) / len(timings):.1f} 秒/beat')
    
    # 显示每个beat的信息
    for beat_id, timing in timings.items():
        print(f'  - {beat_id}: {timing["dur"]}s, {len(timing["marks"])} marks')

if __name__ == '__main__':
    main()
