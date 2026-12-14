# 关键一抽

「终场之前」是一个足球高光抽卡游戏。本期卡池有 10,400 位真实球员、10,403 张卡，其中 7 张为世界杯时刻卡。玩家可以收集不同赛季和比赛的卡片，组建 4-3-3 首发阵容。

## 启动

需要 Node.js 20 或更新版本。进入项目目录执行：

```sh
npm start
```

在浏览器中打开 [http://127.0.0.1:5173](http://127.0.0.1:5173)。项目无需安装依赖，端口可用 `PORT` 环境变量配置。

## 玩法

- 单抽 100 点，十连抽 900 点，初始 1,600 点。点击右上角余额可免费补充。
- 基础、进阶、稀有、史诗、传奇的单抽基础概率分别为 50%、30%、14%、5%、1%。
- 连续 39 抽未出传奇时，第 40 抽必出传奇。抽到传奇后清零，单抽和十连共享计数。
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
- `src/game.js` 处理抽卡、保底、阵容和存档。
- `src/app.js` 处理界面与交互。
- `assets/players/` 保存从 Wikimedia Commons 获取的真实球员照片，已转换为 WebP。卡片详情和页脚均可查阅摄影署名和许可。
- 本期封面使用 `assets/players/gotze-2014.webp` 的 2014 世界杯决赛进球照。署名及许可见游戏页脚。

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
