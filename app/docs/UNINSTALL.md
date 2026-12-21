# 卸载 / Uninstall

1. 导出需要的路线，关闭同地址的其他地图标签页。
2. 在“界面设置 → 清除本应用数据 / 卸载”打开清理页，点击清除并二次确认。等待完成后关闭页面。
3. 双击项目中的 `卸载地图.command`，确认目录并输入 `UNINSTALL`。脚本只停止工作目录匹配本项目的 Node/Vite 进程，将整个项目移入废纸篓，可从废纸篓恢复。

网页清理当前来源的应用设置、搜索记忆、已保存数据包记录、可识别的数据包文件副本、应用 Cache Storage 和本路径的 Service Worker。Safari/Chrome、localhost/127.0.0.1、不同端口分别清理。不会删除外部数据包、导出路线或系统 Node。

首次导入前也可以清理。旧版清理页留下的空数据库可通过再次运行清理修复。

旧版若有失去记录的 OPFS 文件，无法可靠区分归属，自动清理会保留它们。若该地址只用于此地图，可通过浏览器网站数据管理删除该地址全部数据；此操作也会删除同地址其他应用的数据。HTTP 缓存和浏览历史由浏览器管理，不属于本清理入口。

Export routes, close other map tabs at the same origin, then use **UI settings → Clear app data / Uninstall** and confirm. Close the cleanup page after completion. Run `卸载地图.command` and type `UNINSTALL` to move this checkout to macOS Trash. Original external packs, exported routes and system Node remain untouched.

Cleanup also works before the first import. Run it again to repair an empty database left by an older cleanup page.

Repeat browser cleanup for each browser and origin/port. Only identifiable app files are removed; legacy orphaned OPFS files are preserved. Browser site-data controls can remove all data for a dedicated map origin, including other apps using that origin. HTTP cache and browsing history are managed separately by the browser.


目录说明：安装、启动、卸载脚本位于项目根目录；开发命令 `npm …` 在 `app/` 中执行。
