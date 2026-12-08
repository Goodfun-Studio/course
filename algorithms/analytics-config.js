/**
 * analytics-config.js —— 访问统计配置（Google Tag Manager / GA4）
 *
 * 两种接法，二选一即可；同时配了以 GTM 优先。
 *
 *  A. Google Tag Manager（容器 ID，GTM-XXXXXXX）
 *     填 GTM_CONTAINER_ID。GTM 本身只是个容器，**里面必须有一个 GA4 配置标签**
 *     才会真正把数据发给 Google Analytics；否则只会加载一个空壳脚本。
 *
 *  B. GA4 直连（测量 ID，G-XXXXXXXXXX）
 *     填 GA_MEASUREMENT_ID。不经过 GTM，直接上报。
 *
 * 两个都留空 = 完全关闭：不加载任何 Google 脚本、不发请求、不写 cookie。
 */
window.GTM_CONTAINER_ID = '';               // 已停用：与下面的 GA4 直连同时开会重复计数
window.GA_MEASUREMENT_ID = 'G-G4NJJMM5V8';  // GA4 直连（当前生效）

// 调试：true 时在控制台打印加载状态
window.GA_DEBUG = false;
