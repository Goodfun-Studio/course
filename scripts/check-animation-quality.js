#!/usr/bin/env node
/**
 * 兼容入口：真正的实现在 algorithms/scripts/check-animation-quality.js
 *
 * 根目录这份历史上是"整文件级"检查（统计全文 tw 数量），语义与 per-beat 版不同，
 * 曾对纯 m('mark') 驱动的章节误报 "未检测到时间参数"。现统一转调 per-beat 版。
 */
const path = require('path');
const { checkAnimationQuality } = require(
  path.join(__dirname, '..', 'algorithms', 'scripts', 'check-animation-quality.js')
);

const file = process.argv[2];
if (!file) {
  console.error('用法: node check-animation-quality.js <html文件路径>');
  process.exit(1);
}
checkAnimationQuality(file);
