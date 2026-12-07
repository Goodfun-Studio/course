#!/usr/bin/env python3
"""Generate audio files for ch40 using edge-tts."""
import json, subprocess, os, asyncio

AUDIO_DIR = os.path.join(os.path.dirname(__file__), "audio/zh")
os.makedirs(AUDIO_DIR, exist_ok=True)

NARRATION_FILE = os.path.join(os.path.dirname(__file__), "narration.zh.json")

with open(NARRATION_FILE, "r", encoding="utf-8") as f:
    narration = json.load(f)

async def generate_audio(beat_id, text):
    out_path = os.path.join(AUDIO_DIR, f"{beat_id}.mp3")
    if os.path.exists(out_path):
        print(f"  Skipping {beat_id}.mp3 (already exists)")
        return
    print(f"  Generating {beat_id}.mp3 ...")
    proc = await asyncio.create_subprocess_exec(
        "edge-tts",
        "--voice", "zh-CN-XiaoxiaoNeural",
        "--rate", "+0%",
        "--text", text,
        "--write-media", out_path,
        stdout=asyncio.subprocess.DEVNULL,
        stderr=asyncio.subprocess.DEVNULL
    )
    await proc.wait()
    print(f"  Done: {beat_id}.mp3")

async def main():
    tasks = [generate_audio(beat_id, text) for beat_id, text in narration.items()]
    await asyncio.gather(*tasks)

asyncio.run(main())
print("All audio files generated.")
