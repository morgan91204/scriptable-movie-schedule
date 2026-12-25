#!/bin/sh
# 部署網站前：把放給手機 App 的那一版（app-live 分支，見 tools/live-release.mjs）放進 web/site/live/。
# 還沒放過就沒有這個分支，跳過；有分支卻讀不到就停下來，不要部署出一份少了它的網站
set -e
cd "$(dirname "$0")/.."
rc=0; git ls-remote --exit-code origin refs/heads/app-live >/dev/null || rc=$?
if [ "$rc" = 2 ]; then echo "還沒有放過給 App 的版本"; exit 0; fi
[ "$rc" = 0 ] || { echo "讀不到 app-live 分支"; exit 1; }
git fetch -q --depth 1 origin app-live
rm -rf web/site/live && mkdir -p web/site/live
git archive FETCH_HEAD | tar -x -C web/site/live
test -s web/site/live/latest.json
echo "手機 App 用的版本：$(sed -n 's/^{"v":"\([^"]*\)".*/\1/p' web/site/live/latest.json)"
