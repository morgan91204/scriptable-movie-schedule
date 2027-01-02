#!/usr/bin/env bash
# 電影資料的每週備份（.github/workflows/backup.yml）：替 data、img 兩個分支當時的內容打標籤 backup/weekly-YYYY-MM-DD-<分支>，再把過期的刪掉。
# 保留天數（使用者定的，2027-01-02）：每週的只留 4 週、不留每月的。TMDB 資料正常在滿 150 天前重查
# （tools/tmdb-fresh.mjs 的 LATE），打標籤時最舊約 150 天，再加 28 天還在條款的 6 個月內；要加長天數，先改那邊的重查天數。
# 例外：重查一直失敗、還沒到 175 天（DROP）拿掉的那幾筆，在備份裡最久會到約 203 天。滿 150 天就會通知管理員，要在那時候處理掉。
# 結束代碼：0 = 都做好了（遠端真的沒有那個分支也算）；1 = 有一項讀不到、內容太少、推不上去或刪不掉。一個分支失敗，另一個照樣備份，最後才回報。
# 「讀不到」不可以當成「沒有分支」（跟 tools/prev-data.sh 一樣）：以前讀不到也顯示成功，沒備份到不會有人知道。
# 測試 test/backup-data.mjs；BACKUP_DAY（今天）、BACKUP_WAIT（重試間隔秒數）只給測試用。
set -uo pipefail
KEEP_DAYS=28
DAY="${BACKUP_DAY:-$(TZ=Asia/Taipei date +%Y-%m-%d)}"
WAIT="${BACKUP_WAIT:-10}"
MIN_DATA=10 # data 分支少於這麼多個檔，多半是壞掉的那一份
bad=0
fail() { echo "::error::$*"; bad=1; }

# 讀遠端的一個分支到 FETCH_HEAD。回傳 0 = 讀到、2 = 真的沒有這個分支、1 = 讀不到
read_branch() {
  local i rc
  for i in 1 2 3 4; do
    git fetch -q origin "refs/heads/$1" 2>/dev/null && return 0
    rc=0; git ls-remote --exit-code origin "refs/heads/$1" >/dev/null 2>&1 || rc=$?
    [ "$rc" -eq 2 ] && return 2 # 連得上、但沒有這個分支
    [ "$i" -lt 4 ] && sleep $((i * WAIT))
  done
  return 1
}

backup() {
  local b="$1" rc=0 sha n tag="backup/weekly-$DAY-$1"
  read_branch "$b" || rc=$?
  if [ "$rc" -eq 2 ]; then echo "沒有 $b 分支，略過"; return; fi
  if [ "$rc" -ne 0 ]; then fail "讀不到 $b 分支（試了 4 次），這次沒有備份"; return; fi
  sha=$(git rev-parse FETCH_HEAD) && n=$(git ls-tree -r --name-only "$sha" | wc -l) || { fail "$b 分支讀到了但打不開，這次沒有備份"; return; }
  # 內容要看起來是完整的才留底：不要拿壞掉的那一份蓋掉好的備份
  if [ "$b" = data ] && [ "$n" -lt "$MIN_DATA" ]; then fail "data 分支只有 $n 個檔，看起來不完整，這次沒有備份"; return; fi
  if git tag -f "$tag" "$sha" >/dev/null && git push -q -f origin "refs/tags/$tag"; then echo "已留下 $DAY 的每週備份（$b，$n 個檔）"
  else fail "$b 的備份標籤推不上去"; fi
}

# 刪掉過期的：每週的滿 KEEP_DAYS 天、每月的全部。照標籤上的日期算，不照份數——中間停過幾週也不會多留
prune() {
  local list t d from
  from=$(date -u -d "$DAY - $KEEP_DAYS days" +%Y-%m-%d) || { fail "日期算不出來：$DAY"; return; }
  list=$(git ls-remote --tags --refs origin 'refs/tags/backup/*') || { fail "讀不到備份標籤的清單，過期的這次沒刪"; return; }
  for t in $(printf '%s\n' "$list" | awk '{ print $2 }'); do
    case "$t" in
      refs/tags/backup/monthly-*) ;;
      refs/tags/backup/weekly-[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]-*) d="${t#refs/tags/backup/weekly-}"; d="${d:0:10}"; [[ "$d" > "$from" ]] && continue ;;
      *) continue ;;
    esac
    if git push -q origin ":$t"; then echo "刪掉過期的備份 ${t#refs/tags/}"; else fail "${t#refs/tags/} 過期了但刪不掉"; fi
  done
}

# 留著的 data 備份裡還有片友貼文文字（notes.json，2027-01-02 起不放在公開的程式庫）的：同名標籤改指向「其他檔一模一樣、只少這個檔」的版本
# （使用者同意的，2027-01-02）。沒有的不動
scrub() {
  local list old t new tree idx
  list=$(git ls-remote --tags --refs origin 'refs/tags/backup/weekly-*-data') || { fail "讀不到備份標籤的清單，沒有檢查 notes.json"; return; }
  while read -r old t; do
    [ -n "$t" ] || continue
    git fetch -q --depth 1 origin "$t" 2>/dev/null || { fail "${t#refs/tags/} 讀不到，沒有檢查 notes.json"; continue; }
    git cat-file -e "$old:notes.json" 2>/dev/null || continue
    idx=$(mktemp -u)
    if GIT_INDEX_FILE="$idx" git read-tree "$old" && GIT_INDEX_FILE="$idx" git update-index --force-remove notes.json && tree=$(GIT_INDEX_FILE="$idx" git write-tree) \
      && new=$(GIT_COMMITTER_DATE="$(git log -1 --format=%cI "$old")" GIT_AUTHOR_DATE="$(git log -1 --format=%aI "$old")" git -c user.name="github-actions[bot]" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" commit-tree "$tree" -m "更新資料") \
      && [ -n "$new" ] && git push -q --force-with-lease="$t:$old" origin "$new:$t"; then echo "${t#refs/tags/} 拿掉 notes.json，其他檔不變"
    else fail "${t#refs/tags/} 的 notes.json 沒拿掉"; fi
    rm -f "$idx"
  done <<< "$list"
}

for b in data img; do backup "$b"; done
prune
scrub
exit "$bad"
