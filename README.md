# 爱潜水么 · idiving.me

在全球地球仪或潜点目录中选一处海域，点击「开始潜水」进入海中。现有东南亚 10 个国家的 300 处潜点。首次下潜从努沙佩尼达岛的蝠鲼岬出发，默认跟随一名单瓶潜水员。

![东南亚潜点选择](docs/explore.webp)

## 直接体验

- 用电脑或手机打开 [idiving.me](https://idiving.me/)，也可以直接进入[全球地图](https://idiving.me/?view=map)、[蝠鲼岬](https://idiving.me/?view=dive&site=manta-point)或[潜水日志](https://idiving.me/?view=log)。[www.idiving.me](https://www.idiving.me/) 会自动跳转到同一个站点。
- 下载 [离线 HTML](https://github.com/gilosbornhello/idiving.me/releases/latest/download/idiving.me.html) 后双击打开，建议使用已启用图形加速的 Chrome。所有纹理、字体、程序和封面均在文件中。
- [12 秒动作演示](https://github.com/gilosbornhello/idiving.me/releases/latest/download/idiving-motion.mp4)展示侧挂蛙踢、切换镜头和单瓶自由踢。

![用手机扫码打开 idiving.me](docs/idiving-qr.png)

## 视角与装备

入水后点右上角的切镜按钮，或按 V 轮换视角。左手可以一直推着摇杆，自动巡游也会继续。点底部「视角与装备」可暂停并选择装备，选好后点「继续潜水」。电脑可按 G 轮换装备。浏览器会记住最近一次选择，直达链接可指定视角和装备。

| 视角 | 操作 | 在线示例 |
| --- | --- | --- |
| 第一人称 | 透过面镜看海底，拖动改变游向 | [蝠鲼岬 · 单瓶](https://idiving.me/?view=dive&site=manta-point&camera=first&rig=single) |
| 跟随 | 镜头从潜水员身后跟随，可观察踢腿和气泡 | [梭鱼角 · 侧挂](https://idiving.me/?view=dive&site=barracuda-point&camera=follow&rig=sidemount) |
| 观察者 Observer | 拖动环绕，双指开合或滚轮缩放。镜头独立于游向，可用 R 或「镜头复位」重置 | [蓝水沉船 · CCR](https://idiving.me/?view=dive&site=blue-water-wreck&camera=observer&rig=ccr) · [冲川丸号 · 背飞双瓶](https://idiving.me/?view=dive&site=okikawa-maru&camera=observer&rig=twin) |

从观察者视角点「自动巡游」，对照[单瓶自由踢](https://idiving.me/?view=dive&site=manta-point&camera=observer&rig=single)与[背飞双瓶蛙踢](https://idiving.me/?view=dive&site=manta-point&camera=observer&rig=twin)。侧挂、背飞双瓶与 CCR 在加速时也保持蛙踢。详见[动作设计与专业资料](docs/finning.md)。

CCR 模式显示模拟循环余量，关闭常规排气泡和排气声。所有装备均使用简化的游戏消耗速率。日志记录结束时的装备。

| 跟随单瓶 | Observer · CCR | 跟随背飞双瓶 |
| --- | --- | --- |
| ![蝠鲼岬](docs/mobile-follow.webp) | ![环绕观察](docs/mobile-observer.webp) | ![蓝水沉船](docs/mobile-twin.webp) |

## 潜水操作

- 点击首页的爱心收藏潜点，点信息图标查看介绍。可按国家与难度筛选，也能用中文名、英文名、地区或生物名称检索。地球上带数字的标记可展开附近潜点。
- 手机左手推摇杆，右手拖动水下画面环顾。按住「上浮」或「下潜」改变深度。点「自动巡游」会沿视线方向持续向前，仍可转向。遇到障碍可以上浮或绕行。
- 电脑用 W、A、S、D 游动，鼠标拖动环顾。Q 上浮，E 下潜，P 切换巡游，C 保存不带仪表的水下照片，Esc 暂停。暂停后可回到入水点，或结束并保存。
- 环境音默认关闭。点击声音图标可听到水流与呼吸声。深度和运动量会改变模拟耗气速度。切到别的标签页会自动暂停。
- 收藏和潜水日志仅保存在当前浏览器，离线文件、开发站点和正式域名的记录相互独立。

![实时游动的蝠鲼与水肺仪表](docs/dive.webp)

## 试潜路线

| 在线入口 | 观察重点 |
| --- | --- |
| [蝠鲼岬](https://idiving.me/?view=dive&site=manta-point) | 仰头看蝠鲼从珊瑚丛上方滑过 |
| [梭鱼角](https://idiving.me/?view=dive&site=barracuda-point) | 迎着银色鱼群前进 |
| [冲川丸号](https://idiving.me/?view=dive&site=okikawa-maru) | 从侧面观察沉船的甲板、桅杆和珊瑚 |
| [布岛双窗](https://idiving.me/?view=dive&site=boo-windows) | 沿沙地游向岩拱，观察两处透光的岩窗 |
| [水晶湾](https://idiving.me/?view=dive&site=crystal-bay) | 寻找翻车鱼摆动的背鳍和臀鳍 |

## 范围与来源

300 处潜点按知名度、地理覆盖和场景多样性精选。展示顺序不代表官方排名。坐标用于地球仪上的概略定位。封面为 AI 创作的示意图，同一主题可能共用一张。水下画面由 Three.js 实时渲染，包含随潜点变化的地形、岩拱、珊瑚、鱼群或沉船，只展示部分代表生物。每个场景的水平活动范围约 64 × 64 米。地形、可见度、水温、难度、深度与气瓶参数均为模拟设定，不能据此制定潜水计划、进行潜水训练或实地导航。

- [潜点选择方法和资料链接](docs/sites.md) · [潜点数据](src/sites.ts) · [封面与生成提示词](docs/art.md)
- 地球仪沿用 iskiing.me 已转换的 NASA 影像，见 [Blue Marble 地表与海底地形](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/) 和 [Blue Marble 云层](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/)。[第三方许可与署名](public/credits.txt)随站点一同提供。
- 地图在不支持 WebGL 2 时可回退至平面图。实时潜水要求 WebGL 2。

## 开发与部署

本项目使用 TypeScript、Three.js 和 Vite，在 Node.js 26 和 Chrome 上验证。首次安装使用 `npm ci`，开发时运行 `npm run dev` 后打开[本机网站](http://127.0.0.1:5178/)。浏览器测试需要本机 Chrome 和 Playwright WebKit，后者可通过 `npx playwright install webkit` 安装。

```sh
npm run package
npm test
npm run test:browser -- --all
npm run test:offline
node qa/directory.mjs
node qa/scenes.mjs
node qa/rigs.mjs
WEBKIT=1 node qa/rigs.mjs
node qa/switch.mjs
WEBKIT=1 node qa/switch.mjs
node qa/mobile-performance.mjs
node qa/mobile-performance.mjs '&camera=first'
node qa/live.mjs https://idiving.me/
```

打包命令会先执行 TypeScript 检查并构建网站，再在 `release/` 下生成静态部署包、离线 HTML 和 SHA-256 校验清单。可直接从 [GitHub Releases](https://github.com/gilosbornhello/idiving.me/releases/latest) 下载。测试截图保存在 `OSSTACK_SCRATCH_ROOT` 或系统临时目录下的独立目录。

部署时将 `dist/` 的内容或解压后的 ZIP 内容放在静态站点根目录，确保根路径直接提供 `index.html`。保留 URL 查询参数以支持潜点直达。生产站点无需 Node 服务或外部 API。网站入口、地图和三维引擎按需加载。更新时保留上一版带哈希的资源，已打开的页面仍可按需加载。离线 HTML 单独分发。

[手机性能测试说明](docs/performance.md)记录了测试环境、场景与指标。

扩充新潜点时在 `src/sites.ts` 增加稳定编号和定位，按需要在 `src/ocean/habitat.ts`、`src/fauna/index.ts` 和 `src/ui.ts` 补充场景、生物与封面，并更新地区标签、地球仪相机范围和目录测试。旧编号用于恢复日志和收藏。
