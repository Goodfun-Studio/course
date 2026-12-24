#!/usr/bin/env node
/**
 * render-video.js —— 把一章动画课录成 MP4 + SRT + 元数据，供上传 YouTube / B 站。
 *
 * 原理（不是把网页随便截屏）：
 *   1. 浏览器真点「播放」，让引擎按自己的时钟跑完整章 —— 画面与配音同步由引擎保证；
 *   2. 音频不进录屏（recordVideo 不带音轨），而是把每段的 mp3 按 timings.dur 补静音后
 *      顺序拼成一条 WAV —— 与画面共用同一份时间轴，所以天然对得上；
 *   3. 录屏头部（封面静止的那段）按实测点击时刻裁掉，再用 ffmpeg 合流。
 *
 * 画幅：1600×900 = 标准 16:9，工具栏与 UI 在录制前隐藏。
 *
 * 用法:
 *   node algorithms/scripts/render-video.js ch01 ch10 ch52
 *   node algorithms/scripts/render-video.js en/ch45 --lang en
 * 输出: algorithms/video-out/<slug>/ (mp4 / srt / meta.md / thumb.jpg / silent.wav 清理)
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = '/Users/ivywu/course/algorithms';
const OUT = path.join(ROOT, 'video-out');
const W = 1600, H = 900;

const args = process.argv.slice(2);
let langOpt = 'zh';
const only = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--lang') langOpt = args[++i];
  else if (args[i] === '--fps') continue;
  else only.push(args[i]);
}

const sh = (cmd, opts = {}) => execFileSync('bash', ['-c', cmd], { encoding: 'utf8', maxBuffer: 1 << 26, ...opts });
const slugOf = ch => ch.replace(/\//g, '-');

/* ---------- 读时间轴 ---------- */
function readTimings(file) {
  const src = fs.readFileSync(file, 'utf8');
  const i = src.indexOf('{');
  let d = 0, e = -1;
  for (let k = i; k < src.length; k++) {
    if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) { e = k; break; } }
  }
  return new Function('return (' + src.slice(i, e + 1) + ')')();
}

/* ---------- 字幕：按句切，时长按字数比例摊到该段内 ---------- */
const stripMarks = s => String(s).replace(/\[\[[^\]]*\]\]/g, '');
const sentences = t => stripMarks(t).split(/(?<=[。！？；.!?;])\s*/).map(s => s.trim()).filter(Boolean);
const ts = sec => {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000);
  const s = Math.floor(ms % 60000 / 1000), r = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(r).padStart(3, '0')}`;
};

function buildSrt(beats, nar, lang) {
  const out = [];
  let n = 0;
  beats.forEach((b, bi) => {
    const text = nar.__byIndex ? (nar['__i' + bi] || '') : (nar[b.id] || '');
    const parts = sentences(text || '');
    if (!parts.length) return;
    const total = parts.reduce((a, p) => a + p.length, 0) || 1;
    let cursor = b.start;
    for (const p of parts) {
      const dur = Math.max(0.9, b.dur * (p.length / total));
      n++;
      out.push(`${n}\n${ts(cursor)} --> ${ts(Math.min(b.start + b.dur - 0.05, cursor + dur))}\n${p}\n`);
      cursor += dur;
    }
  });
  return out.join('\n');
}

/* ---------- 录音轨：每段 mp3 补到 timings.dur，顺序拼接 ---------- */
function buildAudio(beats, audioDir, tmpDir) {
  const segs = [];
  for (const b of beats) {
    const mp3 = path.join(audioDir, b.id + '.mp3');
    if (!fs.existsSync(mp3)) { console.log(`    ! 缺配音 ${b.id}.mp3，用静音补位`); }
    segs.push({ mp3: fs.existsSync(mp3) ? mp3 : null, dur: b.dur });
  }
  const listFile = path.join(tmpDir, 'seg.txt');
  const lines = [];
  segs.forEach((s, i) => {
    const wav = path.join(tmpDir, `s${i}.wav`);
    if (s.mp3) {
      sh(`ffmpeg -y -loglevel error -i ${JSON.stringify(s.mp3)} -af "apad=whole_dur=${s.dur.toFixed(3)}" -ar 48000 -ac 1 ${JSON.stringify(wav)}`);
    } else {
      sh(`ffmpeg -y -loglevel error -f lavfi -i anullsrc=r=48000:cl=mono -t ${s.dur.toFixed(3)} ${JSON.stringify(wav)}`);
    }
    lines.push(`file '${wav}'`);
  });
  fs.writeFileSync(listFile, lines.join('\n'));
  const out = path.join(tmpDir, 'track.wav');
  sh(`ffmpeg -y -loglevel error -f concat -safe 0 -i ${JSON.stringify(listFile)} -ar 48000 -ac 1 ${JSON.stringify(out)}`);
  return out;
}

/* ---------- 主流程 ---------- */
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--mute-audio', '--force-device-scale-factor=1'] });

  for (const ch of only) {
    const isEn = ch.startsWith('en/');
    const lang = isEn ? 'en' : (langOpt || 'zh');
    const dir = path.join(ROOT, ch);
    const slug = slugOf(ch);
    const workDir = path.join(OUT, slug);
    fs.mkdirSync(workDir, { recursive: true });
    const tmpDir = fs.mkdtempSync('/tmp/rv-');

    const tl = readTimings(path.join(dir, 'audio', lang, 'timings.js'));
    const narFile = path.join(dir, lang === 'zh' ? 'narration.zh.json' : 'narration.en.json');
    let nar = fs.existsSync(narFile) ? JSON.parse(fs.readFileSync(narFile, 'utf8')) : {};
    if (!Object.keys(nar).length) {
      // ch01–ch03 这类老章没有旁白 JSON（旁白就是画面上的字）：从 transcript.html 的
      // 分节正文取，section 顺序与 beat 顺序一致，正好一段对一段。
      const tr = path.join(dir, 'transcript.html');
      if (fs.existsSync(tr)) {
        const html = fs.readFileSync(tr, 'utf8');
        const secs = [...html.matchAll(/<section id="b\d+">[\s\S]*?<\/section>/g)].map(m => m[0]);
        nar = {};
        secs.forEach((sec, i) => {
          const ps = [...sec.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(x => x[1].replace(/<[^>]+>/g, ''));
          nar['__i' + i] = ps.join(' ');
        });
        nar.__byIndex = true;
      }
    }
    const chapterTitle = (fs.readFileSync(path.join(dir, 'index.html'), 'utf8').match(/title:\s*'([^']*)'/) || [])[1] || ch;

    console.log(`\n▶ ${ch}  ${chapterTitle}`);

    /* 1) 录制 */
    const vdir = fs.mkdtempSync('/tmp/rvid-');
    const ctx = await browser.newContext({
      viewport: { width: W, height: H },
      recordVideo: { dir: vdir, size: { width: W, height: H } },
    });
    const page = await ctx.newPage();
    const tRec = Date.now();
    await page.goto('file://' + path.join(dir, 'index.html'), { waitUntil: 'load' });
    await page.waitForTimeout(700);

    // 录屏只留板书：藏工具栏与悬浮 UI，把 #frame 摆正成满画幅
    await page.addStyleTag({ content: `
      #bar { display: none !important; }
      #ui { display: none !important; }
      #caption { display: none !important; }
      #frame { left: 0 !important; top: 0 !important; transform: none !important;
               width: ${W}px !important; height: ${H}px !important; border-radius: 0 !important; box-shadow: none !important; }
      html, body { background: #22322d !important; }
    ` });

    const beats = await page.evaluate(() => {
      const out = []; let acc = 0;
      for (const b of window.BEATS) {
        const t = window.TIMINGS[b.id]; if (!t) continue;
        const pre = b.pre || 0;
        out.push({ id: b.id, start: acc, dur: pre + t.dur, pre });
        acc += pre + t.dur;
      }
      return out;
    });
    const total = beats.length ? beats[beats.length - 1].start + beats[beats.length - 1].dur : 0;
    console.log(`    ${beats.length} 段 · ${(total / 60).toFixed(1)} 分钟 · 录屏 ${(total + 2).toFixed(0)} 秒`);

    await page.evaluate(() => { const c = document.getElementById('cover'); if (c) c.hidden = true; });
    const tClick = Date.now();
    await page.evaluate(() => {
      const b = document.getElementById('bPlay'); if (b) b.click();
    });
    await page.waitForTimeout(Math.round((total + 2) * 1000));

    const video = page.video();
    await page.close(); await ctx.close();
    const webm = await video.path();
    const headTrim = (tClick - tRec) / 1000;
    console.log(`    录屏头裁掉 ${headTrim.toFixed(2)} 秒（封面静止段）`);

    /* 2) 音轨 + 合流 */
    const track = buildAudio(beats, path.join(dir, 'audio', lang), tmpDir);
    const mp4 = path.join(workDir, slug + '.mp4');
    sh(`ffmpeg -y -loglevel error -ss ${headTrim.toFixed(3)} -i ${JSON.stringify(webm)} -i ${JSON.stringify(track)} ` +
       `-map 0:v:0 -map 1:a:0 -t ${(total + 0.6).toFixed(2)} -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p ` +
       `-r 30 -c:a aac -b:a 160k -movflags +faststart ${JSON.stringify(mp4)}`);

    /* 3) 字幕 */
    const srt = path.join(workDir, slug + '.srt');
    fs.writeFileSync(srt, buildSrt(beats, nar, lang));

    /* 4) 封面图（从成片里取一帧，缩到 1280×720） */
    const thumbAt = Math.min(total * 0.25, 40);
    const thumb = path.join(workDir, 'thumb.jpg');
    sh(`ffmpeg -y -loglevel error -ss ${thumbAt.toFixed(1)} -i ${JSON.stringify(mp4)} -frames:v 1 -vf scale=1280:720 ${JSON.stringify(thumb)}`);

    /* 5) 元数据 */
    const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
    const chaptersBlock = beats.map((b, i) => `${i ? mmss(b.start) : '0:00'} ${b.id}`).join('\n');
    const meta = `# ${chapterTitle}

- 视频: \`${slug}.mp4\`（${W}×${H}, H.264 + AAC, 30fps）
- 时长: ${(total / 60).toFixed(1)} 分钟
- 字幕: \`${slug}.srt\`
- 封面: \`thumb.jpg\`
- 来源页: https://course.goodfun.studio/algorithms/${ch}/index.html
- 文字稿: https://course.goodfun.studio/algorithms/${ch}/transcript.html

## 建议标题
${chapterTitle}｜算法动画课

## 建议描述
${chapterTitle} —— 用动画把算法的每一步画出来。本章约 ${(total / 60).toFixed(0)} 分钟，${beats.length} 个片段。

完整文字稿（可搜索、可复制）：https://course.goodfun.studio/algorithms/${ch}/transcript.html
动画版（浏览器里可暂停、可跳步）：https://course.goodfun.studio/algorithms/${ch}/

章节：
${chaptersBlock}

讲稿与动画为本工作室原创；章节结构参考 Jeff Erickson《Algorithms》（CC BY 4.0，https://algorithms.wtf）。

## 建议标签
算法, 数据结构, ${chapterTitle.replace(/：.*/, '')}, 计算机科学, 动画讲解, 面试

## 上传时要做的事
1. 视频 → 上传 \`${slug}.mp4\`；封面 → 上传 \`thumb.jpg\`
2. 字幕 → 语言选${lang === 'zh' ? '中文（简体）' : 'English'}，上传 \`${slug}.srt\`
3. 描述里粘贴「章节」那段做时间戳（YouTube 会自动生成章节）
4. 播放列表：${lang === 'zh' ? '算法动画课（中文）' : 'Algorithms: Animated Course'}
`;
    fs.writeFileSync(path.join(workDir, 'meta.md'), meta);
    sh(`rm -rf ${JSON.stringify(tmpDir)}`);

    const size = (fs.statSync(mp4).size / 1e6).toFixed(1);
    const dur = sh(`ffprobe -v error -show_entries format=duration -of csv=p=0 ${JSON.stringify(mp4)}`).trim();
    console.log(`    ✓ ${slug}.mp4  ${size} MB / ${(+dur / 60).toFixed(2)} 分钟 · srt ${fs.statSync(srt).size} B`);
  }

  await browser.close();
  console.log(`\n输出目录: ${OUT}`);
})();