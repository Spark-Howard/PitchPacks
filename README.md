# 关键一抽

「终场之前」是一个足球高光抽卡游戏。本期卡池有 10,400 位真实球员、10,403 张卡，其中 7 张为世界杯时刻卡。玩家可以收集不同赛季和比赛的卡片，组建 4-3-3 首发阵容。

## 电脑端一键启动

Windows 和 macOS 都可以本地运行。第一次安装 Node.js 并解压源码，以后在项目文件夹里执行 `npm start` 就能开玩。

1. **安装 Node.js。** 项目要求 Node.js 20 或更新版本，首次安装选官网标有 **LTS** 的版本。安装完成后打开一个新终端，输入 `node --version` 查看版本。[下载 Node.js](https://nodejs.org/en/download)
2. **下载并解压。** 在 GitHub 仓库点击绿色的 **Code**，选择 **Download ZIP**。把 ZIP 完整解压，打开能看到 `package.json`、`server.mjs` 和 `assets` 的那一层文件夹。[直接下载源码 ZIP](https://github.com/Spark-Howard/PitchPacks/archive/refs/heads/main.zip)
3. **在该文件夹打开终端。**
   - **Windows**　在文件资源管理器打开解压后的项目文件夹，点顶部地址栏，输入 `cmd` 后按回车。
   - **macOS**　打开「终端」，输入 `cd `（最后留一个空格），把 Finder 里的项目文件夹拖进去，再按回车。
4. **启动服务。** 复制下面这条命令并按回车。项目只依赖 Node.js 自带的模块，可以直接启动。

   ```sh
   npm start
   ```
5. **打开游戏。** 看到终端显示「关键一抽」和本地网址后，保持终端运行，在浏览器点开下方链接。点击单抽或十连卡包就能开始。玩完回到终端按 `Ctrl+C` 停止服务，下次再执行同一条启动命令即可。[开始游玩](http://127.0.0.1:5173/#packs)

### 已安装 Git

可以在终端用以下三条命令下载并启动，然后打开 [游戏页面](http://127.0.0.1:5173/#packs)。

```sh
git clone https://github.com/Spark-Howard/PitchPacks.git
cd PitchPacks
npm start
```

### 常见问题

- **找不到 `node` 或 `npm`**　重新打开终端再试。若 `node --version` 仍无结果，重新运行 Node.js 安装程序。Windows PowerShell 若提示 `npm.ps1` 无法执行，可在同一文件夹运行 `node server.mjs`。
- **找不到 `package.json`**　终端需要打开在解压后的项目根目录。若解压后有两层同名文件夹，进入包含 `package.json` 的那一层。
- **端口 5173 已被占用**　如果之前已经启动游戏，可以直接打开原网址。也可以换端口。Windows 命令提示符执行 `set "PORT=5174" && npm start`，macOS 终端执行 `PORT=5174 npm start`，然后打开 [5174 端口的游戏页面](http://127.0.0.1:5174/#packs)。
- **进度与回放**　用同一浏览器和同一网址打开即可继续存档。抽卡、图鉴和阵容可离线使用，比赛录像需要联网。

## 玩法

点击开包页下方的小卡包切换系列。用鼠标向右滑过封条，或按住卡包向右拖动。手机上用手指向右划。撕到一半松开会回弹，不扣点数。直接点击也能自动撕包。点「卡池概率」可按稀有度展开特种包名单，查看球员和年份。

- 世界精选包含全部球员卡。阿根廷、法国、德国包只收录对应国家队的世界杯卡。
- 皇马和巴萨包各选 23 位曾效力球员，每包 24 个版本，含国家队版本。名单参考[皇马球员记录](https://en.wikipedia.org/wiki/List_of_Real_Madrid_CF_players)和[巴萨球员记录](https://en.wikipedia.org/wiki/List_of_FC_Barcelona_players)。

- 单抽 100 点，十连抽 900 点，初始 1,600 点。点击右上角余额可免费补充。
- 基础、进阶、稀有、史诗、传奇的单抽基础概率分别为 50%、30%、14%、5%、1%。
- 连续 39 抽未出传奇时，第 40 抽必出传奇。抽到传奇后清零，全部系列的单抽和十连共享计数。
- 十连至少有一张稀有或更高的卡。前九抽没有达到稀有时，第十抽按稀有、史诗和传奇的基础权重抽取。
- 同稀有度同时有档案卡与精选卡时，精选卡组权重为 20%，档案卡组为 80%。
- 世界杯档案卡采用真实参赛名单，当届照片经核实后显示在卡面。图鉴可按「已配图」和「待补照片」筛选，详情列出摄影署名、核验依据或待补原因。数据署名与衍生数据许可见 [DATA-LICENSE.md](DATA-LICENSE.md)。
- 时刻卡提供进球分钟、对手、可在卡面点播的哔哩哔哩比赛回放和 FIFA 原始回放入口。视频需要联网。
- 打开卡片可查看比赛、赛季、事迹和资料出处。图鉴可按球员、球队、年份、位置和稀有度筛选。重复卡会累计张数。
- 首发阵容支持手动换人和自动排阵，同一球员的不同卡共用一个首发名额。抽卡及首发进度保存在当前浏览器的站点存储中。
- 卡片总评、属性和稀有度为游戏数值。

## 项目结构

- `src/players.js` 定义球员、卡池、赛事资料与阵型。
- `src/photos.js` 记录旧照片来源，`src/reviewed-photos.js` 记录通过当届核验的照片。
- `src/pack-series.js` 管理系列与名单，`src/pack-art.js` 和 `packs.css` 绘制卡包。执行 `node --test` 检查系列和保底规则。
- `src/game.js` 处理抽卡、保底、阵容和存档。
- `src/pack-tear.js` 处理拖动、回弹和自动撕开，`src/foil.js` 绘制卷曲的封条。金银足球贴图可用 `node scripts/render-pack-ball.mjs` 重新生成。
- `src/app.js` 处理界面与交互。
- `assets/players/` 保存从 Wikimedia Commons 获取的真实球员照片，已转换为 WebP。卡片详情和页脚均可查阅摄影署名和许可。
- 每个系列的封面使用对应球员卡的照片。点击封面可查看详情与照片署名。

玩法灵感来自 [1000 亿分之一社区版](https://github.com/qiyongzheng/100bcards)。

## 续跑照片核查

候选查询和人工复核使用同一个工作目录。查询结果逐批写入该目录，可用同一命令续跑。发布脚本读取人工核验的 `reviews.json` 及 `approved-assets/`，并为全部卡片生成核查清单。浏览器只用已通过人工核验的世界杯照片。

```sh
python3 -B scripts/photo_audit.py rosters --work-dir /path/to/photo-audit
python3 -B scripts/photo_audit.py profiles --work-dir /path/to/photo-audit
python3 -B scripts/photo_audit.py editions --work-dir /path/to/photo-audit
python3 -B scripts/photo_audit.py localized --work-dir /path/to/photo-audit --limit 180
python3 -B scripts/photo_audit.py metadata --work-dir /path/to/photo-audit --limit 180
python3 -B scripts/photo_audit.py priority-files --work-dir /path/to/photo-audit
python3 -B scripts/publish_photo_audit.py --work-dir /path/to/photo-audit --report /path/to/audit.csv --apply
```

发布脚本使用 Pillow 校验 WebP。发布前需在 `reviews.json` 中按卡片 ID 填写照片来源、拍摄背景与日期、身份或届次证据、许可和署名。合照还须填写原图位置。
