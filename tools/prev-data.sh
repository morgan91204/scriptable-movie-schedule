#!/bin/sh
# 從 data 分支拿上一份資料。用法：tools/prev-data.sh <分支上的檔名> <存到哪裡>
# 結束代碼：0 = 拿到了；0 並印「還沒有」= 分支上真的沒有這個檔（第一次建立）；1 = 讀不到分支（網路、GitHub 出狀況）。
# 「讀不到」不可以當成「還沒有」：2026-12-19 下載時 GitHub 回 404，歷年評分和簡介被當成第一次建立、從零重查，
# 七千多部的總表被只有一千部的新檔蓋掉。所以改用 git 讀（分得出「沒有這個檔」和「讀不到」），讀不到就讓這一輪失敗、不發佈。
# 同一輪只向 GitHub 拿一次（記在 refs/prev-data），後面的步驟都讀同一份。
NAME="$1"; OUT="$2"
if ! git rev-parse -q --verify refs/prev-data >/dev/null 2>&1; then
  ok=0
  for i in 1 2 3 4; do
    if git fetch -q --depth 1 origin "+refs/heads/data:refs/prev-data" 2>/dev/null; then ok=1; break; fi
    # 分支真的不存在（ls-remote 連得上、但沒有這個分支，結束代碼 2）：第一次建立
    git ls-remote --exit-code origin refs/heads/data >/dev/null 2>&1; [ $? -eq 2 ] && { echo "還沒有 data 分支：$NAME 從頭建立"; exit 0; }
    sleep $((i * 10))
  done
  [ $ok -eq 1 ] || { echo "::error::讀不到 data 分支（$NAME）：這一輪不做，免得把上一份當成沒有、從零重建"; exit 1; }
fi
if git cat-file -e "refs/prev-data:$NAME" 2>/dev/null; then
  git show "refs/prev-data:$NAME" > "$OUT" || { echo "::error::$NAME 讀不出來"; exit 1; }
else
  rm -f "$OUT"; echo "還沒有 $NAME"
fi
