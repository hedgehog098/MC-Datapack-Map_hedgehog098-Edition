# 项目结构

根目录仅提供 README、首次安装／启动／卸载脚本、许可证及仓库配置。以下程序路径除特别说明外，均相对于 `app/`；脚本、README、LICENSE.txt、NOTICE.md 位于根目录。

## 入口与配置

| 路径 | 职责 |
| --- | --- |
| `首次安装.command` | 一键配置；顶部统一设置 Node 备用版本、是否使用项目专用 Node、浏览器安装、检查开关、资源地址及下载并发数 |
| `启动地图.command` | 日常启动已构建地图；环境缺失时调用统一配置入口 |
| `卸载地图.command` | 停止项目服务并将本地项目移入废纸篓 |
| `package.json` / `package-lock.json` | 开发命令、依赖声明及精确锁定版本 |
| `vite.config.ts` | Vue、翻译、生产构建和离线缓存设置 |
| `README.md` | GitHub 首页：简明配置、使用方法与声明 |
| `readme_detail_CN.md` / `readme_detail_EN.md` | 中英文使用说明、功能与性能边界 |
| `LICENSE.txt` / `NOTICE.md` | 原作者许可证及改版与第三方权利声明 |

## 运行时代码

- `src/components/`：界面与地图交互；`dropdown/` 和 `modrinth/` 分别放菜单与数据包下载界面。
- `src/stores/`：世界、数据包、视图、结构筛选与路线搜索状态。
- `src/MapLayers/`：地图瓦片和网格图层。
- `src/webworker/`：后台地形与群系计算。
- `src/util/structures.ts`：结构解析兼容处理与结构支持范围，统一放置。
- `src/util/routeExport.ts`：从记忆快照生成路线 JSON、世界指纹与稳定地点 ID；格式见 [ROUTE-FORMAT.md](ROUTE-FORMAT.md)。
- `src/util/structureRoutes.ts`：扫描、路线优化和两次记忆规则。
- `src/util/preferences.ts` / `datapackPersistence.ts`：小型设置与大体积数据包分别保存在 localStorage / IndexedDB，保留不同存储策略。
- `src/util.ts`：上游共享算法辅助函数与 Minecraft 版本表；资源下载从这里读取版本，避免维护第二份版本列表。
- `locales/`：仅保留 `zh_CN.json` 与 `en.json` 两种界面翻译；`public/`：静态资源和下载的原版数据。

地图图层管理瓦片，后台线程负责计算并转交缓冲区。视图或世界变化时，地图可取消旧的分时扫描任务。

## 工具与生成文件

- `scripts/download-assets.mjs`：并发下载并校验 ZIP/JSON；有效文件复用，无效文件重新下载，校验通过后原子替换。
- `scripts/createVanillaZips.py` / `scripts/requirements.txt`：上游高级资源生成工具，仅自行重建原版资源时需要 Python 与 `pip install -r scripts/requirements.txt`；常规安装不执行。
- `tests/`：开发用自动化检查。
- `.tools/`：必要时下载的项目专用 Node；`node_modules/`：依赖；`dist/`：构建结果。均不提交。

## 一键配置选项

在 `首次安装.command` 顶部修改，或通过同名环境变量覆盖。日常使用无需调整默认值。

| 选项 | 默认值 | 行为 |
| --- | --- | --- |
| `NODE_VERSION` | `22.22.0` | 需要下载 Node 时使用的版本；不会把已有兼容运行环境强制切换到该版本 |
| `USE_PROJECT_NODE` | `0` | 设为 `1` 时确保存在项目专用 Node；项目专用 Node 存在时始终优先使用 |
| `INSTALL_BROWSER` | `1` | 设为 `0` 可跳过安装开发用 Chromium |
| `RUN_CHECKS` | `1` | 设为 `0` 可跳过安装阶段的可选检查，构建仍会检查类型 |
| `START_DEV` | `0` | 配置完成后是否启动开发服务；`--dev` 会启用 |
| `ASSET_BASE_URL` | `https://map.jacobsjo.eu/` | 原版资源下载地址，使用以 `/` 结尾的资源根 URL |
| `ASSET_CONCURRENCY` | `4` | 下载并发，允许 1–16 |

缺少兼容 Node 时，会下载官方归档并核对 SHA-256，再放进 `.tools/node`，不修改全局环境。终端手动使用项目专用 Node：在根目录执行 `export PATH="$PWD/app/.tools/node/bin:$PATH"`。双击两个入口文件会自动设置本次进程的 PATH。

## 性能维护

- 结构生成上下文按需创建，已完成的分批任务即时释放引用。
- 有限 X/Z 范围先与搜索圆相交，再按结构参考点可能的偏移裁剪候选区块。命名拼图连接点等无法确定偏移的结构保留原扫描范围。
- 数据包启动恢复列表读取一次后释放。注册失败时等待同批任务结束再报告错误，之后可重试。
- 图标加载状态通过增减计数更新，避免逐个图标完成时反复遍历全表。
- 图标在加入地图前配置，避免请求 Leaflet 默认图标再替换。

[首页](../../README.md) · [中文使用说明](../readme_detail_CN.md) · [English guide](../readme_detail_EN.md)
