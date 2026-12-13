# AI 游乐场

[打开游乐场](https://zhuixunzhe.github.io/ai-playground/) · [初代星海](https://zhuixunzhe.github.io/ai-playground/sea/classic/)

五款原创网页游戏。用手机或电脑浏览器打开就能玩，无需账号。在首页点分享图标，可以复制网址或保存二维码。

| 游戏 | 试试第一局 | 更多玩法 |
| --- | --- | --- |
| [云端急递](https://zhuixunzhe.github.io/ai-playground/cloud/) | 长按挂钩，飞到邮机下方松开 | [8 条邮路、3 首原创配乐和好友同局](games/cloud/README.md) |
| [影子搭档](https://zhuixunzhe.github.io/ai-playground/echo/) | 让白猫进入日门，影子同时站在月台 | [18 关、薄冰与传送、最优路线回放](games/echo/README.md) |
| [怪兽夜市](https://zhuixunzhe.github.io/ai-playground/feast/) | 看表情猜口味，在金区出餐 | [12 单挑战、星币、5 套摊位装扮](games/feast/README.md) |
| [夜弧疾驰 2](https://zhuixunzhe.github.io/ai-playground/race/) | 漂移蓄气，出弯喷射 | [8 辆车、5 条赛道和巡回杯](games/race/README.md) |
| [晚安星海 2](https://zhuixunzhe.github.io/ai-playground/sea/) | 跟着亮起的琴键弹一首[小星星](https://zhuixunzhe.github.io/ai-playground/sea/#piano=twinkle) | [7 首跟弹曲、30 关洋流和音乐信](games/sea/README.md) |

打开「游乐护照」查看每款游戏的盖章条件。可以抽一款未盖章的游戏，集齐后可保存带二维码的纪念卡。

进度和印章保存在当前浏览器。换设备、清除网站数据或使用不同应用的内置浏览器，可能看不到原有记录。好友通过链接分开挑战，成绩由各自的浏览器计算。音乐信会把音符和留言写入链接，只发给想分享的人。请保留完整链接，包括问号和井号后的内容。

## 启动

离线游玩可直接打开 `docs/index.html`。每款游戏都是独立 HTML 文件。赛车需要 WebGL。若内置浏览器未提供图形加速，可换用系统浏览器。浏览器可能限制本地文件之间共享存档，体验护照时建议通过同一个站点进入所有游戏。

使用 Node.js 20 或更高版本，在项目根目录执行 `npm start` 即可预览已构建站点。访问 [本地游乐场](http://127.0.0.1:8080/)，或通过环境变量 `PORT` 指定端口。

## 开发

```mermaid
flowchart LR
  A[games 下的游戏源码与封面] --> B[scripts/build.cjs]
  C[games.json 游戏清单] --> B
  D[lobby 首页和护照] --> B
  B --> E[docs 静态站点]
  E --> F[tests 规则和浏览器测试]
  F --> G[GitHub Pages]
```

1. 首次开发执行 `npm ci`。修改 `games/`、`lobby/` 或 `games.json` 后，运行 `npm run build`。构建器会生成页面、封面和二维码，求解影子关卡并嵌入提示路线。直接修改 `docs/` 中的文件会在下一次构建时被覆盖。
2. 执行 `npm test` 检查游戏入口、脚本语法和二维码，核对曲谱、琴键范围和时值，并模拟解谜路径、扇贝收集和派送。仅修改某个玩法时也可单独运行 `npm run test:browser -- lobby echo` 等流程。
3. 浏览器测试需要本机 Chrome 和与锁文件匹配的 WebKit。首次运行先执行 `npx playwright-core install webkit`。发布前执行 `npm run verify` 重建并运行全部测试。过程截图保存在 `test-results/`。赛车的比赛模拟使用 Chrome，其余四款与主页分别测试 Chrome 和 WebKit。星海的跟弹测试由海域流程载入，含一首正常时长的伴奏回放。
4. 一并提交源码和生成的 `docs/`，GitHub Pages 使用 `main` 分支的 `/docs`。发布后核对首页、游戏、初代星海和二维码指向。换域名时同步替换源码、测试及文档中的正式网址并重建。

## 接入一款新游戏

在 `games/<id>/` 放置可独立运行的 `index.html` 与 `cover.webp`。需要分文件维护的游戏，可像现有五款一样在 `scripts/build.cjs` 的 `assemble` 中声明组装顺序。

在 `games.json` 增加一条记录。用小写字母开头的唯一 `id` 作为永久路径，`goal` 标明盖章条件，`badge` 是 24 × 24 坐标中的 SVG 路径。护照从 `storage` 指定的本地存档读取 `field`，默认该字段为数组或对象，其中有正数即达成。特殊判定集中在 `lobby/arcade.js` 的 `statusFor`。变更存档结构时验证老玩家的进度。

在 `tests/flows/` 增加同名测试并登记到 `tests/browser.cjs`，覆盖开始、操作反馈、失败重试、结算、分享回流和存档。检查小屏横竖屏与静音体验，邀请新玩家试玩，记录首次卡住的位置。删除或改名时要处理历史分享链接和旧构建文件。
