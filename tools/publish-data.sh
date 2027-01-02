#!/bin/sh
# 把檔案發佈到 data 分支。
#   tools/publish-data.sh <來源檔> <分支上的檔名> <提交訊息>   發佈一個檔
#   tools/publish-data.sh --flush                              把暫存的檔一次推上去
# 有設環境變數 DATA_STAGE（一個資料夾）時，第一種用法只把檔案放進那個資料夾、不連 GitHub，
# 等 --flush 才一次推上去：一輪排程只推一次，不用每個檔各推一次（以前一小時強制推送二十幾次）。
# 沒設 DATA_STAGE 就跟以前一樣馬上發佈那一個檔。
# data 分支永遠只留一個提交（每次重建後強制推送），所以每小時更新也不會讓 repo 越長越大；分支上其他檔案會保留。
# 推的時候指定「分支還停在我剛剛讀到的那個提交」才准蓋（--force-with-lease）：別的排程在這中間發佈了別的檔，
# 這次推送會被拒絕，重新讀一次、把這一輪的檔案再套上去、再推——不會把別人剛發佈的檔蓋回舊的。
# 全程不動工作目錄（直接組出提交），所以呼叫的地方發佈完不用再切回原本的版本。
set -e
TRIES="${DATA_TRIES:-5}"     # 最多推幾次
BACKOFF="${DATA_BACKOFF:-3}" # 被拒絕後等幾秒再試（每次加長）
case "$TRIES" in ""|*[!0-9]*) TRIES=5;; esac   # 設成不是數字的就用預設值（不然重試停不下來）
case "$BACKOFF" in ""|*[!0-9]*) BACKOFF=3;; esac

# 越查越多的幾個檔（歷年評分、各年簡介、人名索引、上映中總表、海報對照）：新的一份突然不到原本的一半，多半是上一份沒讀到、從零重建的，不發佈。
# 真的要縮小（例如整理格式）時手動執行並設 ALLOW_SHRINK=1
# 用法：shrunk <檔名> <新檔> <原本的位元組數，沒有就空字串>；縮太多回 0 並印出錯誤
shrunk() {
  case "$1" in ratings-years.json|intro-20*.json|people.json|people-more.json|meta.json|meta-app.json|cast-now.json|posters.json) ;; *) return 1;; esac
  [ "${ALLOW_SHRINK:-}" != "1" ] && [ -n "$3" ] || return 1
  new=$(wc -c < "$2")
  [ "$3" -gt 100000 ] && [ $((new * 2)) -lt "$3" ] || return 1
  echo "::error::$1 從 $3 位元組變成 $new 位元組（不到一半），不發佈"
}

# 停用的檔：分支會保留上面原有的檔，所以不再發佈的檔要列在這裡才會真的拿掉（每次推送時檢查），也不准再發佈。
# notes.json（片友貼文的文字）2027-01-02 起不放在公開的程式庫，備份在不公開的那一個（backup-user.yml）
RETIRED="notes.json"

# 把資料夾裡的檔一次推上 data 分支。用法：flush <資料夾>
flush() {
  D="$1"; IDX="$D/.index"; MSG="更新資料"; [ -f "$D/.msg" ] && MSG=$(cat "$D/.msg")
  if [ -z "$(ls "$D" 2>/dev/null)" ]; then echo "沒有要發佈的檔案"; return 0; fi
  git config user.name "github-actions[bot]"
  git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
  n=0
  while :; do
    n=$((n + 1))
    # 讀不到分支不可以當成「還沒有分支」（不然會用只有這幾個檔的新分支蓋掉全部資料）：連得上、而且真的沒有這個分支才從頭建立
    got=0
    for i in 1 2 3; do if git fetch -q origin data 2>/dev/null; then got=1; break; fi; sleep $((i * 5)); done
    if [ $got -eq 0 ]; then
      rc=0; git ls-remote --exit-code origin refs/heads/data >/dev/null 2>&1 || rc=$?
      if [ $rc -ne 2 ]; then echo "::error::讀不到 data 分支，這次不發佈"; return 1; fi
    fi
    # 用另外一份索引（不是工作目錄的那一份）組出新的內容：分支上現有的檔全部留著，再換上這一輪的檔
    rm -f "$IDX"; base=""
    if [ $got -eq 1 ]; then base=$(git rev-parse FETCH_HEAD); GIT_INDEX_FILE="$IDX" git read-tree "$base"; fi
    for f in $RETIRED; do GIT_INDEX_FILE="$IDX" git update-index --force-remove "$f"; done
    bad=0; names=""
    for f in "$D"/*; do
      [ -f "$f" ] || continue
      name=$(basename "$f"); old=""
      if [ -n "$base" ]; then old=$(git cat-file -s "$base:$name" 2>/dev/null) || old=""; fi
      if shrunk "$name" "$f" "$old"; then bad=1; continue; fi # 這個檔不發佈，其他的照發，最後回報失敗
      GIT_INDEX_FILE="$IDX" git update-index --add --cacheinfo "100644,$(git hash-object -w --no-filters "$f"),$name"
      names="$names $name"
    done
    # 版本清單（versions.json）：分支上每個檔現在是哪一版（git 的內容編號前 16 碼）。App 先讀這一份（一兩 KB），手上那一份版本相同就不重抓。
    # 照這次要推上去的內容算（分支上原有的＋這一輪的；被擋下來沒發佈的檔列的是分支上原本那一版），不含清單自己。
    # data 分支的檔不要帶 BOM（瀏覽器讀進來會去掉，App 算的版本就跟這裡的不同，那個檔永遠當成有換、省不到）。
    # 裡面不放時間：內容沒變，清單就跟分支上的一模一樣，下面「內容沒有變化」照樣成立。被別的排程搶先、重來一輪時也會重算
    vers=$(GIT_INDEX_FILE="$IDX" git ls-files -s | awk -F'\t' '$2 != "versions.json" && $2 ~ /^[A-Za-z0-9._-]+$/ { split($1, a, " "); printf "%s\"%s\":\"%s\"", (n++ ? "," : ""), $2, substr(a[2], 1, 16) }')
    # 檔名有空白、中文或其他字元的檔照樣發佈，但不列進清單（App 當成清單裡沒有它、照舊抓）：說一聲，免得以為有在省
    odd=$(GIT_INDEX_FILE="$IDX" git ls-files | grep -vE '^[A-Za-z0-9._-]+$' | tr '\n' ' ') || odd=""
    [ -z "$odd" ] || echo "::warning::這些檔的檔名不是英數字，不會列進版本清單（App 照舊每次重抓）：$odd"
    vblob=$(printf '{"v":1,"f":{%s}}\n' "$vers" | git hash-object -w --stdin)
    [ -n "$vblob" ] || { echo "::error::組不出版本清單，這次不發佈"; return 1; }
    GIT_INDEX_FILE="$IDX" git update-index --add --cacheinfo "100644,$vblob,versions.json"
    tree=$(GIT_INDEX_FILE="$IDX" git write-tree)
    if [ -n "$base" ] && [ "$tree" = "$(git rev-parse "$base^{tree}")" ]; then [ $bad -eq 1 ] || echo "內容沒有變化"; break; fi
    # 沒有上一個提交的新提交（分支只留這一個）；分支還在剛剛讀到的那個提交（還沒有分支時：現在也還沒有）才推得上去
    commit=$(git commit-tree "$tree" -m "$MSG")
    [ -n "$commit" ] || { echo "::error::組不出提交，這次不發佈"; return 1; } # 空的話「:data」會變成刪掉分支，一定要擋
    if git push -q --force-with-lease="refs/heads/data:$base" origin "$commit:refs/heads/data"; then echo "已推上 data 分支，這一輪的檔：$names"; break; fi
    if [ "$n" -ge "$TRIES" ]; then echo "::error::data 分支推了 $n 次都推不上去（一直有別的排程同時在發佈，或 GitHub 出狀況），這次沒發佈：$names"; return 1; fi
    echo "data 分支在這中間被別的排程更新了（或推不上去）：重新讀一次、再套上這一輪的檔案（第 $n 次）"
    sleep $((n * BACKOFF + $$ % 3)) # 多等零到兩秒：兩個排程不要每次都同時重試
  done
  rm -rf "$IDX" "$D/.msg" "$D"/* || true # 推上去了就清掉，後面再呼叫一次 --flush 不會重推
  [ $bad -eq 0 ]
}

if [ "$1" = "--flush" ]; then
  if [ -z "${DATA_STAGE:-}" ]; then echo "::error::沒有設 DATA_STAGE，不知道要發佈哪些檔"; exit 1; fi
  flush "$DATA_STAGE"; exit $?
fi

SRC="$1"; NAME="$2"; MSG="$3"
if [ ! -f "$SRC" ]; then echo "沒有要發佈的檔案"; exit 0; fi
case "$NAME" in ""|.*|*/*|versions.json) echo "::error::檔名不對：$NAME"; exit 1;; esac # 只發佈到分支最上層；「.」開頭的留給暫存資料夾自己用
for f in $RETIRED; do [ "$NAME" != "$f" ] || { echo "::error::$NAME 已經停用，不可以再放上公開的 data 分支"; exit 1; }; done

if [ -n "${DATA_STAGE:-}" ]; then
  # 先放著，等 --flush。縮太多的當場就擋（跟以前一樣讓這一步失敗、後面的步驟不做）：
  # 跟這一輪開頭用 tools/prev-data.sh 讀到的那一份比（refs/prev-data），不另外連 GitHub；推之前還會再跟分支上的比一次
  old=$(git cat-file -s "refs/prev-data:$NAME" 2>/dev/null) || old=""
  if shrunk "$NAME" "$SRC" "$old"; then exit 1; fi
  mkdir -p "$DATA_STAGE"
  cp "$SRC" "$DATA_STAGE/$NAME"
  printf '%s' "$MSG" > "$DATA_STAGE/.msg"
  echo "已暫存 $NAME"
  exit 0
fi

# 沒設 DATA_STAGE：只有這一個檔，馬上推
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
cp "$SRC" "$T/$NAME"; printf '%s' "$MSG" > "$T/.msg"
flush "$T"
