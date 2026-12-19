#!/bin/sh
# 把檔案發佈到 data 分支。用法：tools/publish-data.sh <來源檔> <分支上的檔名> <提交訊息>
# data 分支永遠只留一個提交（每次重建後強制推送），所以每小時更新也不會讓 repo 越長越大；分支上其他檔案會保留。
set -e
SRC="$1"; NAME="$2"; MSG="$3"
if [ ! -f "$SRC" ]; then echo "沒有要發佈的檔案"; exit 0; fi
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
# 讀不到分支不可以當成「還沒有分支」（不然會用只有這一個檔的新分支蓋掉全部資料）：連得上、而且真的沒有這個分支才從頭建立
got=0
for i in 1 2 3; do if git fetch -q origin data 2>/dev/null; then got=1; break; fi; sleep $((i * 5)); done
if [ $got -eq 0 ]; then
  rc=0; git ls-remote --exit-code origin refs/heads/data >/dev/null 2>&1 || rc=$?
  if [ $rc -ne 2 ]; then echo "::error::讀不到 data 分支，這次不發佈 $NAME"; exit 1; fi
fi
if [ $got -eq 1 ]; then
  git checkout -q -f --detach FETCH_HEAD
  # 越查越多的幾個檔（歷年評分、各年簡介、人名索引、上映中總表、海報對照）：新的一份突然不到原本的一半，多半是上一份沒讀到、從零重建的，不發佈。
  # 真的要縮小（例如整理格式）時手動執行並設 ALLOW_SHRINK=1
  case "$NAME" in ratings-years.json|intro-20*.json|people.json|people-more.json|meta.json|posters.json)
    if [ -f "$NAME" ] && [ "${ALLOW_SHRINK:-}" != "1" ]; then
      old=$(wc -c < "$NAME"); new=$(wc -c < "$SRC")
      if [ "$old" -gt 100000 ] && [ $((new * 2)) -lt "$old" ]; then echo "::error::$NAME 從 $old 位元組變成 $new 位元組（不到一半），不發佈"; exit 1; fi
    fi;;
  esac
else
  git branch -D data-new >/dev/null 2>&1 || true
  git checkout -q --orphan data-new
  git rm -rfq . || true
fi
cp "$SRC" "$NAME"
git add "$NAME"
if git diff --cached --quiet; then echo "內容沒有變化"; exit 0; fi
git branch -D data-fresh >/dev/null 2>&1 || true  # 同一輪發佈第二個檔案時，上一次留下的暫用分支要先刪掉
git checkout -q --orphan data-fresh
git commit -q -m "$MSG"
git push -q -f origin HEAD:data
echo "已發佈 $NAME"
