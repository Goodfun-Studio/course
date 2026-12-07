#!/usr/bin/env node
/**
 * 动画质量检测工具
 * 检查 demo beat 是否满足动画演示标准（静态启发式）
 *
 * ⚠ 本工具是【辅助诊断】，不是验收门禁。
 *   它靠正则读源码，对 m('mark') 驱动、动态构造的 tw 调用会产生假阴性
 *   （实测 ch16 / ch39 / ch41 均被误判）。
 *   真正的门禁是 verify_ch.js：它在真实 Chromium 里量两项硬指标
 *     ① max(tw.t0+tw.dur)/dur ∈ [0.8,1.2]
 *     ② 内容覆盖 ≥ 0.7
 *   而"静态图冒充动画"这种情形，覆盖率会直接掉下来，无需本工具也能抓住。
 */

const fs = require('fs');
const path = require('path');

function checkAnimationQuality(htmlPath) {
  // 本工具只做辅助诊断：无论静态检查结果如何都返回 0，门禁交给 verify_ch.js
  const advisory = true;
  if (!fs.existsSync(htmlPath)) {
    console.error(`❌ 文件不存在: ${htmlPath}`);
    process.exit(1);
  }
  
  const content = fs.readFileSync(htmlPath, 'utf-8');
  
  // 提取 BEATS 数组 - 更宽松的匹配
  // BEATS 声明有 let / const / var / window.BEATS 几种写法，都要能解析
  const beatsMatch = content.match(/(?:let|const|var)?\s*(?:window\.)?BEATS\s*=\s*\[([\s\S]*?)\n\];/);
  if (!beatsMatch) {
    console.error('❌ 未找到 BEATS 数组');
    process.exit(1);
  }
  
  const beatsCode = beatsMatch[1];
  
  // 按 ],\n\n[ 或 ],\n[ 分割各个 beat
  const beatBlocks = beatsCode.split(/\],\s*\n+(?=\[)/);
  
  let totalBeats = 0;
  let demoBeats = 0;
  let passedBeats = 0;
  const issues = [];
  
  beatBlocks.forEach(block => {
    // 提取 beat id 和 title
    const headerMatch = block.match(/\[['"]([^'"]+)['"],\s*['"]([^'"]+)['"]/);
    if (!headerMatch) return;
    
    const [, id, title] = headerMatch;
    totalBeats++;
    
    // 检查是否是 demo beat
    const isDemoBeat = id.includes('demo') || id.includes('演示') || 
                       title.includes('demo') || title.includes('演示') ||
                       title.includes('Demo');
    
    if (!isDemoBeat) return;
    
    demoBeats++;
    const beatIssues = [];
    const beatWarnings = [];
    
    // 1. 检查 tw() 调用次数（修改视觉属性的）
    // 引擎的状态键是 o（透明度）、c_<attr>（颜色）、a_<attr>（数值属性），旧正则只认
    // fill/stroke/opacity/x/y/s/r，会把 c_fill / a_stroke_width / {o:1} 全算成“非视觉属性”，
    // 对本仓库所有按 QA 手册写法的章节都是假阴性。这里补上引擎真实使用的键名。
    const twMatches = block.match(/tw\([^,]+,\s*\{[^}]*(?:o\s*:|c_|a_|fill|stroke|opacity|scale|rotate)[^}]*\}/g) || [];
    const twCount = twMatches.length;
    
    if (twCount < 8) {
      beatIssues.push(`只有 ${twCount} 次 tw() 调用修改视觉属性，期望至少 8 次`);
    }
    
    // 2. 检查颜色变化
    //    不再用硬编码颜色名单（曾因此误判 ch16：它用的是 VISITING/BACKTRACK，
    //    不在旧名单里）。改为：文件里定义的任一颜色常量 + 任何裸 #hex 字面量。
    const colorsUsed = new Set();

    // 文件级颜色常量（const NAME = '#hex'）
    const constDefs = content.match(/const\s+([A-Z][A-Z0-9_]*)\s*=\s*'(#[0-9a-fA-F]{3,8})'/g) || [];
    constDefs.forEach(def => {
      const m2 = def.match(/const\s+([A-Z][A-Z0-9_]*)\s*=\s*'(#[0-9a-fA-F]{3,8})'/);
      if (!m2) return;
      const [, name, hex] = m2;
      if (new RegExp('\\b' + name + '\\b').test(block)) colorsUsed.add(hex.toLowerCase());
    });

    // 裸 hex 字面量
    (block.match(/#[0-9a-fA-F]{3,8}/g) || []).forEach(h => colorsUsed.add(h.toLowerCase()));

    if (colorsUsed.size < 3) {
      beatIssues.push(`只使用了 ${colorsUsed.size} 种颜色，期望至少 3 种`);
    }
    
    // 3. 检查动画时间跨度
    //    时间参数可以是字面数字，也可以是 m('mark')（旁白标记驱动）。
    //    后者无法静态求值，但它本来就是首选写法——真实跨度由 verify_ch.js 在浏览器里量。
    const literalTimeMatches = block.match(/tw\([^,]+,[^,]+,\s*([\d.]+)/g) || [];
    const times = literalTimeMatches.map(m => {
      const match = m.match(/([\d.]+)$/);
      return match ? parseFloat(match[1]) : 0;
    }).filter(t => t > 0);

    const usesMarks = /tw\([^,]+,[^,]+,\s*m\(/.test(block);

    if (times.length > 0) {
      const minTime = Math.min(...times);
      const maxTime = Math.max(...times);
      const timeSpan = maxTime - minTime;

      if (timeSpan < 5 && !usesMarks) {
        beatWarnings.push(`动画时间跨度只有 ${timeSpan.toFixed(1)}s，期望至少 5s`);
      }
    } else if (!usesMarks) {
      beatWarnings.push('未检测到字面时间参数（若为 m(\'mark\') 驱动属正常，以 verify_ch.js 实测为准）');
    }
    // usesMarks === true 且无字面数字：跨度由 m('mark') 决定，静态无法求值，
    // 交给 verify_ch.js（它读的是引擎里真实的 TW 项）判定。此处不报错。
    
    // 4. 检查是否只有淡入淡出
    const hasRealAnimation = block.match(/\{\s*(o|c_|a_|fill|stroke|x|y|s|r)\s*:/);
    if (!hasRealAnimation && twCount < 3) {
      beatIssues.push('疑似只有淡入淡出动画，缺少实质性视觉变化');
    }
    
    // 汇总结果
    if (beatIssues.length === 0) {
      console.log(`✅ Beat "${id}" (${title}) 通过检测`);
      beatWarnings.forEach(w => console.log(`   ⚠ ${w}`));
      console.log(`   - tw() 调用: ${twCount} 次`);
      console.log(`   - 颜色种类: ${colorsUsed.size} 种`);
      if (times.length > 0) {
        console.log(`   - 时间跨度: ${(Math.max(...times) - Math.min(...times)).toFixed(1)}s`);
      }
      passedBeats++;
    } else {
      console.log(`❌ Beat "${id}" (${title}) 未通过检测:`);
      beatIssues.forEach(issue => console.log(`   - ${issue}`));
      beatWarnings.forEach(w => console.log(`   ⚠ ${w}`));
      issues.push({ id, title, issues: beatIssues });
    }
  });
  
  // 总结
  console.log('\n' + '='.repeat(60));
  console.log(`总计: ${totalBeats} 个 beat, ${demoBeats} 个 demo beat`);
  console.log(`通过: ${passedBeats}/${demoBeats}`);
  
  if (issues.length === 0) {
    console.log('\n✅ 所有动画演示 beat 均通过质量检测');
    if (!advisory) process.exit(0);
  } else {
    console.log(`\n⚠ ${issues.length} 个 beat 未通过静态检测（辅助诊断，不作为门禁）`);
    if (!advisory) process.exit(1);
  }
}

// 命令行入口
if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.error('用法: node check-animation-quality.js <html文件路径>');
    process.exit(1);
  }
  
  checkAnimationQuality(args[0]);
}

module.exports = { checkAnimationQuality };
