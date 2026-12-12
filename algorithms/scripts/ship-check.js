#!/usr/bin/env node
/**
 * ship-check.js —— 交付前一键验收（9 项全绿才算「可以发」）
 *
 * 为什么要有它：交付前的检查散在 5 个脚本 + 3 个人肉动作里（数 mp3、看 timings 格式、
 * 看 index.html 末尾三行、确认目录里登记了这一章）。少跑任何一项都能让「看着挺好」的
 * 一章带着死元素 / 音频对不上 / 目录里点不进去 上线。这个脚本把它们串成一次执行，
 * 并且**逐项打印实际数值**（不是只打 ✗），出错时能直接定位到行号或具体 beat。
 *
 * 用法：
 *   node algorithms/scripts/ship-check.js ch45              # 单章
 *   node algorithms/scripts/ship-check.js ch45 ch46 ch47    # 批量（每章一份汇总）
 *   node algorithms/scripts/ship-check.js ch45 --json       # 机器可读（给 worker / CI 用）
 *   node algorithms/scripts/ship-check.js ch45 --fast       # 跳过 4 个浏览器门禁（只查静态项）
 *   node algorithms/scripts/ship-check.js ch90 --root /tmp/ship-selftest/root
 *                                                           # 在仓库外的样本目录上跑（自测用）
 *
 * 退出码：0 = 全部通过；1 = 有失败项。
 *
 * 九项：
 *   [1] verify_ch.js          比值 / 覆盖 / demo 变色 三项均 0，且无 JS 报错
 *   [2] visual-audit.js --strict  OVERLAP / OUTSIDE / ORIGIN / EMPTY / ERROR 均 0
 *   [3] dead-elements.js      从未显示的元素 0
 *   [4] contrast-audit.js     对比度 <2 的条目 0
 *   [5] tween-args.js         t0/dur 写反 0 处
 *   [6] 音频真实性            mp3 个数 == BEATS 个数；ffprobe 实测时长与 timings.dur 对齐
 *   [7] timings 格式          audio/zh/timings.js 必须是 window.TIMINGS，每个 beat 有 dur/marks/cues
 *   [8] 结构                  index.html 末尾有 `BEATS = BEATS.map(` / `window.BEATS =` / `boot()`
 *   [9] 目录登记              algorithms/index.html 的 units 里有 chNN/index.html 条目
 *
 * 口径说明（[6]）：timings 的 dur 通常 = mp3 实测时长 + 一个统一的 tail（ch44 实测是 1.00s，
 * 每章一致）。所以不能直接拿 |dur - 实测| 比 0.15 —— 那会把「统一 tail」当成 14 个错误。
 * 这里的做法：先取全章 (dur - 实测) 的中位数当作本章 tail，再要求**每个 beat 相对该 tail
 * 的偏差 ≤ 0.15s**。这样「某个 mp3 换了 / 少放 / 多放」一定报出来，统一 tail 不误报。
 * 同时要求 tail ∈ [-0.15, 3.0]：小于 -0.15 说明音频比 timings 还长（旁白会被切），
 * 大于 3.0 说明 beat 尾部有超过 3 秒的死等。
 *
 * ⚠ 解析纪律：子脚本输出格式一变，本脚本**必须报 fail 并贴出原始输出尾部**，
 * 绝不能因为「没找到失败字样」就判通过 —— 只会说 pass 的检查脚本等于没有。
 * （借鉴 tween-args.js 的历史教训：脚本报 0 曾被当成真没有，实际漏掉 59 处。）
 */
'use strict';
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// ── 路径 ──────────────────────────────────────────────────────────────
const REPO = process.env.SHIP_REPO || '/Users/ivywu/course';   // ~/course（verify_ch.js 所在）
const argv = process.argv.slice(2);

function flagValue(name, dflt) {
  const i = argv.indexOf(name);
  if (i < 0) return dflt;
  const v = argv[i + 1];
  return (v && !v.startsWith('--')) ? v : dflt;
}
const ROOT = path.resolve(flagValue('--root', process.env.SHIP_ROOT || path.join(REPO, 'algorithms')));
const TIMEOUT = Number(flagValue('--timeout', 420));     // 每项子命令的软超时（秒），本机无 coreutils timeout
const JSONOUT = argv.includes('--json');
const FAST = argv.includes('--fast');
const chapters = argv.filter(a => /^ch\d+$/.test(a));

const SCRIPTS = __dirname;                 // 四个门禁脚本与本文件同目录（样本根目录里没有 scripts/）
const TOL = 0.15;          // 单 beat 偏差容差（秒）
const TAIL_MIN = -0.15;    // tail 下限：audio 不能比 timings 更长
const TAIL_MAX = 3.0;      // tail 上限：不能有超长死等

// ── 小工具 ────────────────────────────────────────────────────────────
const p2 = n => String(n).padStart(2, ' ');

function sh(file, args, opts = {}) {
  const secs = opts.timeout || TIMEOUT;
  const cmd = ['perl', '-e', `alarm ${secs}; exec @ARGV`, file, ...args];
  const t0 = Date.now();
  const r = spawnSync(cmd[0], cmd.slice(1), {
    cwd: opts.cwd || REPO,
    encoding: 'utf8',
    maxBuffer: 64 << 20,
    timeout: (secs + 15) * 1000,
    env: { ...process.env, SHIP_ROOT: ROOT, TA_ROOT: ROOT },
  });
  return {
    out: (r.stdout || '') + (r.stderr || ''),
    code: r.status,
    signal: r.signal,
    ms: Date.now() - t0,
    spawnErr: r.error,
    timedOut: r.signal === 'SIGALRM' || (r.error && r.error.code === 'ETIMEDOUT'),
  };
}

const tail = (lines, n = 8) => lines.slice(-n).map(l => '  │ ' + l.slice(0, 200));

function lineNo(s, idx) { let n = 1; for (let i = 0; i < idx; i++) if (s.charCodeAt(i) === 10) n++; return n; }

function median(arr) {
  const a = [...arr].sort((x, y) => x - y);
  if (!a.length) return NaN;
  const m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

/** 显示宽度（CJK 占两格）：label 里有中文，按 code unit padEnd 会对不齐 */
const dispW = s => [...s].reduce((n, c) => n + (/[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE6F\uFF00-\uFF60\uFFE0-\uFFE6]/.test(c) ? 2 : 1), 0);
const padW = (s, w) => s + ' '.repeat(Math.max(0, w - dispW(s)));

/** 逗号式拼接（中文顿号） */
const joinCn = a => a.join('、');

// ── 静态解析：window.BEATS / const BEATS 里的 beat id 列表 ─────────────
// 需要跳过字符串、模板字符串、单双行注释，否则 `${arr[0]}` 或注释里的 `[` 会把层数带偏。
function scanBeatIds(html) {
  const hit = /BEATS\s*=\s*\[/.exec(html);
  if (!hit) return null;
  const start = html.indexOf('[', hit.index);
  const ids = [];
  let depth = 0, quote = null;
  for (let k = start; k < html.length; k++) {
    const c = html[k], n = html[k + 1];
    if (quote) {
      if (c === '\\') { k++; continue; }
      if (c === quote) quote = null;
      continue;
    }
    if (c === '/' && n === '/') { while (k < html.length && html[k] !== '\n') k++; continue; }
    if (c === '/' && n === '*') { k += 2; while (k < html.length && !(html[k] === '*' && html[k + 1] === '/')) k++; k++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '[') {
      depth++;
      if (depth === 2) {                     // 顶层元素开始
        const m = html.slice(k + 1, k + 160).match(/^\s*['"]([^'"]+)['"]/);
        ids.push(m ? m[1] : `(beat#${ids.length + 1})`);
      }
      continue;
    }
    if (c === ']') { depth--; if (depth === 0) break; }
  }
  return ids;
}

/**
 * 执行 timings.js 拿 TIMINGS。
 * 用 vm 的同一 context 跑两条语句：顶层 `const TIMINGS` 虽然不挂 window，但留在该
 * context 的全局词法作用域里，第二条语句读得到 —— 于是「格式不对」与「数据对不上」
 * 能分开报：格式项（[7]）照规范要求 window.TIMINGS，音频项（[6]）仍能测时长。
 */
function loadTimings(file) {
  const src = fs.readFileSync(file, 'utf8');
  const sandbox = {};
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  let err = null;
  try { vm.runInContext(src, ctx, { timeout: 5000 }); } catch (e) { err = e.message; }
  const onWindow = !!(sandbox.TIMINGS && typeof sandbox.TIMINGS === 'object');
  let timings = onWindow ? sandbox.TIMINGS : null;
  let viaLexical = false;
  if (!timings && !err) {
    try {
      timings = vm.runInContext('typeof TIMINGS !== "undefined" ? TIMINGS : null', ctx, { timeout: 3000 });
      viaLexical = !!(timings && typeof timings === 'object');
    } catch (e) { /* 读不到就是真的没有 */ }
  }
  return { timings: timings && typeof timings === 'object' ? timings : null, src, err, onWindow, viaLexical };
}

function ffprobeDuration(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file],
    { encoding: 'utf8', timeout: 20000 });
  if (r.error) return { err: r.error.code === 'ENOENT' ? 'ffprobe 不存在（brew install ffmpeg）' : r.error.message };
  const v = parseFloat((r.stdout || '').trim());
  if (!isFinite(v)) return { err: 'ffprobe 未给出时长: ' + ((r.stderr || '').trim().slice(0, 120) || '(空)') };
  return { dur: v };
}

// ── 九项检查 ──────────────────────────────────────────────────────────
// 每项返回 { ok, why: [人可读原因], info: 通过时的一句话 }

function checkVerify(ch) {                                    // [1]
  const f = path.join(REPO, 'verify_ch.js');
  if (!fs.existsSync(f)) return { ok: false, why: [`找不到 ${f}`] };
  const r = sh('node', [f, ch]);
  const lines = r.out.split('\n').map(l => l.replace(/\s+$/, '')).filter(Boolean);
  if (r.timedOut) return { ok: false, why: [`超时 >${TIMEOUT}s：perl -e 'alarm ${TIMEOUT}; exec @ARGV' node verify_ch.js ${ch}`] };
  const sum = lines.find(l => /比值不达标/.test(l));
  if (!sum) return { ok: false, why: ['没看到末行汇总，verify_ch.js 可能崩了', ...tail(lines)], raw: r.out };
  const m = sum.match(/比值不达标\s*(\d+)[,，]\s*覆盖不达标\s*(\d+)[,，]\s*demo无变色\s*(\d+)\s*\|\s*JS错误[:：]\s*(.*)$/);
  if (!m) return { ok: false, why: ['汇总行格式无法解析：' + sum], raw: r.out };
  const [badR, badC, badK] = [+m[1], +m[2], +m[3]];
  const jsErr = (m[4] || '').trim();
  const noJsErr = /^(无|none|None|)$/.test(jsErr);
  const head = lines.find(l => /beats/.test(l)) || '';
  const badRows = lines.filter(l => l.includes('✗') && l.includes('|')).slice(0, 6);
  const why = [];
  if (badR) why.push(`比值不达标 ${badR} 个（要求 animEnd/TIMINGS.dur ∈ [0.8, 1.2]）`);
  if (badC) why.push(`覆盖不达标 ${badC} 个（要求最后一次可见变化 / dur ≥ 0.7）`);
  if (badK) why.push(`demo beat 无颜色变化 ${badK} 个`);
  if (!noJsErr) why.push(`JS 报错：${jsErr}`);
  if (why.length) { why.push('不合格 beat：', ...badRows.map(l => '  ' + l.trim())); return { ok: false, why }; }
  return { ok: true, info: `${head.replace(/\s+/g, ' ').trim() || ch} | 比值/覆盖/变色 均 0 | JS错误 无` };
}

function checkVisualStrict(ch) {                              // [2]
  const f = path.join(SCRIPTS, 'visual-audit.js');
  if (!fs.existsSync(f)) return { ok: false, why: [`找不到 ${f}`] };
  const r = sh('node', [f, '--strict', ch]);
  const lines = r.out.split('\n').map(l => l.replace(/\s+$/, '')).filter(Boolean);
  if (r.timedOut) return { ok: false, why: [`超时 >${TIMEOUT}s：node algorithms/scripts/visual-audit.js --strict ${ch}`] };
  const sum = lines.find(l => /OVERLAP\s+\d+/.test(l));
  if (!sum) return { ok: false, why: ['没看到 OVERLAP/OUTSIDE/… 汇总行，脚本可能崩了', ...tail(lines)], raw: r.out };
  const g = k => { const m = sum.match(new RegExp(k + '\\s+(\\d+)')); return m ? +m[1] : NaN; };
  const [ov, out, org, emp, err] = ['OVERLAP', 'OUTSIDE', 'ORIGIN', 'EMPTY', 'ERROR'].map(g);
  if ([ov, out, org, emp, err].some(v => !isFinite(v))) {
    return { ok: false, why: ['汇总行缺字段，无法解析：' + sum], raw: r.out };
  }
  const detail = lines.filter(l => /^\s+\[(OVERLAP|OUTSIDE|ORIGIN|EMPTY|ERROR)\]/.test(l)).slice(0, 8);
  const bad = ov + out + org + emp + err;
  if (!bad) return { ok: true, info: 'OVERLAP 0 | OUTSIDE 0 | ORIGIN 0 | EMPTY 0 | ERROR 0（--strict）' };
  const why = [];
  if (ov) why.push(`OVERLAP ${ov} 处（两个元素压在一起）`);
  if (out) why.push(`OUTSIDE ${out} 处（跑出画布）`);
  if (org) why.push(`ORIGIN ${org} 处（画在左上角，多半是 circle 用了 x/y 而不是 cx/cy）`);
  if (emp) why.push(`EMPTY ${emp} 个 beat（可见元素 < 6）`);
  if (err) why.push(`ERROR ${err} 处（页面/脚本异常）`);
  why.push('  命中明细：', ...detail.map(l => '  ' + l.trim()));
  return { ok: false, why };
}

function checkDead(ch) {                                      // [3]
  const f = path.join(SCRIPTS, 'dead-elements.js');
  if (!fs.existsSync(f)) return { ok: false, why: [`找不到 ${f}`] };
  const r = sh('node', [f, ch]);
  const lines = r.out.split('\n').map(l => l.replace(/\s+$/, '')).filter(Boolean);
  if (r.timedOut) return { ok: false, why: [`超时 >${TIMEOUT}s：node algorithms/scripts/dead-elements.js ${ch}`] };
  const own = lines.find(l => new RegExp('^' + ch + '\\s').test(l));
  if (!own) return { ok: false, why: ['没有本章的结果行，脚本可能崩了', ...tail(lines)], raw: r.out };
  const m = own.match(/从未显示的元素\s+(\d+)\s+涉及\s*beat\s+(\d+)/);
  if (!m) return { ok: false, why: ['结果行格式无法解析：' + own], raw: r.out };
  const n = +m[1];
  if (!n) return { ok: true, info: '从未显示的元素 0' };
  const detail = lines.filter(l => /^\s{4,}\S/.test(l) && !/^\s+-/.test(l)).slice(0, 6);
  return { ok: false, why: [`从未显示的元素 ${n} 个，涉及 beat ${m[2]} 个（建了但没 tw 到 o>0）`, ...detail.map(l => l.trim())] };
}

function checkPlay(ch) {                                      // [11]
  const f = path.join(SCRIPTS, 'play-smoke.js');
  if (!fs.existsSync(f)) return { ok: false, why: [`找不到 ${f}`] };
  const r = sh('node', [f, ch]);
  const lines = r.out.split('\n').map(l => l.replace(/\s+$/, '')).filter(Boolean);
  if (r.timedOut) return { ok: false, why: [`超时 >${TIMEOUT}s：node algorithms/scripts/play-smoke.js ${ch}`] };
  const own = lines.find(l => new RegExp('^' + ch + '\\s').test(l));
  if (!own) return { ok: false, why: ['没有本章的结果行，脚本可能崩了', ...tail(lines)], raw: r.out };
  if (/✓/.test(own)) return { ok: true, info: own.replace(/^\S+\s+✓\s+/, '') };
  return { ok: false, why: [own.replace(/^\S+\s+✗\s+/, '')] };
}

function checkContrast(ch) {                                  // [4]
  const f = path.join(SCRIPTS, 'contrast-audit.js');
  if (!fs.existsSync(f)) return { ok: false, why: [`找不到 ${f}`] };
  const r = sh('node', [f, ch]);
  const lines = r.out.split('\n').map(l => l.replace(/\s+$/, '')).filter(Boolean);
  if (r.timedOut) return { ok: false, why: [`超时 >${TIMEOUT}s：node algorithms/scripts/contrast-audit.js ${ch}`] };
  const sum = lines.find(l => /对比度\s*<2\s*的章节/.test(l));
  if (!sum) return { ok: false, why: ['没看到「对比度 <2 的章节: n/m」汇总行，脚本可能崩了', ...tail(lines)], raw: r.out };
  const m = sum.match(/对比度\s*<2\s*的章节[:：]\s*(\d+)\s*\/\s*(\d+)/);
  if (!m) return { ok: false, why: ['汇总行格式无法解析：' + sum], raw: r.out };
  const n = +m[1];
  if (!n) return { ok: true, info: '对比度 <2 的条目 0' };
  const own = lines.filter(l => new RegExp('^' + ch + '\\s+\\d+\\s+条').test(l));
  const why = [`对比度 <2 的条目 ${own.length ? own.length : n} 条（阈值 2.0；WCAG AA 大字号要求 3.0，低于 2.0 就是「真看不见」）`];
  if (own.length) why.push('  命中明细：', ...own.map(l => '  ' + l.trim()));
  else why.push('  （脚本未打印本章明细，用 node algorithms/scripts/contrast-audit.js ' + ch + ' 复现）');
  return { ok: false, why };
}

function checkTween(ch) {                                     // [5]
  const f = path.join(SCRIPTS, 'tween-args.js');
  if (!fs.existsSync(f)) return { ok: false, why: [`找不到 ${f}`] };
  const r = sh('node', [f, ch]);
  const lines = r.out.split('\n').map(l => l.replace(/\s+$/, '')).filter(Boolean);
  if (r.timedOut) return { ok: false, why: [`超时 >${TIMEOUT}s：node algorithms/scripts/tween-args.js ${ch}`] };
  const okLine = lines.find(l => /未发现\s*t0\/dur\s*写反/.test(l));
  if (okLine) return { ok: true, info: 't0/dur 写反 0 处' };
  const own = lines.find(l => new RegExp('^' + ch + '\\s').test(l) && /t0\/dur/.test(l));
  const tot = lines.find(l => /^合计\s*\d+\s*处/.test(l));
  if (!own && !tot) return { ok: false, why: ['既没有「✓ 未发现 t0/dur 写反」也没有本章命中行，脚本可能崩了', ...tail(lines)], raw: r.out };
  const m = (own || '').match(/(\d+)\s*处/);
  const n = m ? +m[1] : NaN;
  const detail = lines.filter(l => /^\s+L\d+\s+tw\(/.test(l)).slice(0, 6);
  return { ok: false, why: [`t0/dur 写反 ${isFinite(n) ? n + ' 处' : '（数值未解析）'} —— 第 3 参是开始时刻、第 4 参是持续时长，写反会让元素提前出现`, ...detail.map(l => l.trim())] };
}

function checkAudio(ch, ctx) {                                // [6]
  const dir = path.join(ROOT, ch, 'audio/zh');
  const why = [];
  if (!fs.existsSync(dir)) return { ok: false, why: [`没有音频目录 ${dir}`] };
  const mp3s = fs.readdirSync(dir).filter(f => f.toLowerCase().endsWith('.mp3')).sort();
  const ids = ctx.beatIds || [];
  if (!ids.length) return { ok: false, why: ['解析不到 window.BEATS，无法与音频比对（先看 [8] 结构项）'] };
  const names = new Set(mp3s.map(f => f.replace(/\.mp3$/i, '')));
  const idSet = new Set(ids);
  const missing = ids.filter(id => !names.has(id));             // beat 没音频
  const extra = mp3s.filter(f => !idSet.has(f.replace(/\.mp3$/i, '')));  // 音频没 beat
  if (mp3s.length !== ids.length) why.push(`个数不一致：audio/zh/*.mp3 = ${mp3s.length} 个，window.BEATS = ${ids.length} 个`);
  if (missing.length) why.push(`beat 没有对应 mp3：${joinCn(missing)}`);
  if (extra.length) why.push(`多余的 mp3（没有同名 beat）：${joinCn(extra)}`);

  // 个数不对也要继续量时长：少一个 mp3 的同时常常还错着一段音频，只报个数等于把一半问题藏起来。
  const T = ctx.timings;
  if (!T) {
    why.push('audio/zh/timings.js 里没有 window.TIMINGS，无法比对时长（见 [7]）');
    return { ok: false, why };
  }
  const rows = [];
  for (const id of ids) {
    if (!names.has(id)) continue;                                // 缺失的已在上面记过
    const file = path.join(dir, id + '.mp3');
    if (fs.statSync(file).size === 0) { why.push(`${id}.mp3 是 0 字节（空文件，等于没配音）`); continue; }
    const probe = ffprobeDuration(file);
    if (probe.err) { why.push(`ffprobe 失败（${id}.mp3）：${probe.err}`); continue; }
    const dur = T[id] && typeof T[id].dur === 'number' ? T[id].dur : null;
    if (dur === null) { why.push(`timings 里没有 ${id}.dur`); continue; }
    rows.push({ id, actual: probe.dur, dur, diff: +(dur - probe.dur).toFixed(3) });
  }
  if (rows.length < 2) return { ok: false, why };

  const tailMed = median(rows.map(r => r.diff));
  const tailR = Math.round(tailMed * 1000) / 1000;
  const off = rows.filter(r => Math.abs(r.diff - tailMed) > TOL + 1e-9);
  const tailBad = tailMed < TAIL_MIN || tailMed > TAIL_MAX;
  if (tailBad) why.push(`全章 tail = ${tailR.toFixed(2)}s 超出允许区间 [${TAIL_MIN}, ${TAIL_MAX}]`
    + (tailMed < TAIL_MIN ? '：音频比 timings.dur 还长，旁白会被切' : '：beat 尾部死等过长'));
  off.forEach(r => why.push(`${r.id}: mp3 ${r.actual.toFixed(3)}s vs timings.dur ${r.dur.toFixed(2)}s`
    + `（差 ${r.diff.toFixed(3)}s，本章统一 tail ${tailR.toFixed(2)}s → 偏差 ${(r.diff - tailMed).toFixed(3)}s > ${TOL}s）`));
  if (why.length) return { ok: false, why };

  const worst = rows.reduce((a, b) => Math.abs(b.diff - tailMed) > Math.abs(a.diff - tailMed) ? b : a);
  return {
    ok: true,
    info: `${rows.length} 个 mp3 == ${ids.length} beats；统一 tail ${tailR.toFixed(2)}s，`
      + `逐个偏差 ≤ ${TOL}s（最大 ${Math.abs(worst.diff - tailMed).toFixed(3)}s @ ${worst.id}）`,
  };
}

function checkTimings(ch, ctx) {                               // [7]
  const f = path.join(ROOT, ch, 'audio/zh/timings.js');
  if (!fs.existsSync(f)) return { ok: false, why: [`没有 ${f}`] };
  const { timings, src, err, onWindow } = ctx.timingsSrc;
  const why = [];
  if (err) why.push(`timings.js 执行报错：${err}`);
  if (!timings) {
    why.push(`文件里没有可用的 TIMINGS（${src.trim() ? '声明了但读不出来' : '内容为空'}）`);
    return { ok: false, why };
  }
  if (!onWindow) {
    const m = /(?:^|\n)\s*(?:const|let|var)\s+TIMINGS\s*=/.exec(src);
    why.push(m
      ? `第 ${lineNo(src, m.index + (m[0].startsWith('\n') ? 1 : 0))} 行用了 \`${m[0].trim().split(/\s+/)[0]} TIMINGS =\`；`
        + '顶层 const/let 不会挂到 window 上（本页自己有时还能读到，但验收/外部脚本按 window.TIMINGS 取是取不到的），统一写成 `window.TIMINGS = { … }`'
      : '没有写成 `window.TIMINGS = { … }`');
  }
  const ids = ctx.beatIds || [];
  if (!ids.length) return { ok: false, why: ['解析不到 window.BEATS，无法核对 timings 覆盖（先看 [8]）'] };
  const keys = Object.keys(timings);
  const lost = ids.filter(id => !keys.includes(id));
  const ghost = keys.filter(k => !ids.includes(k));
  if (lost.length) why.push(`这些 beat 在 timings 里没有条目：${joinCn(lost)}`);
  if (ghost.length) why.push(`timings 里有这些条目不匹配任何 beat：${joinCn(ghost)}（改名后忘了同步？）`);
  for (const id of ids) {
    const t = timings[id];
    if (!t || typeof t !== 'object') continue;
    if (typeof t.dur !== 'number' || !(t.dur > 0)) why.push(`${id}.dur 不是正数：${JSON.stringify(t.dur)}`);
    if (!t.marks || typeof t.marks !== 'object' || Array.isArray(t.marks)) why.push(`${id}.marks 缺失或不是对象`);
    else {
      const bad = Object.entries(t.marks).filter(([, v]) => typeof v !== 'number' || v < 0 || v > t.dur + 1e-6);
      if (bad.length) why.push(`${id}.marks 有越界/非数值：${bad.slice(0, 3).map(([k, v]) => `${k}=${v}（dur=${t.dur}）`).join('、')}`);
    }
    if (!Array.isArray(t.cues)) why.push(`${id}.cues 缺失或不是数组`);
  }
  if (why.length) return { ok: false, why };
  const totalMarks = ids.reduce((n, id) => n + Object.keys(timings[id].marks).length, 0);
  const emptyMarks = ids.filter(id => !Object.keys(timings[id].marks).length).length;
  return {
    ok: true,
    info: `window.TIMINGS ✓  ${ids.length} 个 beat，${totalMarks} 个 marks，cues 齐全`
      + (emptyMarks ? `（${emptyMarks} 个 beat 的 marks 为空——老章常见，结构合法但无法按 mark 对轴）` : ''),
  };
}

function checkStructure(ch, ctx) {                             // [8]
  const f = path.join(ROOT, ch, 'index.html');
  if (!fs.existsSync(f)) return { ok: false, why: [`没有 ${f}`] };
  const html = fs.readFileSync(f, 'utf8');
  const want = [
    // 两种写法等价，都要认：
    //   a) BEATS = BEATS.map(([id,title,run,extra]) => ...)
    //   b) const BEATS = [ ... ].map(([id,title,run,extra]) => ...)   ← ch01/ch02 就是这种
    // 早先只认 (a)，把 ch01/ch02 误判成「缺归一化」。
    [/(?:window\.)?BEATS\s*=\s*(?:window\.)?BEATS\.map\s*\(|\]\.map\s*\(\s*\(?\s*\[\s*id\s*,\s*title\s*,\s*run/g,
     '`BEATS = BEATS.map([id,title,run,extra] => …)`，或等价的 `[...].map(([id,title,run,extra]) => …)`'],
    [/window\.BEATS\s*=\s*(?!\[)/g, '`window.BEATS = BEATS;`（挂到 window，验收脚本才读得到）'],
    [/\bboot\s*\(\s*\)\s*;/g, '`boot();`（启动引擎）'],
  ];
  const why = [];
  const found = [];
  for (const [re, desc] of want) {
    const all = [...html.matchAll(re)];          // 取**最后一次**出现：`window.BEATS = [` 那种数组定义不算
    if (!all.length) why.push(`缺 ${desc}`);
    else found.push({ desc, line: lineNo(html, all[all.length - 1].index) });
  }
  // 顺序检查：三句必须紧挨在 BEATS 数组之后（map → window.BEATS → boot），
  // 而不是散在文件各处。判据用字符跨度，不按「文件最后 N 行」——ch23 在 </html>
  // 后面还留了一段调试脚本，按行数判会误报成「启动代码不在末尾」。
  if (!why.length) {
    const pos = want.map(([re]) => { const all = [...html.matchAll(re)]; return all[all.length - 1].index; });
    const span = pos[2] - pos[0];
    if (!(pos[0] <= pos[1] && pos[1] < pos[2])) {
      why.push(`三句顺序不对（BEATS.map@L${found[0].line} / window.BEATS@L${found[1].line} / boot()@L${found[2].line}），应为 map → window.BEATS → boot()`);
    } else if (span > 1200) {
      why.push(`三句相距 ${span} 字符（L${found[0].line} → L${found[2].line}），不像紧挨在文件末尾的启动块`);
    }
  }
  if (why.length) return { ok: false, why };
  return { ok: true, info: `BEATS.map L${found[0].line} → window.BEATS L${found[1].line} → boot() L${found[2].line}，三句齐全且紧挨在文件尾` };
}

function checkRegistry(ch) {                                   // [9]
  const f = path.join(ROOT, 'index.html');
  if (!fs.existsSync(f)) return { ok: false, why: [`没有目录页 ${f}`] };
  const html = fs.readFileSync(f, 'utf8');
  const n = ch.replace(/^ch/, '');
  const re = new RegExp(`['"\`]${ch}/index\\.html['"\`]`);
  const m = re.exec(html);
  if (!m) {
    const chNum = new RegExp(`chapter:\\s*${Number(n)}\\b`).exec(html);
    return {
      ok: false,
      why: [
        `algorithms/index.html 的 units 里没有指向 "${ch}/index.html" 的条目 —— 目录页点不进这一章`,
        chNum ? `（倒是有 chapter: ${Number(n)} 的条目但 href 不对，第 ${lineNo(html, chNum.index)} 行）` : '（连 chapter 号都没登记）',
        `加一行形如：['第N章　标题', <beat 数>, { chapter: ${Number(n)}, href: '${ch}/index.html' }]`,
      ],
    };
  }
  const ln = lineNo(html, m.index);
  const line = html.split('\n')[ln - 1].trim();
  return { ok: true, info: `L${ln}  ${line.slice(0, 96)}` };
}

// ── [10] 设计文档：存在 + 六节齐全 + 数字与实测对账 ───────────────────────
// 手册第十三节承诺「ship-check 会检查 DESIGN.md 的 beat 数与时长」，此前只写在文档里没实现。
// 判据：文档里 `| beat 数 | N |` 与 `| 总时长 | X s` 必须与 window.TIMINGS 实测一致
// （时长容差 1%），且六节二级标题齐全。文档与实际不符 = 不合格。
function checkDesign(ch, ctx) {
  const f = path.join(ROOT, ch, 'DESIGN.md');
  if (!fs.existsSync(f)) {
    return { ok: false, why: [`缺 ${ch}/DESIGN.md（课程设计文档是交付物，见手册第十三节）`] };
  }
  const md = fs.readFileSync(f, 'utf8');
  const why = [];

  // 小节名允许同义：早期手写文档用的是「Beat 设计 / 核心动画重点 / 已知问题和修复」等，
  // 实质内容等价，不该因为措辞不同判不合格。
  const NEED = [
    ['章节概览'],
    ['时间轴约定', '时间轴'],
    ['Beat 结构与内容', 'Beat 结构', 'Beat 设计', 'Beat'],
    ['核心动画重点', '核心动画'],
    ['各 beat 内容要点', '各 beat', '各Beat', '内容要点'],
    ['已知问题和修复', '已知问题与修复', '已知问题'],
  ];
  const missing = NEED
    .filter(alts => !alts.some(k => new RegExp(`^##\\s*[^\\n]*${k}`, 'm').test(md)))
    .map(alts => alts[0]);
  if (missing.length) why.push(`缺小节：${missing.join('、')}（六节结构见 DESIGN_TEMPLATE.md）`);

  const tm = ctx.timings;
  if (!tm) {
    return { ok: false, why: [...why, '读不到 window.TIMINGS，无法对账'] };
  }
  const realBeats = Object.keys(tm).length;
  const realDur = Object.values(tm).reduce((n, v) => n + (v.dur || 0), 0);

  const mB = md.match(/^\|\s*beat\s*数\s*\|\s*\**\s*(\d+)/m);
  if (!mB) why.push('「章节概览」表里找不到 `| beat 数 | N |`，无法对账');
  else if (+mB[1] !== realBeats) why.push(`文档称 beat 数 ${mB[1]}，实测 ${realBeats}（差 ${Math.abs(+mB[1]-realBeats)}）`);

  const mD = md.match(/^\|\s*总时长\s*\|\s*[^\d\n]*?(\d+(?:\.\d+)?)\s*s/m);
  if (!mD) why.push('「章节概览」表里找不到 `| 总时长 | X s |`，无法对账');
  else {
    const claimed = parseFloat(mD[1]);
    const dev = Math.abs(claimed - realDur) / (realDur || 1);
    if (dev > 0.01) why.push(`文档称总时长 ${claimed}s，实测 ${realDur.toFixed(1)}s（偏差 ${(dev*100).toFixed(1)}% > 1%）`);
  }

  if (why.length) return { ok: false, why };
  return { ok: true, info: `六节齐全；${realBeats} beats / ${realDur.toFixed(1)}s 与文档一致` };
}

// ── 单项 → 一行输出 ───────────────────────────────────────────────────
const NAMES = {
  1: '动画指标（verify_ch）',
  2: '视觉体检 --strict（visual-audit）',
  3: '死元素（dead-elements）',
  4: '对比度（contrast-audit）',
  5: 'tw 参数写反（tween-args）',
  6: '音频真实性（个数 + 时长）',
  7: 'timings 格式',
  8: '章节结构（末尾三句）',
  9: '目录登记（index.html units）',
  10: '设计文档（DESIGN.md 与实测对账）',
  11: '真实播放冒烟（play-smoke）',
};
const SHORT = { 1: '动画指标', 2: '视觉体检', 3: '死元素', 4: '对比度', 5: 'tw参数', 6: '音频', 7: 'timings格式', 8: '结构', 9: '目录登记', 10: '设计文档', 11: '播放冒烟' };

function runChapter(ch) {
  const htmlFile = path.join(ROOT, ch, 'index.html');
  const ctx = { beatIds: [], timingsSrc: { timings: null, src: '', err: null } };
  if (fs.existsSync(htmlFile)) ctx.beatIds = scanBeatIds(fs.readFileSync(htmlFile, 'utf8')) || [];
  const tf = path.join(ROOT, ch, 'audio/zh/timings.js');
  if (fs.existsSync(tf)) ctx.timingsSrc = loadTimings(tf);
  ctx.timings = ctx.timingsSrc.timings;

  const order = FAST ? [5, 6, 7, 8, 9, 10] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const total = order.length;
  const results = [];

  if (!JSONOUT) {
    console.log(`\n${ch}  交付验收   root=${ROOT}`);
    if (FAST) console.log('(--fast：跳过 4 个浏览器门禁，只看静态项)');
    console.log('─'.repeat(78));
  }

  for (let i = 0; i < order.length; i++) {
    const k = order[i];
    const label = `[${k}/${order.length}] ${NAMES[k]}`;
    // 进度打 stderr（stdout 只留结果，方便粘贴/--json）；TTY 下原位刷新，管道下逐行
    if (!JSONOUT) {
      if (process.stderr.isTTY) process.stderr.write(`${label} …\r`);
      else process.stderr.write(`${label} …\n`);
    }
    const t0 = Date.now();
    let r;
    try {
      r = k === 1 ? checkVerify(ch)
        : k === 2 ? checkVisualStrict(ch)
          : k === 3 ? checkDead(ch)
            : k === 4 ? checkContrast(ch)
              : k === 5 ? checkTween(ch)
                : k === 6 ? checkAudio(ch, ctx)
                  : k === 7 ? checkTimings(ch, ctx)
                    : k === 8 ? checkStructure(ch, ctx)
                      : k === 9 ? checkRegistry(ch)
                        : k === 10 ? checkDesign(ch, ctx)
                          : checkPlay(ch);
    } catch (e) {
      r = { ok: false, why: [`检查项内部异常：${e && e.message}`, (e && e.stack || '').split('\n')[1] || ''] };
    }
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    results.push({ no: k, name: SHORT[k], ok: !!(r && r.ok), why: (r && r.why) || [], info: (r && r.info) || '', secs });

    if (!JSONOUT) {
      if (process.stderr.isTTY) process.stderr.write('\r' + ' '.repeat(110) + '\r');
      if (r && r.ok) {
        console.log(`${padW(label, 44)} ✓ ${secs}s  ${r.info || ''}`);
      } else {
        console.log(`${padW(label, 44)} ✗ ${secs}s`);
        for (const w of (r.why || [])) console.log(`    ${w.startsWith('  ') ? w : '× ' + w}`);
      }
    } else if (!r.ok) {
      process.stderr.write(`${ch} [${k}] ${SHORT[k]} 失败\n`);
    }
  }

  const okN = results.filter(r => r.ok).length;
  const failed = results.filter(r => !r.ok).map(r => SHORT[r.no]);
  const kind = FAST ? ' 静态项' : '';
  const verdict = okN === total
    ? `${ch}: ${okN}/${total}${kind} 通过`
    : `${ch}: ${okN}/${total}${kind} 通过（失败：${joinCn(failed)}）`;

  if (!JSONOUT) {
    console.log('─'.repeat(78));
    console.log((okN === total ? '✓ ' : '✗ ') + verdict);
  }
  return { ch, ok: okN === total, passed: okN, total, failed: results.filter(r => !r.ok), all: results, verdict };
}

// ── main ──────────────────────────────────────────────────────────────
(() => {
  if (!chapters.length) {
    console.error('用法：node algorithms/scripts/ship-check.js <chNN …> [--json] [--fast] [--root DIR]');
    process.exit(2);
  }
  if (!fs.existsSync(path.join(ROOT, 'index.html'))) {
    console.error(`✗ root 下没有 index.html：${ROOT}（用 --root 指定章节所在目录）`);
    process.exit(2);
  }
  const reports = chapters.map(runChapter);
  if (JSONOUT) console.log(JSON.stringify(reports, null, 1));
  else if (reports.length > 1) {
    console.log('\n' + '='.repeat(78));
    for (const r of reports) console.log((r.ok ? '✓ ' : '✗ ') + r.verdict);
  }
  process.exit(reports.every(r => r.ok) ? 0 : 1);
})();
