/**
 * ads-config.js —— Google AdSense 配置（唯一需要你改的地方）
 *
 * 怎么用：
 *   1. client 填你在 AdSense 后台拿到的发布商 ID，形如 ca-pub-1234567890123456
 *   2. slots 填每个广告位的「广告单元 ID」（纯数字，AdSense 后台创建广告单元后得到）
 *   3. 保存即可，不需要改任何其它文件
 *
 * 留空会怎样：什么都不发生——不加载 AdSense 脚本、不发任何第三方请求、
 * 广告位容器保持 hidden，页面布局与你没加广告时逐像素一致。
 *
 * ⚠ 硬前提（不是这段代码能解决的）：
 *   · AdSense 只在 https + 已通过审核的域名下投放；file:// 本地预览永远不会出广告
 *   · 站点必须先部署上线，并在 AdSense 后台通过「网站审核」，否则 ins 元素是空的
 *   · 一个 HTML 里只能有一个 <ins class="adsbygoogle"> 与它自己的 push({})，
 *     多广告位靠多个 ins，本加载器已按位处理
 */
// 与已有配置合并而不是覆盖：页面可以在本文件之前先设 window.ADSENSE_CONFIG
// （调试、单页覆盖、或 A/B 测试用），本文件里填了值则仍以本文件为准。
window.ADSENSE_CONFIG = Object.assign({
  // 形如 'ca-pub-1234567890123456'；留空 = 关闭广告
  client: 'ca-pub-5920484041747601',

  // 每个广告位对应的「广告单元 ID」（纯数字字符串）；没填的位置不渲染
  slots: {
    'catalog-top': '',      // 目录页 · 标题下方
    'catalog-bottom': '',   // 目录页 · 目录列表之后
  },

  // 是否在控制台打印调试信息
  debug: false,
}, window.ADSENSE_CONFIG || {});
