# Google AdSense 接入说明

站点：<https://course.goodfun.studio/>　仓库：`Goodfun-Studio/course`

## 现在的状态

已经接好骨架，**默认是关闭的**——没填 `ca-pub` ID 时：

- 不加载 AdSense 脚本
- 不发任何第三方请求
- 广告位容器保持 `hidden`，占位高度 **0**，页面与你没加广告时逐像素一致

所以这份代码可以直接上线，不会在审核通过前给访客留下空白缺口或占位框。

## 当前只有「目录页」有广告位

| 文件 | 广告位 | `data-ad` |
|---|---|---|
| `algorithms/index.html` | 标题下方（横向）| `catalog-top` |
| `algorithms/index.html` | 目录列表之后（自适应）| `catalog-bottom` |

**44 个章节页没有广告位**，且不建议直接加：章节页是「1600×960 定尺画框 + 自动等比缩放」的密封布局
（`lib/engine.css` 的 `#frame`，`--k = min(innerWidth/1640, innerHeight/1000)`），
没有可插入广告的空余空间。要加必须改缩放模型去腾位置，属于版式改动——见文末「章节页要加怎么办」。

## 三步上线

### 1. 填发布商 ID

编辑 `algorithms/ads-config.js`：

```js
window.ADSENSE_CONFIG = Object.assign({
  client: 'ca-pub-1234567890123456',   // ← 换成你的
  slots: {
    'catalog-top': '1234567890',       // ← AdSense 后台创建广告单元后得到的纯数字 ID
    'catalog-bottom': '0987654321',
  },
  debug: false,
}, window.ADSENSE_CONFIG || {});
```

- `client` 必须是 `ca-pub-` + **16 位数字**；格式不对时代码会直接不动作（避免把坏 ID 发给 Google）
- 某个位不想用就把它的单元 ID 留空，那个位会自动隐藏、不占高度

### 2. 建 `ads.txt`

在**仓库根目录**建 `ads.txt`（站点根就是它）：

```
google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0
```

把 `pub-` 后面换成你的 16 位数字（**不带** `ca-` 前缀）。文件名必须是 `ads.txt`，
且能被 `https://course.goodfun.studio/ads.txt` 直接访问。

### 3. 提交并等审核

推上去后站点会自动更新，然后在 AdSense 后台提交 `course.goodfun.studio` 审核。
审核期间广告不会显示（`<ins>` 高度为 0），这是正常的。

## 常用检查

```bash
# 确认配置生效（浏览器控制台）
window.ADSENSE_CONFIG

# 本地看是否会注入（不会真的显示广告，file:// 下 Google 也不投放）
# 打开控制台看有没有 [ads] 日志，或设 debug: true
```

## 注意事项

1. **`file://` 预览永远不出广告**——AdSense 要求 https + 已审核域名。
2. **本地预览会因为 `ads.txt` / 域名不符被拒**，属正常现象，不等于接错。
3. 广告位**不要放进播放器 frame 内**：章节页有空格/方向键快捷键，iframe 会抢焦点，
   把播放控制搞坏。
4. 政策底线（会被封号的那几条）：不要自己点、不要让同事点、不要用诱导性文案包着广告、
   不要把广告伪装成课程内容。
5. 目录页正文是课程索引，属于「有实质内容」的页面，符合 AdSense 对内容页的要求；
   不要把广告加到纯跳转页或错误页上。

## 章节页要加怎么办

必须改布局模型，三选一（都会影响板书尺寸，需要拍板）：

| 方案 | 改动 | 代价 |
|---|---|---|
| 播放条下方 728×90 | `fit()` 改为 `min(innerWidth/1640, (innerHeight-90)/1000)` | 内侧留白变多；1366×768 笔记本上板书约缩到 0.68 |
| 右侧 160×600 | `--k` 改为 `min((innerWidth-160)/1640, innerHeight/1000)` | 16:9 屏几乎无影响；竖屏/窄屏压缩明显 |
| 章节结束页插槽 | 只在最后一个 beat 播完后显示 | 不压缩板书，曝光少 |

任选其一，把 `algorithms/index.html` 里那两个 `div.ad-slot` 的写法照搬过去即可，
`ads.js` 不需要改（它按 `.ad-slot` 通用处理）。
