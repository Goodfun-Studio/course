#!/usr/bin/env python3
"""Measure actual audio durations and update timings.js."""
import json, os, subprocess, re

AUDIO_DIR = os.path.join(os.path.dirname(__file__), "audio/zh")
TIMINGS_FILE = os.path.join(AUDIO_DIR, "timings.js")

# Read existing timings
with open(TIMINGS_FILE, "r") as f:
    content = f.read()

# Extract the JSON object
match = re.search(r'window\.TIMINGS\s*=\s*(\{.*\});', content, re.DOTALL)
timings = json.loads(match.group(1))

# Measure each mp3
for beat_id in timings:
    mp3 = os.path.join(AUDIO_DIR, f"{beat_id}.mp3")
    if not os.path.exists(mp3):
        print(f"Missing: {mp3}")
        continue
    result = subprocess.run(
        ["ffprobe", "-v", "quiet", "-show_entries", "format=duration",
         "-of", "csv=p=0", mp3],
        capture_output=True, text=True
    )
    dur = float(result.stdout.strip())
    timings[beat_id]["dur"] = round(dur + 1.0, 2)  # 1s tail
    print(f"  {beat_id}: {dur:.2f}s → stored {timings[beat_id]['dur']}")

# Write back
lines = ["window.TIMINGS = {"]
items = list(timings.items())
for i, (k, v) in enumerate(items):
    marks_str = json.dumps(v["marks"])
    cues_str = json.dumps(v["cues"])
    comma = "," if i < len(items)-1 else ""
    lines.append(f'  "{k}": {{ "dur": {v["dur"]}, "marks": {marks_str}, "cues": {cues_str} }}{comma}')
lines.append("};")
with open(TIMINGS_FILE, "w") as f:
    f.write("\n".join(lines) + "\n")

print(f"\nUpdated {TIMINGS_FILE}")
