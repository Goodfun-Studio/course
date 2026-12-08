/**
 * analytics.js —— Google Analytics 4 加载器
 *
 * 设计原则和 ads.js 一致：**没配置就等于不存在**。
 * 测量 ID 不是合法形态（G- 开头 + 至少 6 位大写字母数字）时直接 return，
 * 不加载 gtag.js、不发请求、不写 cookie。
 *
 * 页面用法：
 *   <script src="analytics-config.js"></script>   （章节页用 ../analytics-config.js）
 *   <script src="analytics.js"></script>
 */
(function () {
  var id = String(window.GA_MEASUREMENT_ID || '').trim();
  var debug = !!window.GA_DEBUG;

  // GA4 测量 ID 的形态：G- 开头，后面至少 6 位大写字母/数字
  if (!/^G-[A-Z0-9]{6,}$/.test(id)) {
    if (debug) console.info('[analytics] 未配置有效 GA4 测量 ID，统计关闭');
    return;
  }

  if (document.querySelector('script[data-ga-loader]')) return;   // 只注入一次

  var s = document.createElement('script');
  s.async = true;
  s.setAttribute('data-ga-loader', '');
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
  document.head.appendChild(s);

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  // 单页站点，禁掉自动的 page_view 再手动发一次，避免改了路由逻辑后重复计数
  window.gtag('config', id, { send_page_view: true });

  if (debug) console.info('[analytics] 已启用 GA4', id);
})();
