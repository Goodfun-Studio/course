/**
 * analytics.js —— 访问统计加载器（Google Tag Manager 优先，GA4 直连兜底）
 *
 * 设计原则和 ads.js 一致：**没配置就等于不存在**。
 * 两个 ID 都不是合法形态时直接 return —— 不加载脚本、不发请求、不写 cookie。
 *
 * 页面用法：
 *   <script src="analytics-config.js"></script>   （章节页用 ../analytics-config.js）
 *   <script src="analytics.js"></script>
 */
(function () {
  var gtm = String(window.GTM_CONTAINER_ID || '').trim();
  var ga = String(window.GA_MEASUREMENT_ID || '').trim();
  var debug = !!window.GA_DEBUG;

  if (document.querySelector('script[data-tag-loader]')) return;   // 只注入一次

  // ── A. Google Tag Manager ────────────────────────────────────────────────
  // 官方片段必须先建好 dataLayer 再异步取 gtm.js，否则容器里的标签会丢掉
  // 首批事件（页面进来那一下的 page_view 就在这批里）。
  if (/^GTM-[A-Z0-9]{4,}$/.test(gtm)) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });

    var s = document.createElement('script');
    s.async = true;
    s.setAttribute('data-tag-loader', 'gtm');
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(gtm);
    document.head.appendChild(s);

    if (debug) console.info('[analytics] 已启用 Google Tag Manager', gtm);
    return;
  }

  // ── B. GA4 直连 ──────────────────────────────────────────────────────────
  if (/^G-[A-Z0-9]{6,}$/.test(ga)) {
    var g = document.createElement('script');
    g.async = true;
    g.setAttribute('data-tag-loader', 'ga4');
    g.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ga);
    document.head.appendChild(g);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', ga, { send_page_view: true });

    if (debug) console.info('[analytics] 已启用 GA4 直连', ga);
    return;
  }

  if (debug) console.info('[analytics] 未配置 GTM / GA4 ID，统计关闭');
})();
