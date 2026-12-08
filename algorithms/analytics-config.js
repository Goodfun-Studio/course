/**
 * analytics-config.js —— Google Analytics（GA4）配置
 *
 * 怎么用：把 GA4 的「测量 ID」填进下面（形如 G-XXXXXXXXXX，在 GA 后台
 * 管理 → 数据流 → 网站 里能看到）。填好保存即可，不需要改其它文件。
 *
 * 留空会怎样：什么都不发生——不加载 gtag.js、不发任何请求、不种任何 cookie。
 * 所以这份代码可以随时上线，不会在你决定之前改变访客的隐私状态。
 *
 * ⚠ 两个前提，代码解决不了：
 *  1. 中国大陆访问不到 googletagmanager.com，GA 只能统计到能访问 Google 的访客；
 *     想看国内流量需要另一套方案（自建统计 / 接入国内统计服务）。
 *  2. GA4 会写入 _ga 与 _ga_<id> cookie。欧盟/英国访客按 GDPR/ePrivacy 要求
 *     在写入前取得同意；若面向这些地区，需要配同意横幅或把 consent 默认设为 denied。
 */
window.GA_MEASUREMENT_ID = 'G-RB3D4NTEED';

// 调试：设 true 时在控制台打印加载状态
window.GA_DEBUG = false;
