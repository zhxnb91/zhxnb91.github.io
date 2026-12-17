# 电波长城 · The Signal Wall

> 在线地址：<https://zhxnb91.github.io/> （GitHub Pages，源码仓库 <https://github.com/zhxnb91/zhxnb91.github.io>；`main` 是源码，`gh-pages` 分支是构建出来的 `out/`）

一个往下滚的红色通信史诗：一条电波从 1930 年龙冈的寒夜出发，穿过瑞金、雪山、延安、上海、开国大典、1987 年的“大哥大”，一直连到今天的 5G 与北斗——最后连成一道「光的长城」。

## 体验方式

- 一屏一个画面：滚轮（或方向键 / PageUp·PageDown / 空格 / 触摸滑动）滚一下，页面就带缓动地切到下一屏；动画中忽略后续滚动，防止一下跳好几屏。
- 序章：长城剪影、烽火与信号波纹。
- 往下滚，10 个全屏 Canvas 场景依次出现（交叉淡入淡出）：
  1. 1930 龙冈 · 半部电台（寒夜、电台、火盆、雪）
  2. 1931 瑞金 · 红中社（祠堂灯火、天线与电波）
  3. 1934 长征 · 跟着走，别掉队（雪山、风雪、行军的灯火）
  4. 1940 延安 · 第一声广播（宝塔、窑洞、广播波纹）
  5. 1948 上海 · 永不消逝的电波（弄堂、雨、亮着的窗）
  6. 1949 北平 · 开国大典的实况（城楼、灯笼、礼花、广场灯火）
  7. 1987 广州 · 大哥大（霓虹、蜂窝网格、手持电话）
  8. 1994 北京 · 64K 的握手（透视网格、数据包、CRT 屏幕）
  9. 2020 太空 · 天上的北斗（地球弧线、三条轨道、卫星星座）
  10. 2026 此刻 · 光的长城（长城渐次亮起、5G 基站、卫星、多股电波）
- 每章的档案卡里有正文、一句「电文」引语、三枚档案标签，和「接通这段电波」按钮。
- 点击接通：画布爆开一圈信号波纹、按钮变「✓ 已接通」，并向服务器记一次。
- 右侧竖排导航（序 / 1930 … 2026 / 终）：显示当前章节、已接通（绿点），点击可平滑跳到对应章节。
- 右上角「声音」开关：WebAudio 现场合成的环境声（风声、雨声、底噪、滴答电码），随章节切换。
- **史料室 · 红色通信档案**（正片之后的独立一屏，三个标签可切）：
  - **大事记**：1930 龙冈战斗 → 2020 北斗三号，12 条时间轴条目；
  - **人物志**：王诤、李白、赵博生、董振堂四张人物卡（生卒年、身份、简介）；
  - **馆藏**：半部电台、摩尔斯电键、手摇发电机、红中社电讯、延安新华广播电台、大哥大、调制解调器（“猫”）、长征三号乙（北斗三号的运载火箭）——8 张卡，四列排；
  - 人物志和馆藏里的图片可点击放大（灯箱：← → 切换，Esc / 点空白 / × 关闭；打开时滚轮和方向键不会翻屏）。
  - 数据都在 `lib/archive.ts`，想加条目直接往里塞。
- **验电室 · 红色通信小考**（正片之后的独立一屏）：题库 24 题，两种玩法——
  - **普通场**：随机抽 10 题、打乱选项，每题 10 分，满分 100，选完判对错并给讲解，最好成绩存本机；
  - **60 秒挑战**：60 秒内抢答（最多 24 题），答对 10 分、连击第 2 题起每题多 2 分（封顶 20），最好成绩存本机；
  - 计分/计时全在浏览器里算（纯静态版没有服务器）；成绩页可填一个呼号印在「成绩图 PNG」上，也可分享成绩；
  - **每日一题**：按北京时间日期在本地算出当天的题（同一天谁打开都是同一道），答对计入连续天数（localStorage），断一天就从 1 重来。
  - 右侧是「我的纪录」：普通场/挑战最好成绩、连对天数、题库数（全部存在本机）。
- 尾声：你接通了几段、「回到开头」；全部 10 段接通时出现**通信兵徽章**（编号存在 localStorage，可导出徽章图 PNG / 分享；弹层有授勋动画）和**成就墙**（7 枚成就，存 `dbc:ach`：通信兵、满分王、快电键、史料通、守听者、发报员、打卡人）。
- 右侧导航多了「答」和「终」两个入口。

## 技术

- Next.js 16（App Router）+ React 19 + TypeScript；样式为手写 CSS。
- 画面全部是 Canvas 2D 程序化绘制（`components/WaveCanvas.tsx`，封面 + 10 章共 11 个场景函数），没有图片素材、没有第三方动画库。
- 性能：发光用离屏 glow sprite 缓存 + `drawImage`；不用 `shadowBlur`，改用宽细两遍描边；DPR 上限 1.5；画布进度带阻尼（0.12/frame）让场景过渡更顺。
- 声音：`lib/audio.ts` 用 WebAudio 合成（白噪声 → bandpass 做风/雨，正弦 pad 做底噪，方波经低通做电码「滴答」）。
- 纯静态导出：`next.config.ts` 里 `output: "export"`，`npm run build` 生成 `out/`（`index.html` + `_next/` 静态资源 + 图片 + robots/sitemap/manifest），可丢到任何静态托管。
- 没有后端：全站计数、排行榜、在线人数这些要服务器的功能已经删掉；进度（`dbc:connected`）、成绩、成就、徽章编号、每日一题打卡都在浏览器 `localStorage` 里。
- 支持 `prefers-reduced-motion`。

## 运行

```bash
npm install
npm run dev        # http://localhost:3001
npm run build      # 生成 out/ 静态站点
npm run preview    # npx serve out -l 3001（或任意静态服务器托管 out/）
```

## 免费托管部署

- **Vercel**：把项目推到 GitHub，Vercel 里 Import 这个仓库（Framework 选 Next.js），Build Command `npm run build`，Output Directory 留默认的 `out`，直接部署；会给一个 `xxx.vercel.app` 的地址。
- **Cloudflare Pages**：连仓库 → Build command `npm run build`，Build output directory `out` → 部署；得到 `xxx.pages.dev`。
- **GitHub Pages / 任何静态空间**：把 `out/` 里的东西整个传上去即可（`out/` 有 `404.html`、`trailingSlash: true`，路径带斜杠）。
- 这些托管都在境外：不用买域名、不用 ICP 备案，但国内访问可能慢或偶尔打不开。
- 可选：部署时设环境变量 `NEXT_PUBLIC_SITE_URL=https://你的域名`（构建时写进 og:url / sitemap / robots）。
- 以后若买了域名 + 备案走国内服务器，按旧办法 `next start` 反代即可（需要改回 `output: "export"` 以外的设置，并恢复被删掉的 API 路由）。


## 合规说明

- 纯静态站点，没有后端、没有数据库：全站没有留言、评论、注册等用户内容；个人进度/成绩/成就都只存在访问者自己的浏览器 `localStorage` 里，不上传任何数据。
- 文案与年份据公开史料整理，内容在 `lib/chapters.ts`。

## 史料室图片来源（Wikimedia Commons）

| 用在 | 文件 | 作者 | 许可 |
|------|------|------|------|
| 王诤（人物卡） | 王诤二等红星奖章.jpg | Huanokinhejo | CC BY-SA 4.0 |
| 李白（人物卡） | Libai Lieshi Guju.JPG（李白烈士故居） | Fayhoo | CC BY-SA 3.0 |
| 赵博生（人物卡） | Zhao Bosheng.jpg | 佚名 | 公有领域 |
| 半部电台（馆藏） | 红一军第一部电台.jpg | Antolavoasio | CC BY-SA 4.0 |
| 摩尔斯电键（馆藏） | Telegraph Key & Relay - Victorian Telegraph Service, 1860s.jpg | Museums Victoria | CC BY 4.0 |
| 手摇发电机（馆藏） | Communication instruments and hand generator used by the General Front Committee, Huaihai Campaign.jpg | Huanokinhejo | CC BY-SA 4.0 |
| 红中社电讯（馆藏） | SSID-10007421 紅色中華 創刊號 1931年12月.pdf（第 1 页） | — | 公有领域 |
| “大哥大”（馆藏） | DynaTAC8000X.jpg | Redrum0486 | CC BY-SA 3.0 |
| 调制解调器（馆藏） | Analog Modem 56K.jpg | 见 Commons 文件页 | Wikimedia Commons 自由许可 |
| 长征三号乙（馆藏） | The Launch of Long March 3B Rocket.jpg | 见 Commons 文件页 | Wikimedia Commons 自由许可 |

董振堂在 Commons 上没有找到可用的公开授权肖像，人物卡暂用“董”字印章占位；延安新华广播电台也没有找到旧址/发射机的公开授权照片，馆藏卡暂不放图。

> 注：补“1994 接入互联网 / 2020 北斗三号”两章时，Wikimedia 直连不通，新加的两张馆藏图（modem.webp、longmarch3b.webp）是通过 wsrv.nl 图片代理取回的，作者与许可暂记“ Wikimedia Commons，见文件页”，网络恢复后应回 Commons 文件页把作者/许可补全。
图片都下载到了 `public/archive/`（压到最长边 560px 的 WebP），页面里每张图下方都有简短署名。

## 其它优化

- 一屏一屏的滚动：`100dvh` 适配移动端地址栏；桌面滚动条隐藏（拖不动就干脆不显示）。
- Canvas 在标签页隐藏时暂停 rAF；发光用离屏精灵、不用 shadowBlur。
- SEO：`metadataBase` + Open Graph / Twitter 卡片（`public/og.png`）、`/robots.txt`、`/sitemap.xml`；`NEXT_PUBLIC_SITE_URL` 可改正式域名。
- 分享图：答题成绩图、通信兵徽章图都由浏览器 Canvas 现画现下（PNG）。
## 彩蛋与分享

- **隐藏发报机**：在页面任意位置（不在输入框里）用键盘敲 `morse` 会弹出左下角的小电报机。短按电键是点、长按是划（键盘 `.` / `-` 也行）；敲出 `... --- ...`（SOS）会收到一句回电。打开声音后电键带滴答声。
- **分享按钮**：右上角 HUD 里的「分享」——支持 Web Share 的浏览器（手机 Chrome/Safari）直接调系统分享；不支持就把网址复制进剪贴板并弹个提示。
- **分享成绩 / 分享徽章**：成绩页和徽章弹层里各有一个，优先分享生成的 PNG 文件（Web Share Level 2），不支持就退回保存图片 + 提示。
- **可添加到主屏幕**：`app/manifest.ts` 生成 `/manifest.webmanifest`，配 `public/icon-192.png`、`public/icon-512.png` 和 `theme_color`。