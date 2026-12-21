# route.json 格式（schemaVersion 1）

在“远距离结构搜索 / 路线 → 最近两次搜索记忆”中，点击某条记忆的“导出 route.json”。每次下载一条完整记忆，数组顺序就是已规划的访问顺序。无需切换回该记忆所属世界。浏览器可能为重复下载的同名文件自动加序号。

## 文件字段

| 字段 | 类型 / 含义 |
| --- | --- |
| `schemaVersion` | 整数，当前为 `1` |
| `routeId` | `route-` + SHA-256；同一记忆重复导出保持一致，来源世界、创建时间、起点或有序地点改变时会变化 |
| `createdAt` | 记忆创建时间，UTC ISO 8601；不是本次下载时间 |
| `world.id` | `world-` + SHA-256；对保存的世界配置数组计算的指纹 |
| `world.identityKind` | 固定为 `generation-settings-fingerprint` |
| `world.minecraftVersion` | 可读版本，如 `26.2` |
| `world.versionKey` | 地图版本选择项，如 `26_2`；一个选项可能涵盖多个游戏补丁版本 |
| `world.seed` | **字符串**，避免 JavaScript 数字精度丢失 |
| `world.dimension` | 维度 ID，如 `minecraft:overworld` |
| `world.preset` | 世界预设 ID，如 `minecraft:normal` |
| `world.datapackSources` | 保存的数据包来源数组，保留加载顺序，见下文 |
| `coordinates.unit` | 固定为 `block` |
| `coordinates.dimension` | 与 `world.dimension` 相同 |
| `coordinates.kind` | `predicted-structure-generation-point`：定位算法返回的生成参考点，不承诺是实际结构起点、中心或入口 |
| `coordinates.verifiedInGame` | 固定为 `false`，未通过游戏存档核验 |
| `origin` | 搜索时的地图中心 `{x, z}` |
| `routeKind` | `open`，单程路线，不要求返回起点 |
| `stops` | 有序地点数组，不重新排序、不重新搜索、不合并两次记忆 |

## 每个地点

| 字段 | 类型 / 含义 |
| --- | --- |
| `order` | 从 1 开始的访问序号，与数组位置一致 |
| `id` | `structure-` + SHA-256；依据 `world.id`、结构类型、原始 X/Z 生成。相同世界配置中的同一地点跨路线、跨排序保持一致，可用于断点标记 |
| `structureType` | 结构注册 ID，如 `terralith:mage_tower_spring`；与地点唯一 ID 区分 |
| `x`、`z` | 原始搜索坐标，不受“显示下界坐标”开关影响 |

当前记忆没有可靠的 Y、包围盒、入口建议或探索航点，因此不输出这些字段，也不以 0 或估计值代填。消费者不能据此假定地点在地表或可以直接传送到结构内部。

## 世界标识边界

世界配置来源是现有记忆的 JSON 数组：

```text
[versionKey, seed, dimension, preset, datapackSources]
```

数据包来源条目沿用当前存储格式：`["vanilla"]`、`["zip", 文件名, 大小, 修改时间]`、`["folder", 目录名]`、`["files", [[相对路径, 文件名, 大小, 修改时间], ...]]`、`["url", URL]` 或 `["modrinth", slug]`。文件、文件夹内容本身不包含在导出文件中。

该指纹帮助识别配置差异，**不能唯一识别实际存档或服务器**：同配置的不同存档会有相同标识；文件夹内容变化或远程包更新也可能无法识别。地图版本选项也不一定精确到补丁版本。执行端应核对种子、维度、游戏版本和实际数据包，并确认目标存档。

## 稳定性与执行约定

ID 使用 UTF-8 的 `JSON.stringify` 输出计算 SHA-256，十六进制小写。`world.id` 哈希世界配置数组；地点 ID 哈希 `[world.id, structureType, x, z]`；`routeId` 哈希 `[world.id, 记忆创建时间毫秒值, origin, stops]`。消费者通常只需把 ID 当作不透明字符串保存，不必重新计算。

读取时检查 `schemaVersion`，按 `stops` 数组顺序访问，以地点 `id` 记录已完成项。未知格式版本应拒绝自动执行。导出包含种子及数据包来源信息；分享时请确认这些内容可以公开。地图只提供文件导出，不直接控制游戏、导入路线或记录游戏内执行进度。

返回：[首页](../../README.md) · [中文详细说明](../readme_detail_CN.md)


目录说明：安装、启动、卸载脚本位于项目根目录；开发命令 `npm …` 在 `app/` 中执行。
