/**
 * ads.js —— Google AdSense 接入加载器
 *
 * 设计原则：**没配置就等于不存在**。
 *   · client 不是合法 ca-pub ID → 直接 return，不加载 AdSense 脚本、不发请求
 *   · 某个广告位没配单元 ID → 该容器保持 hidden，不占任何高度
 * 这样仓库里始终有一份「可上线但默认关掉」的接入，不会因为忘记配置而在页面上
 * 留下一个空白缺口，也不会让未审核期间的访客看到「广告位占位框」。
 *
 * 用法（页面里）：
 *   <script src="lib/ads-config.js"></script>
 *   <script src="lib/ads.js"></script>
 *   ...
 *   <div class="ad-slot" data-ad="catalog-top"></div>
 */
(function () {
  var CFG = window.ADSENSE_CONFIG || {};
  var client = String(CFG.client || '').trim();
  var debug = !!CFG.debug;

  // 只认 AdSense 发布商 ID 的标准形态；写错一个字符就不加载，避免把坏 ID 发给 Google
  if (!/^ca-pub-\d{16}$/.test(client)) {
    if (debug) console.info('[ads] 未配置有效 ca-pub ID，广告关闭');
    return;
  }

  // 1) 注入官方 loader（全页只注入一次）
  //    页面 <head> 里通常已经有一段静态的 AdSense 代码片段（审核要求它出现在源码里），
  //    那种情况下不要再注入一份，否则同一个 client 会被加载两次。
  var alreadyLoaded = document.querySelector('script[data-adsense-loader]')
    || Array.prototype.some.call(document.querySelectorAll('script[src]'),
         function (el) { return el.src.indexOf('adsbygoogle.js') >= 0; });
  if (!alreadyLoaded) {
    var s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.setAttribute('data-adsense-loader', '');
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(client);
    document.head.appendChild(s);
    if (debug) console.info('[ads] 已注入 AdSense loader', client);
  }

  // 2) 渲染每个已配置的广告位
  var hosts = document.querySelectorAll('.ad-slot');
  Array.prototype.forEach.call(hosts, function (host) {
    var key = host.getAttribute('data-ad');
    var slot = CFG.slots && CFG.slots[key];
    if (!slot) return;                       // 没配 → 保持 hidden，不占位

    host.hidden = false;
    host.setAttribute('data-ad-status', 'filled');

    var ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.style.display = 'block';
    ins.setAttribute('data-ad-client', client);
    ins.setAttribute('data-ad-slot', String(slot));
    ins.setAttribute('data-ad-format', host.getAttribute('data-format') || 'auto');
    ins.setAttribute('data-full-width-responsive', 'true');
    host.appendChild(ins);

    (window.adsbygoogle = window.adsbygoogle || []).push({});
    if (debug) console.info('[ads] 渲染广告位', key, slot);
  });
})();
