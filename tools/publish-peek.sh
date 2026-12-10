#!/bin/sh
# 把 tools/mac-peek.mjs 的輸出發佈到 mac-peek 分支（只留一個提交、強制推送；整個分支換成這次的內容）。用法：tools/publish-peek.sh <資料夾>
set -e
SRC="$1"
if [ -z "$(ls -A "$SRC" 2>/dev/null)" ]; then echo "沒有要看的頁面"; exit 0; fi
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git branch -D peek-fresh >/dev/null 2>&1 || true
git checkout -q --orphan peek-fresh
git rm -rfq . >/dev/null 2>&1 || true
cp "$SRC"/* .
(cd "$SRC" && ls) | xargs git add --
git commit -q -m "Mac Mini 讀到、還沒寫解析的影城頁面（瘦身後）"
git push -q -f origin HEAD:mac-peek
echo "已發佈 mac-peek（$(ls "$SRC" | wc -l) 個檔）"
