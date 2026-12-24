#!/usr/bin/env bash
# 英文版机械流水线：音频 → 装配 → 门禁。
# 用法: algorithms/en/pipeline.sh ch52 ch51 ch50
# 说明：翻译（narration.en.json + strings.en.json）必须先由人/worker 产出，本脚本不碰文本。
set -u
cd /Users/ivywu/course || exit 1

CHS=("$@")
[ ${#CHS[@]} -eq 0 ] && { echo "用法: pipeline.sh chNN [...]"; exit 2; }

fail=0
for ch in "${CHS[@]}"; do
  echo "=============================================================="
  echo "▶ $ch"
  # 前置检查
  for f in "algorithms/en/$ch/narration.en.json" "algorithms/en/$ch/strings.en.json"; do
    [ -f "$f" ] || { echo "  ✗ 缺 $f —— 跳过"; fail=1; continue 2; }
  done

  # ① 音频（已存在且比 narration 新就跳过，省时间）
  mp3=$(ls "algorithms/en/$ch/audio/en/"*.mp3 2>/dev/null | wc -l | tr -d ' ')
  if [ "$mp3" -ge 1 ] && [ "algorithms/en/$ch/audio/en/timings.js" -nt "algorithms/en/$ch/narration.en.json" ]; then
    echo "  ① 音频已是最新（$mp3 个 mp3），跳过"
  else
    echo "  ① 合成音频…"
    if ! python3 algorithms/en/build_audio.py "$ch" > "/tmp/audio-$ch.log" 2>&1; then
      echo "  ✗ 音频失败，看 /tmp/audio-$ch.log"; tail -3 "/tmp/audio-$ch.log"; fail=1; continue
    fi
    tail -1 "/tmp/audio-$ch.log"
  fi

  # ② 装配
  echo "  ② 装配…"
  node algorithms/scripts/build-en-chapter.js "$ch" 2>&1 | tail -2

  # ③ 门禁
  echo "  ③ 门禁…"
  v=$(node verify_ch.js "en/$ch" 2>&1 | tail -1)
  d=$(node algorithms/scripts/dead-elements.js "en/$ch" 2>&1 | grep -oE "从未显示的元素 +[0-9]+" | head -1)
  a=$(node algorithms/scripts/visual-audit.js "en/$ch" --strict 2>&1 | grep -oE "OVERLAP [0-9]+" | head -1)
  c=$(node algorithms/scripts/contrast-audit.js "en/$ch" 2>&1 | tail -1)
  p=$(node algorithms/scripts/play-smoke.js "en/$ch" 2>&1 | grep -E "^\S+ +(✓|✗)" | head -1)
  echo "     verify: $v"
  echo "     dead  : $d | visual: $a | $c"
  echo "     play  : $p"
  case "$v" in *"不达标 0"*) ;; *) fail=1;; esac
  case "$d" in *" 0") ;; *) fail=1;; esac
  case "$a" in *"OVERLAP 0") ;; *) fail=1;; esac

  # ④ SEO 静态面：文字稿 + <noscript> 正文 + 目录/sitemap。
  #    必须放在「装配」之后 —— build-en-chapter.js 会重写 index.html，
  #    在它之前注入的 <noscript> 会被冲掉。
  node algorithms/scripts/build-transcripts.js "en/$ch" >/dev/null 2>&1
  node algorithms/scripts/build-chapter-noscript.js "en/$ch" >/dev/null 2>&1
done

node algorithms/en/build_index.py >/dev/null 2>&1
node algorithms/scripts/build-updates.js >/dev/null 2>&1
node algorithms/scripts/build-course-seo.js >/dev/null 2>&1
echo "  ✓ 文字稿 / noscript 正文 / 目录 / sitemap 已刷新"

echo "=============================================================="
[ $fail -eq 0 ] && echo "全部通过 ✓" || echo "有失败项，见上 ✗"
exit $fail
