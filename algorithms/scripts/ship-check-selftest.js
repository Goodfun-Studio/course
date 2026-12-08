#!/usr/bin/env node
/**
 * ship-check-selftest.js —— 给 ship-check.js 做的「负样本」回归测试
 *
 * 为什么需要它：只会说 pass 的检查脚本等于没有。（tween-args.js 就有过这种事故：
 * 脚本报 0 处，真值 85 处，而「报 0」被当成了「真没有」。）
 * 所以每次改 ship-check.js 都要先跑这个：它在**仓库外**（默认 /tmp/ship-selftest）
 * 复制一个真实章节当样本，先确认干净副本 9/9，再注入 7 类故意缺陷，
 * 断言对应的门禁确实报 fail，并且失败信息里带得出关键证据。
 *
 * 用法：
 *   node algorithms/scripts/ship-check-selftest.js              # 默认用 ch44 当样本
 *   node algorithms/scripts/ship-check-selftest.js ch41         # 换个样本章
 *   node algorithms/scripts/ship-check-selftest.js ch44 --keep  # 保留 /tmp 样本，人工翻看
 *
 * 退出码：0 = ship-check 在干净/污染样本上都表现正确；1 = 检查项失灵。
 *
 * 注入的缺陷与应报的门禁：
 *   [6] 删掉一个 mp3（个数 14→13）            → 音频真实性
 *   [6] 把某个 mp3 换成另一段（时长差 6.4s）   → 音频真实性
 *   [5] 把一个 tw 的 t0/dur 写反                → tw 参数
 *   [9] 删掉目录页的登记条目                    → 目录登记
 *   [3] 塞一个 o:0 且没有 tw 的元素             → 死元素
 *   [4] 塞一行与底色同色的文字                  → 对比度
 *   [2] 塞两个同坐标的文字                      → 视觉体检（OVERLAP）
 *   [7] 把 window.TIMINGS 改成 const TIMINGS    → timings 格式
 *   [8] 删掉末尾 `BEATS = BEATS.map(`           → 章节结构
 */
'use strict';
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const REPO = process.env.SHIP_REPO || '/Users/ivywu/course';
const ALGO = path.join(REPO, 'algorithms');
const argv = process.argv.slice(2);
const SRC = argv.find(a => /^ch\d+$/.test(a)) || 'ch44';
const KEEP = argv.includes('--keep');
const TMP = process.env.SELFTEST_TMP || '/tmp/ship-selftest';
const ROOT = path.join(TMP, 'root');
const CH = 'ch98';                       // 样本章号，不会和真章节撞车
const DIR = path.join(ROOT, CH);

const log = (...a) => console.log(...a);
const fail = [];
function assert(cond, msg) { if (!cond) fail.push(msg); return cond; }

function rmrf(p) { if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true }); }
function cp(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.cpSync(src, dst, { recursive: true });
}
function edit(file, fn) { fs.writeFileSync(file, fn(fs.readFileSync(file, 'utf8'))); }

function runShip() {
  const r = spawnSync('perl', ['-e', 'alarm 900; exec @ARGV', 'node', path.join(HERE, 'ship-check.js'), CH, '--json', '--root', ROOT],
    { cwd: REPO, encoding: 'utf8', maxBuffer: 64 << 20, timeout: 960000 });
  const out = (r.stdout || '').trim();
  if (!out) throw new Error('ship-check --json 没有输出：' + (r.stderr || '').slice(-800));
  return JSON.parse(out)[0];
}
const byNo = (rep, no) => rep.all.find(x => x.no === no) || { ok: false, why: ['(缺这一项)'] };

// ── 1. 造样本：仓库外一个干净副本 ─────────────────────────────────────
log(`样本源：${ALGO}/${SRC}  →  ${ROOT}/${CH}（仓库外）`);
rmrf(TMP);
cp(path.join(ALGO, SRC), DIR);
for (const f of ['index.html', 'unit-art.js', 'ads.js', 'ads-config.js', 'analytics.js', 'analytics-config.js']) {
  const p = path.join(ALGO, f);
  if (fs.existsSync(p)) cp(p, path.join(ROOT, f));
}
cp(path.join(ALGO, 'lib'), path.join(ROOT, 'lib'));
for (const d of ['font', 'fonts', 'img']) {
  const p = path.join(ALGO, d);
  if (fs.existsSync(p)) cp(p, path.join(ROOT, d));
}
// 章号改造成 ch98，并登记到样本目录页
edit(path.join(DIR, 'index.html'), s => s
  .replace(/window\.BEATS\s*=\s*\[/, 'window.BEATS = [')   // 保持原样，仅确保存在
  .replace(/audio\/zh/g, 'audio/zh'));
edit(path.join(ROOT, 'index.html'), s => s.replace(
  /(\n(\s*)\[[^\n]*href: 'ch\d+\/index\.html' \}\],)/,
  `$1\n$2['自测样本章', 14, { chapter: 98, href: '${CH}/index.html' }],`));

// ── 2. 干净副本必须 9/9 ──────────────────────────────────────────────
log('\n[基线] 干净副本');
const clean = runShip();
log('  ' + clean.verdict);
if (!assert(clean.ok && clean.passed === clean.total, `干净副本都没过 9/9：${clean.verdict}\n` + clean.all.filter(a => !a.ok).map(a => `  [${a.no}] ${a.name}: ${a.why.join(' / ')}`).join('\n'))) {
  if (!KEEP) rmrf(TMP);
  log('\n✗ 基线不干净，后面的负样本断言没有意义。');
  process.exit(1);
}

// ── 3. 注入 9 类缺陷 ─────────────────────────────────────────────────
const mp3 = name => path.join(DIR, 'audio/zh', name + '.mp3');
const beat = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8').match(/window\.BEATS\s*=\s*\[([\s\S]*?)\n\];/);
const firstId = (beat ? beat[1] : '').match(/^\s*\[['"]([^'"]+)/m);
const victimMp3 = firstId ? firstId[1] : 'intro';

log('\n[注入] 7 类故意缺陷');
// a) 少一个 mp3（挑最后一个，别和下面的时长效验用同一个）
const mp3s = fs.readdirSync(path.join(DIR, 'audio/zh')).filter(f => f.endsWith('.mp3')).sort();
const victim = mp3s.find(f => f !== victimMp3 + '.mp3') || mp3s[0];
fs.unlinkSync(path.join(DIR, 'audio/zh', victim));
log(`  · 删掉 audio/zh/${victim}`);

// b) 时长对不上：拿另一段更长的音频盖上去
const other = mp3s.find(f => f !== victim && f !== victimMp3 + '.mp3');
if (other) {
  fs.copyFileSync(path.join(DIR, 'audio/zh', other), mp3(victimMp3));
  log(`  · ${victimMp3}.mp3 换成 ${other}（时长不同）`);
}

// c) tw 的 t0/dur 写反
let swapped = false;
edit(path.join(DIR, 'index.html'), s => s.replace(
  /tw\(([\w$.]+), (\{[^}]*\}), m\('([\w]+)'\)(\s*\+\s*[\d.]+)?, (\.\d+)\);/,
  (m0, el, to, mark, _plus, dur) => { swapped = true; return `tw(${el}, ${to}, ${dur}, m('${mark}'));`; }));
log(`  · tw t0/dur 写反：${swapped ? '已注入' : '⚠ 样本里没找到可换的 tw 调用（该项断言会跳过）'}`);

// d) 目录页删掉登记
edit(path.join(ROOT, 'index.html'), s => s.replace(new RegExp(`\\n[^\\n]*'${CH}/index\\.html' }\\],`), ''));
log('  · 目录页删掉 ch98 登记');

// e/f/g) 死元素 + 低对比度 + 同坐标重叠：塞在第一个 beat 的 panel(0) 之后（p 已存在）
edit(path.join(DIR, 'index.html'), s => s.replace(
  /(window\.BEATS = \[[\s\S]{0,600}?\n(\s*)const p = panel\(0\);)/,
  `$1

  // —— selftest 注入：死元素 / 低对比度 / 重叠（坐标选在孤独的右侧空白区）——
  T(p, '从未显示的测试元素', { x: 1480, y: 640, size: 20, fill: INK, o: 0 });
  T(p, '深底深字对比度测试', { x: 1480, y: 710, size: 22, fill: '#1d2b27' });
  T(p, '重叠甲', { x: 1480, y: 780, size: 22, fill: INK });
  T(p, '重叠乙', { x: 1480, y: 780, size: 22, fill: INK });`));
log('  · 注入 o:0 死元素 / 同底色文字 / 同坐标两行字');

log('\n[跑] 污染样本');
const dirty = runShip();
log('  ' + dirty.verdict);
log('  失败项：' + dirty.failed.map(f => `[${f.no}]${f.name}`).join(' '));

// ── 4. 断言每个注入的缺陷都被对应的门禁抓到 ──────────────────────────
const EXP = [
  [6, /个数不一致|没有对应 ?mp3|多余的 mp3/, '音频个数/命名'],
  [2, /OVERLAP/, '视觉体检 OVERLAP'],
  [3, /从未显示的元素 [1-9]/, '死元素'],
  [4, /对比度/, '对比度'],
  [9, /没有指向/, '目录登记'],
];
if (swapped) EXP.push([5, /t0\/dur 写反 [1-9]/, 'tw 参数写反']);

log('\n[断言]');
for (const [no, re, label] of EXP) {
  const r = byNo(dirty, no);
  const txt = [r.info, ...(r.why || [])].join('\n');
  const ok = !r.ok && re.test(txt);
  log(`  ${ok ? '✓' : '✗'} [${no}] ${label}：${ok ? '已报 fail 且有证据' : (r.ok ? '居然通过了（该报没报）' : '报了但信息不可用：' + txt.slice(0, 200))}`);
  assert(ok, `[${no}] ${label} 断言失败`);
}

// 时长对不上的那个 beat 必须被点名；这里单独看 [6] 的失败信息里是否有时长对比数字
{
  const r = byNo(dirty, 6);
  const txt = (r.why || []).join('\n');
  const ok = !r.ok && /vs timings\.dur/.test(txt);
  log(`  ${ok ? '✓' : '✗'} [6] 时长错位：${ok ? '已点名具体 beat 与差值' : '没给出时长对比：' + txt.slice(0, 240)}`);
  assert(ok, '[6] 时长错位断言失败（应点名 beat 并给出 mp3/timings 数值对比）');
}

// ── 5. 格式与结构缺陷：另造一份（timings 改 const 会让页面自己挂，混在一起看不清归因）──
log('\n[注入] timings 格式 + 末尾结构');
const DIR2 = path.join(ROOT, 'ch97');
cp(DIR, DIR2);
edit(path.join(ROOT, 'index.html'), s => s.replace(
  /(\n(\s*)\[['"][^'"]*['"], \d+, \{ chapter: 98, href: 'ch98\/index\.html' \}\],)/,
  `$1\n$2['自测样本章2', 14, { chapter: 97, href: 'ch97/index.html' }],`));
edit(path.join(DIR2, 'audio/zh/timings.js'), s => s.replace(/window\.TIMINGS\s*=/, 'const TIMINGS ='));
edit(path.join(DIR2, 'index.html'), s => s.replace(/^BEATS = BEATS\.map\([^\n]*\n/m, ''));
const r2 = spawnSync('perl', ['-e', 'alarm 900; exec @ARGV', 'node', path.join(HERE, 'ship-check.js'), 'ch97', '--json', '--root', ROOT, '--fast'],
  { cwd: REPO, encoding: 'utf8', maxBuffer: 64 << 20, timeout: 960000 });
const rep2 = JSON.parse((r2.stdout || '[]').trim() || '[]')[0];
if (rep2) {
  log('  ' + rep2.verdict);
  for (const [no, re, label] of [
    [7, /const|window\.TIMINGS/, 'timings 格式'],
    [8, /BEATS = BEATS\.map|缺/, '章节结构'],
  ]) {
    const r = byNo(rep2, no);
    const txt = [r.info, ...(r.why || [])].join('\n');
    const ok = !r.ok && re.test(txt);
    log(`  ${ok ? '✓' : '✗'} [${no}] ${label}：${ok ? '已报 fail 且有证据' : '信息不可用：' + txt.slice(0, 200)}`);
    assert(ok, `[${no}] ${label} 断言失败`);
  }
  const t7 = (byNo(rep2, 7).why || []).join('\n');
  const ok7 = /行用了? ?`?const/.test(t7) || /第 \d+ 行/.test(t7);
  log(`  ${ok7 ? '✓' : '✗'} [7] 报错带行号：${ok7 ? t7.split('\n')[0].slice(0, 120) : '没给出行号：' + t7.slice(0, 160)}`);
  assert(ok7, '[7] 应在失败信息里指出 timings.js 的行号');
} else {
  assert(false, 'ch97 的 ship-check --json 没有输出');
}

if (!KEEP) rmrf(TMP);
log('');
if (fail.length) {
  log(`✗ 自测失败 ${fail.length} 项：`);
  fail.forEach(f => log('  · ' + f));
  process.exit(1);
}
log('✓ 自测通过：干净副本 9/9；注入的缺陷全都被对应门禁点名，且失败信息带数值/行号。');
