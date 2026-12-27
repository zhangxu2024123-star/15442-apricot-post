# 杏风邮路 · 复核交接

山谷小狐借二段跳登上移动吊篮，赶在落日前送完五封信。 Cocos Creator 3.8.8 的 starter 与 reference 均可按 ENVIRONMENT.md 重建。构建路径分别为 starter/build/web-desktop、reference/build/web-desktop。

从解压后的 15442 目录启动本地服务器，浏览器访问 http://127.0.0.1:8020/ 。按 Ctrl+C 停服。

~~~powershell
python -m http.server 8020 --bind 127.0.0.1 --directory reference/build/web-desktop
~~~

按 Enter 开始。A / D 移动，空格起跳，松开后再按补跳。先踩红旗，再去碰邮筒。P 暂停。胜负结算按 R 回标题，刷新清空本局。使用英文输入模式，浏览器保持焦点。

在包的工作副本根目录依次执行。复跑会重写截图和部分 JSON，先在原包核对 SHA256SUMS.txt。

~~~powershell
node --no-warnings --experimental-strip-types tests/logic.mjs
python tests/check_start.py
python tests/smoke.py
node --no-warnings --experimental-strip-types tools/strategy.mjs --save
~~~

逻辑 27/27，浏览器 14/14，10 张实机 PNG。自动路线完成五关，147 枚邮戳，39 枚金戳，行进 335.65 秒，得分 30900。失败路线得分 100。胜负两端都按 R 返回标题。检查 tests/logic.log、startup.log、browser.log、browser.json 和 simulation.log。试着只走不跳，再试单跳和延后补跳，对照每个站点的用时与受伤次数。

## 原单五条验收映射

| 原条 | 复核步骤 | 最低通过条件与证据 |
|---|---|---|
| 1 | 核对PROBLEM.md 原文及两个项目，打开各自的 assets/Main.scene | starter 仅有 Boot 提示和 TODO，reference 含完整游戏。两个 package.json 的 creator.version 均为 3.8.8。ENVIRONMENT.md 覆盖构建、运行和重置。 |
| 2 | 按 README 启动 Web 桌面版，执行 tests/check_start.py 和 tests/smoke.py | 正常页开局，胜败各一次，R 均可重置。题面专项条件全过。至少 5 张不同的 1280 × 720 引擎 PNG，含标题、核心玩法、难点与结算。 |
| 3 | 执行 tests/logic.mjs 和 tests/smoke.py，另按 PLAYTEST_RUBRIC.md 试玩 | 逻辑至少 20 项，浏览器至少 8 项，零失败且测试脚本退出 0。另提供六项共 100 分的独立试玩方案，执行评分须达到 80 且无否决项。 |
| 4 | 逐项核对设计数值、专项验收、tests/logic.log 和 tests/browser.json | 通过数等于总数。截图逐张与状态和 SHA-256 对应。自动数据与真人评分分开。 |
| 5 | 审核 RIGHTS.md、licenses/、SHA256SUMS.txt | 原创内容允许训练、评测与改写，第三方运行组件附许可，包内无个人资料与密钥。逐文件校验零差异。 |

## 截图与实际状态

| 文件 | 状态 | HP | 分数 | 字节 |
|---|---|---:|---:|---:|
| [01_title.png](renders/01_title.png) | title | 5 | 0 | 121248 |
| [02_lose.png](renders/02_lose.png) | lose | 0 | 100 | 82406 |
| [03_orchard.png](renders/03_orchard.png) | play | 5 | 100 | 93556 |
| [04_double.png](renders/04_double.png) | play | 5 | 1000 | 86528 |
| [05_letter.png](renders/05_letter.png) | mail | 5 | 4000 | 91530 |
| [06_ferry.png](renders/06_ferry.png) | play | 5 | 4300 | 80133 |
| [07_bees.png](renders/07_bees.png) | play | 5 | 9200 | 79030 |
| [08_lift.png](renders/08_lift.png) | play | 5 | 16000 | 78625 |
| [09_sunset.png](renders/09_sunset.png) | play | 5 | 29900 | 67240 |
| [10_win.png](renders/10_win.png) | win | 5 | 30900 | 84622 |

## 限制

关卡固定，补跳的最佳时机取决于吊篮相位。仅验证 Windows 桌面键盘与 Edge。没有真人评分、移动端适配或主机平台验证。原始 Creator 构建日志含调试信息，详见 ENVIRONMENT.md。真人或独立 Agent 请按 rubric 另行记录。
