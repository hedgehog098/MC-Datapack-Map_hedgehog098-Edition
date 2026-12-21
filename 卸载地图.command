#!/bin/zsh
set -eu
project_dir="${0:A:h}"
if [[ ! -f "$project_dir/app/src/components/MainMap.vue" || ! -f "$project_dir/app/package.json" || ! -f "$project_dir/启动地图.command" ]]; then
  print '无法确认地图目录，已停止。'; exit 1
fi
print "将移入废纸篓：$project_dir"
print '请先在各浏览器、各地图地址的“清除本应用数据”页面完成清理并关闭地图标签页。'
print '外部数据包、导出的路线、系统 Node 和其他项目不会删除。'
read 'answer?确认浏览器数据已处理，并卸载此项目？输入 UNINSTALL：'
[[ "$answer" == UNINSTALL ]] || exit 0
# Only stop this checkout's Node/Vite processes.
for pid in ${(f)"$(/usr/sbin/lsof -t +d "$project_dir/app" 2>/dev/null || true)"}; do
  [[ "$pid" == <-> ]] || continue
  process_cwd=$(/usr/sbin/lsof -a -p "$pid" -d cwd -Fn 2>/dev/null | /usr/bin/sed -n 's/^n//p')
  process_command=$(/bin/ps -p "$pid" -o command= 2>/dev/null || true)
  if [[ "$process_cwd" == "$project_dir/app" && "$process_command" == *node* && "$process_command" == *vite* ]]; then
    /bin/kill -TERM "$pid"
  fi
done
trash_dir="$HOME/.Trash"
[[ -d "$trash_dir" ]] || { print '未找到废纸篓，已停止。'; exit 1; }
target="$trash_dir/${project_dir:t}-$(/bin/date +%Y%m%d-%H%M%S)-$$"
[[ ! -e "$target" ]] || exit 1
cd /tmp
/bin/mv "$project_dir" "$target"
print "已移入废纸篓，可恢复：$target"
read 'answer?按回车关闭。'
