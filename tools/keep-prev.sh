#!/bin/sh
# 執行一個產生資料檔的步驟；失敗時沿用上一份，讓後面的步驟照常做、照常發佈，最後再用 --check 讓整輪顯示失敗（排程落後的通知照這個判斷）。
#   tools/keep-prev.sh <名稱> <上一份>:<這一份> [<上一份>:<這一份> …] -- <指令…>   一律回 0，失敗的名稱記在 $RUNNER_TEMP/kept-prev
#   tools/keep-prev.sh --check                                                    有記到就回 1
# 2027-01-02 以前：場次通連不上時，查資料那一步出錯，後面讀到的官網場次、影展也全部沒發佈。
# 失敗前已經完整寫好的檔（讀得出來的 JSON）留著用；沒寫、寫到一半的才換成上一份。測試 test/keep-prev.mjs
MARK="${RUNNER_TEMP:?}/kept-prev"
if [ "$1" = "--check" ]; then
  [ -s "$MARK" ] || { echo "每一步都有讀到"; exit 0; }
  echo "::error::這一輪有沒讀到、沿用上一份的：$(tr '\n' ' ' < "$MARK")（其他資料照常發佈）"; exit 1
fi
NAME="$1"; shift
PAIRS=""
while [ $# -gt 0 ] && [ "$1" != "--" ]; do PAIRS="$PAIRS$1
"; shift; done
[ "$1" = "--" ] && shift
[ $# -gt 0 ] || { echo "::error::keep-prev.sh 沒有要執行的指令"; exit 1; }
"$@" && exit 0
echo "$NAME" >> "$MARK"
echo "::error::$NAME 這次失敗，沿用上一份，後面照常做"
printf '%s' "$PAIRS" | while IFS= read -r p; do
  OLD="${p%%:*}"; NEW="${p#*:}"
  node -e 'JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))' "$NEW" 2>/dev/null && continue
  rm -f "$NEW"
  if [ -s "$OLD" ]; then cp "$OLD" "$NEW"; else echo "$(basename "$NEW") 沒有上一份"; fi
done
exit 0
