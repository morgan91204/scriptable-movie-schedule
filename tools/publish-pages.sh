#!/bin/sh
# 把給搜尋引擎讀的網頁（tools/pages.mjs 的輸出）發佈到 pages 分支。用法：tools/publish-pages.sh <輸出資料夾>
# 每次整份換掉；只留一個提交（強制推送），repo 不會越長越大。內容沒變就不推。
set -e
SRC="$1"
if [ ! -f "$SRC/index.json" ] || [ ! -f "$SRC/pages.json" ]; then echo "沒有搜尋頁要發佈"; exit 0; fi
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
if git fetch -q origin pages 2>/dev/null; then
  git checkout -q -f --detach FETCH_HEAD
  git rm -rfq .
else
  git branch -D pages-new >/dev/null 2>&1 || true
  git checkout -q --orphan pages-new
  git rm -rfq . || true
fi
cp -R "$SRC/." .
(cd "$SRC" && find . -type f | sed 's#^\./##') | while read -r f; do git add -f "$f"; done
if git diff --cached --quiet; then echo "搜尋頁沒有變化"; exit 0; fi
git branch -D pages-fresh >/dev/null 2>&1 || true
git checkout -q --orphan pages-fresh
git commit -q -m "給搜尋引擎讀的網頁"
git push -q -f origin HEAD:pages
echo "已發佈搜尋頁（$(find "$SRC" -type f -name '*.html' | wc -l) 頁）"
