#!/usr/bin/env bash
# 備份程式庫只留最近幾天的版本（預設 30 天）：在備份程式庫的資料夾裡執行，把比這更早的版本從歷史裡拿掉。
# 做法：最近幾天的每一份照原本的內容、說明、時間重新接成一串，最早那一份不再接到更舊的版本。
# 有改到歷史就印出 rewritten（呼叫的人要用強制推送）；沒有更舊的版本就什麼都不做。至少會留最新的一份。
set -euo pipefail
days="${1:-30}"
keep=$(git rev-list --reverse --since="${days} days ago" HEAD)
[ -n "$keep" ] || keep=$(git rev-parse HEAD)
first=$(printf '%s\n' "$keep" | head -n 1)
git rev-parse -q --verify "${first}^" > /dev/null || exit 0
parent=""
for c in $keep; do
  when=$(git log -1 --format=%cI "$c")
  parent=$(git log -1 --format=%B "$c" | GIT_AUTHOR_NAME=backup GIT_AUTHOR_EMAIL=backup@users.noreply.github.com GIT_COMMITTER_NAME=backup GIT_COMMITTER_EMAIL=backup@users.noreply.github.com GIT_AUTHOR_DATE="$when" GIT_COMMITTER_DATE="$when" git commit-tree "${c}^{tree}" ${parent:+-p "$parent"})
done
git reset -q --soft "$parent"
echo rewritten
