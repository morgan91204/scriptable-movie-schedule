#!/bin/sh
# 把分享連結的預覽圖（tools/og.mjs 的輸出）發佈到 og 分支。用法：tools/publish-og.sh <輸出資料夾>
# 資料夾裡有 og.json、keep.txt（這次要留的圖）和這次新畫的圖。分支上不在 keep.txt 的圖拿掉；跟 data 分支一樣只留一個提交（強制推送），repo 不會越長越大。
set -e
SRC="$1"
if [ ! -f "$SRC/og.json" ] || [ ! -f "$SRC/keep.txt" ]; then echo "沒有預覽圖要發佈"; exit 0; fi
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
if git fetch -q origin og 2>/dev/null; then
  git checkout -q -f --detach FETCH_HEAD
else
  git branch -D og-new >/dev/null 2>&1 || true
  git checkout -q --orphan og-new
  git rm -rfq . || true
fi
# 分支上這次不用的圖拿掉（下檔超過 30 天的片、不再出現的影人…）
for f in $(git ls-files 'm/*' 'f/*' 'c/*' 'pe/*'); do
  grep -qxF "$f" "$SRC/keep.txt" || git rm -q "$f"
done
(cd "$SRC" && find . -type f -name '*.jpg' | sed 's#^\./##') | while read -r f; do mkdir -p "$(dirname "$f")"; cp "$SRC/$f" "$f"; git add "$f"; done
cp "$SRC/og.json" og.json
git add og.json
# 歷年電影、過去的影展片（這次沒產生就留著分支上原本的）
if [ -d "$SRC/old" ]; then mkdir -p old; cp "$SRC"/old/*.json old/; git add old; fi
if git diff --cached --quiet; then echo "預覽圖沒有變化"; exit 0; fi
git branch -D og-fresh >/dev/null 2>&1 || true
git checkout -q --orphan og-fresh
git commit -q -m "分享連結的預覽圖"
git push -q -f origin HEAD:og
echo "已發佈預覽圖（新畫 $(find "$SRC" -type f -name '*.jpg' | wc -l) 張、共 $(wc -l < "$SRC/keep.txt") 張）"
