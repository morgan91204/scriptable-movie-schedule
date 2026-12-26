#!/bin/zsh
# 片刻：從這台 Mac（住家網路）讀秀泰、新光、威秀、樂聲，和雲端讀不到的十幾間影城官網（環球中華、嘉年華、新月、美麗新、喜樂今日、高雄環球、威尼斯、國家影視聽中心、全球、中壢光影、王牌、三重天台）的公開場次頁，原樣（gzip）傳到片刻的伺服器，由資料流程解析（tools/mac.mjs）。
# 由 launchd 叫：登入後馬上一次、之後每小時一次（~/Library/LaunchAgents/tw.pianke.mac.plist），半夜也讀。
# 只讀公開的場次頁，不登入、不碰訂票；秀泰、新光用 curl，威秀和其他幾間用一般的 Safari（vs.applescript）。
# 不用人顧：每次各自獨立（這次失敗下次照跑）、連線中斷、逾時自動重試（被擋就停，不重試）、Safari 卡住 20 分鐘就強制結束、不會兩次疊在一起跑、
# 每天從程式庫更新一次這兩支程式（下載不完整就留舊的）。
set -u
DIR="$HOME/pianke-mac"; D="$DIR/out"; LOG="$DIR/log.txt"; LOCK="$DIR/lock"
SRC="${PIANKE_SRC:-https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/main/tools/mac}"
API="${PIANKE_API:-https://app.twmovietime.workers.dev/api/mac}"
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"
log() { echo "$(date '+%m/%d %H:%M') $*" >> "$LOG"; }
mkdir -p "$D"
# 整天都讀（2026-12 起半夜也讀，使用者同意的）
rm -f "$DIR/first"

# 不要兩次疊在一起跑；上一次留下的鎖超過 70 分鐘（當機、斷電）就當作沒有
if ! mkdir "$LOCK" 2>/dev/null; then
  if [ -n "$(find "$LOCK" -maxdepth 0 -mmin +70 2>/dev/null)" ]; then rm -rf "$LOCK"; mkdir "$LOCK" 2>/dev/null || exit 0
  else log "上一輪還在跑，這次跳過"; exit 0; fi
fi
# 被中途停掉（launchctl kickstart -k、關機）也要把鎖拿掉
trap 'rm -rf "$LOCK"' EXIT
trap 'rm -rf "$LOCK"; exit 1' INT TERM HUP

# 每天更新一次程式（只換掉下載完整、開頭對得上的檔案）
STAMP="$DIR/updated"
if [ -z "$(find "$STAMP" -mtime -1 2>/dev/null)" ]; then
  for f in run.sh vs.applescript; do
    if curl -fsSL --retry 3 --retry-delay 5 -m 60 "$SRC/$f" -o "$DIR/$f.new" && grep -q "片刻" "$DIR/$f.new" && [ "$(wc -c < "$DIR/$f.new")" -gt 500 ]; then
      if ! cmp -s "$DIR/$f.new" "$DIR/$f"; then mv "$DIR/$f.new" "$DIR/$f"; chmod +x "$DIR/run.sh"; log "更新了 $f"; fi
    fi
    rm -f "$DIR/$f.new"
  done
  touch "$STAMP"
fi

KEY=$(cat "$DIR/key" 2>/dev/null)
[ -n "$KEY" ] || { log "找不到金鑰檔 ~/pianke-mac/key"; exit 1; }
rm -f "$D"/*(N)
up() { gzip -c "$2" | curl -s --retry 3 --retry-delay 10 --retry-all-errors -m 120 -X PUT -H "authorization: Bearer $KEY" -H "content-type: application/octet-stream" --data-binary @- "$API/put/$1" -o /dev/null -w "%{http_code}"; }
# 讀官網：連線中斷、逾時才重試（最多 3 次）；官網回了錯誤（curl 的 22：403、429、5xx…）就當作被擋，馬上停、下一輪再試。GE = 這次的 curl 錯誤代碼
GE=0
get() { local n
  for n in 0 1 2 3; do
    [ "$n" = 0 ] || sleep 10
    curl -sf -m 90 -A "$UA" -H "Accept-Language: zh-TW,zh;q=0.9" "$@"; GE=$?
    case "$GE" in 0) return 0 ;; 22) return 1 ;; esac
  done
  return 1; }
size() { wc -c < "$1" | tr -d ' '; }
out=()

# 秀泰：官網開站時讀的那一份公開資料（一個請求就有全部影城、所有日期）
if get -H "Accept: application/json" "https://capi.showtimes.com.tw/4/app/bootstrap" -o "$D/st.json" && [ "$(size "$D/st.json")" -gt 100000 ]; then
  out+=("秀泰:$(up st "$D/st.json")")
else out+=("秀泰:讀不到(curl $GE)"); fi

# 新光：一間影城一頁；被擋就停，後面幾間也不讀
for c in 1001 1002 1003 1004 1005; do
  sleep 3
  if get "https://www.skcinemas.com/Sessions/Sessions?cinemaId=$c" -o "$D/sk-$c.html" && [ "$(size "$D/sk-$c.html")" -gt 20000 ]; then
    out+=("新光$c:$(up "sk-$c" "$D/sk-$c.html")")
  else out+=("新光$c:讀不到(curl $GE)"); [ "$GE" != 22 ] || break; fi
done

# 樂聲：官網只接受台灣的連線。場次頁一頁，加上每部片的介紹頁（片長、分級），最多 30 部
if get "https://www.luxcinema.com.tw/web/2020.php?type=ShowTimes" -o "$D/lux-0.html" && [ "$(size "$D/lux-0.html")" -gt 3000 ] && ! grep -q "僅限台灣地區" "$D/lux-0.html"; then
  r=$(up lux-0 "$D/lux-0.html"); k=0
  for id in $(grep -o 'film_id=[0-9]*' "$D/lux-0.html" | cut -d= -f2 | sort -u | head -30); do
    sleep 2
    get "https://www.luxcinema.com.tw/web/2020-movie_item.php?film_id=$id" -o "$D/lux-$id.html" && [ "$(up "lux-$id" "$D/lux-$id.html")" = "200" ] && k=$((k+1))
    [ "$GE" != 22 ] || break # 被擋就停
  done
  out+=("樂聲:$r,${k}部")
else out+=("樂聲:讀不到(curl $GE)"); fi

# 喜樂今日、中壢光影：官網的 HTTPS 憑證有問題（Safari 跳「此連線並非私人連線」、無人看管時點不過去）。
# 站長同意（2026-12）這兩間不檢查憑證（curl -k）讀公開的場次頁：只讀、不登入、不送任何資料。開頭記下網址（跟 Safari 存的一樣）
# 連不上就放棄（等 30 秒、只重試一次），下一輪再試；跟著轉址走（中壢光影的首頁是轉址頁）；讀不到時記下 curl 的錯誤代碼（KE），連上了但內容太短記「太短:大小」
KE=""
kget() { local u="$1" f="$2" e; { echo "<!-- $u -->"; curl -skfL --max-redirs 3 --retry 1 --retry-delay 5 -m 30 -A "$UA" -H "Accept-Language: zh-TW,zh;q=0.9" "$u"; } > "$f"; e=$?
  KE="$e"; [ "$e" = 0 ] || return 1
  [ "$(size "$f")" -gt "${3:-2000}" ] || { KE="0,太短:$(size "$f")B,$(grep -oiE '(location|refresh|href)[^>]{0,80}' "$f" | head -1 | tr -d ' "'"'"'<>' | cut -c1-80)"; return 1; }; }
XM="https://ximen.centuryasia.com.tw"
if kget "$XM/ticket_online.aspx" "$D/ximen-0.html"; then
  r=$(up ximen-0 "$D/ximen-0.html"); k=0; j=0
  # 場次表分好幾頁（?page=1、?page=2…，網址寫在頁面上），最多 4 頁
  for p in $(grep -oE 'ticket_online\.aspx\?page=[0-9]+' "$D/ximen-0.html" | cut -d= -f2 | sort -un | grep -v '^0$' | head -4); do
    sleep 3
    if kget "$XM/ticket_online.aspx?page=$p" "$D/ximen-$p.html"; then up "ximen-$p" "$D/ximen-$p.html" >/dev/null; k=$((k+1)); else rm -f "$D/ximen-$p.html"; fi
  done
  # 每部片只附第一個放映日的時間，其他日期是網頁上點日期才向官網要（Ajax/ProgramMovieTime.ashx，送日期和片的代號，拿回那天的時間）。
  # 站長同意（2026-12-10）照網頁點日期時一樣的方式要：一次一個、間隔 1 秒，一輪最多 150 個；全部寫進 ximen-9（一段 <pre> 一個日期），資料流程再解析
  f9="$D/ximen-9.html"; : > "$f9"; pid=""; first=0
  for l in $(cat "$D"/ximen-[0-4].html(N) | grep -oE '<ul id="UserSelectDate[0-9]+" pid="[0-9]+"|class="tdd_d"[^>]*value="[0-9]{4}/[0-9]{2}/[0-9]{2}"' | sed -E 's/.*pid="([0-9]+)".*/P\1/; s/.*value="([0-9/]+)".*/D\1/'); do
    case "$l" in
      P*) pid="${l#P}"; first=1 ;;
      D*) if [ "$first" = 1 ]; then first=0; continue; fi # 第一個日期頁面上已經有
          [ -n "$pid" ] && [ "$j" -lt 150 ] || continue
          sleep 1; j=$((j+1))
          js=$(curl -sk -m 20 -A "$UA" -H "Accept-Language: zh-TW,zh;q=0.9" -H "X-Requested-With: XMLHttpRequest" -e "$XM/ticket_online.aspx" \
            --data-urlencode "Date=${l#D}" --data-urlencode "ProgramID=$pid" "$XM/Ajax/ProgramMovieTime.ashx")
          case "$js" in \[*) print -r -- "<pre class=\"pk-x\" data-pid=\"$pid\" data-d=\"${l#D}\">${js//</&lt;}</pre>" >> "$f9" ;; esac ;;
    esac
  done
  n9=$(grep -c 'class="pk-x"' "$f9")
  if [ "$n9" -gt 0 ]; then up ximen-9 "$f9" >/dev/null; else rm -f "$f9"; fi
  out+=("喜樂今日:$r,${k}頁,其他日期${n9}/${j}")
else rm -f "$D/ximen-0.html"; out+=("喜樂今日:讀不到(curl $KE)"); fi
sleep 3
ZL="https://www.taoyuan.arts-cinema.com"
# 首頁（/）只是一行「轉到 index.html」，直接讀 index.html
if kget "$ZL/index.html" "$D/zl-0.html"; then
  r=$(up zl-0 "$D/zl-0.html"); k=0
  # 首頁裡同一個網站、看起來是場次表的連結（姊妹館桃園光影的場次表叫 Event_table），最多 5 頁；相對網址補成完整的
  for l in $(grep -oiE 'href="[^"#]*(time|session|show|schedule|movie|film|event|program|calendar|table)[^"#]*"' "$D/zl-0.html" | sed -E 's/^href="//; s/"$//; s/&amp;/\&/g' | sed -E "s#^/#$ZL/#; s#^\./#$ZL/#" | sed -E "/^https?:/! s#^#$ZL/#" | grep -E '^https://www\.taoyuan\.arts-cinema\.com/' | sort -u | head -5); do
    sleep 3; k=$((k+1))
    if kget "$l" "$D/zl-$k.html"; then up "zl-$k" "$D/zl-$k.html" >/dev/null; else rm -f "$D/zl-$k.html"; fi
  done
  out+=("中壢光影:$r,${k}頁")
elif [ "${KE#0,太短}" != "$KE" ] && [ -s "$D/zl-0.html" ]; then
  # 讀得到但太短（2026-12-10 是一頁「維護中」的公告）：照樣傳上去，mac-peek 才看得到公告寫什麼
  up zl-0 "$D/zl-0.html" >/dev/null; out+=("中壢光影:讀不到(curl $KE),已存短頁")
else rm -f "$D/zl-0.html"; out+=("中壢光影:讀不到(curl $KE)"); fi
# 中壢光影官網停用（2026-12 公告：資安疑慮，重新架站），每月片單改公告在 Facebook 和 ACCUPASS 活動通：讀活動通上它的主辦單位頁（公開、一般 curl、會檢查憑證）
sleep 3
ACC="https://www.accupass.com/organizer/detail/2003141229327628354620"
if { echo "<!-- $ACC -->"; curl -sfL --max-redirs 3 -m 30 -A "$UA" -H "Accept-Language: zh-TW,zh;q=0.9" "$ACC"; } > "$D/zl-acc.html" && [ "$(size "$D/zl-acc.html")" -gt 2000 ]; then
  out+=("中壢光影活動通:$(up zl-acc "$D/zl-acc.html")")
else out+=("中壢光影活動通:讀不到($(size "$D/zl-acc.html")B)"); rm -f "$D/zl-acc.html"; fi

# 讀之前先確認 Safari 真的開著、會回應（2026-12-22 起連續兩天多，每一輪都是「應用程式不在執行中」-600）：沒有就強制關掉、重新打開，最多試 3 次。
# 三次都不行還是照舊往下跑（下面會記下錯誤）；紀錄寫明卡在哪一步
SFE=""
# 問 Safari 有沒有回應：最多等 15 秒，時間到直接結束（跳出「想要控制 Safari」的詢問時 osascript 會一直等，它自己的 timeout 管不到）
safari_ask() { local p i
  rm -f "$DIR/ask.rc" "$DIR/ask.txt"
  { ${PIANKE_OSA:-osascript} -e 'tell application "Safari" to count windows' > "$DIR/ask.txt" 2>&1; echo $? > "$DIR/ask.rc"; } &
  p=$!
  for i in {1..15}; do [ -s "$DIR/ask.rc" ] && break; sleep 1; done
  if [ ! -s "$DIR/ask.rc" ]; then pkill -9 -P $p 2>/dev/null; kill -9 $p 2>/dev/null; SFE="Safari開著但15秒沒回應，可能有詢問視窗要按允許"; return 1; fi
  [ "$(cat "$DIR/ask.rc")" = 0 ] && return 0
  SFE="$(head -c 300 "$DIR/ask.txt" | tr '\n' ' ')"; return 1; }
safari_up() { local n i e
  for n in 1 2 3; do
    e=$(open -g -a Safari 2>&1) || e="open:${e:0:120}"
    for i in {1..10}; do pgrep -x Safari >/dev/null && break; sleep 1; done
    if pgrep -x Safari >/dev/null; then sleep 2; safari_ask && { SFN=$n; return 0; }
    else SFE="沒有開起來 $e"; fi
    [ "$n" = 3 ] || { pkill -9 -x Safari 2>/dev/null; sleep 5; }
  done
  return 1; }
if safari_up; then [ "$SFN" = 1 ] || out+=("Safari第${SFN}次才打開"); else out+=("Safari打不開(試3次:${SFE})"); fi

# 威秀和其他幾間：curl 會被擋，用 Safari 開。40 分鐘還沒結束就當作卡住（美麗新要一部一部點日期、威尼斯幾十頁，平常就要將近 20 分鐘）：結束這次、把 Safari 關掉（下次重開）
# 結束代碼另外記在檔案裡：等它結束時 zsh 的 wait 拿不到已經結束的背景程式的代碼（2026-12-19：程式出錯了卻沒有重開 Safari）
rm -f "$DIR/vs.rc"
{ ${PIANKE_OSA:-osascript} "$DIR/vs.applescript" "$D" >> "$LOG" 2>&1; echo $? > "$DIR/vs.rc"; } &
P=$!
for i in {1..${PIANKE_VS_WAIT:-2400}}; do kill -0 $P 2>/dev/null || break; sleep 1; done
if kill -0 $P 2>/dev/null; then
  pkill -P $P 2>/dev/null; kill $P 2>/dev/null; sleep 2; pkill -9 -P $P 2>/dev/null; kill -9 $P 2>/dev/null
  osascript -e 'tell application "Safari" to quit' >/dev/null 2>&1 & sleep 15
  pgrep -x Safari >/dev/null && pkill -9 -x Safari
  out+=("威秀:卡住，已重開Safari")
fi
wait $P 2>/dev/null
rc=$(cat "$DIR/vs.rc" 2>/dev/null); rc=${rc:-0}
# 程式自己出錯停掉（Safari 不聽使喚）：視窗沒關到，把 Safari 關掉，下一輪從乾淨的開始（2026-12-18：同一個壞視窗連續卡了好幾輪）
if [ "$rc" -ne 0 ]; then
  osascript -e 'tell application "Safari" to quit' >/dev/null 2>&1 & sleep 15
  pgrep -x Safari >/dev/null && pkill -9 -x Safari
  out+=("Safari出錯($rc)，已重開")
fi
# 只在 Facebook 粉絲專頁貼場次圖的戲院（員林影城）：讀 FetchRSS 做好的 feed（站長同意的，2026-12-10），不開 Facebook、不登入。
# feed 網址是站長帳號的，不放進公開的程式：寫在 ~/pianke-mac/fbfeeds，一行一間「代號 網址」。
# 記下最新幾則貼文的大圖網址和文字，存成跟以前一樣的 <代號>-0.html（<pre id="fb">JSON</pre>），資料流程（tools/fbsched.mjs）照舊讀圖。
if [ -s "$DIR/fbfeeds" ]; then
  while read -r code url; do
    [ -z "$code" ] || [ "${code[1]}" = "#" ] && continue
    rm -f "$D/$code-diag.html"
    if curl -sfL --max-redirs 3 -m 30 -A "$UA" "$url" -o "$D/$code-feed.xml" && [ "$(size "$D/$code-feed.xml")" -gt 200 ]; then
      k=$(/usr/bin/python3 - "$D/$code-feed.xml" "$D/$code-0.html" "$url" "$D/$code-diag.html" <<'PY'
import sys, re, json, html
src, out, url, diag = sys.argv[1:5]
x = open(src, encoding="utf-8", errors="replace").read()
blocks = re.findall(r"<(?:item|entry)\b[\s\S]*?</(?:item|entry)>", x)
imgs = []
for b in blocks[:8]:
    t = re.sub(r"<!\[CDATA\[|\]\]>", "", b)
    t = html.unescape(t)
    txt = re.sub(r"<[^>]+>", " ", re.sub(r"<(title|link|guid|pubDate|updated|id)[^>]*>[\s\S]*?</\1>", " ", t))
    txt = re.sub(r"\s+", " ", txt).strip()[:300]
    urls = re.findall(r"<img[^>]+src=[\"']([^\"']+)", t) + re.findall(r"<(?:media:content|enclosure)[^>]+url=[\"']([^\"']+)", t)
    for u in urls:
        u = html.unescape(u)
        if u.startswith("http") and u not in [i["src"] for i in imgs]:
            imgs.append({"src": u, "alt": txt})
imgs = imgs[:8]
if not imgs:
    # 一張圖都沒有：留一份看得出格式的開頭（拿掉 feed 自己的網址），傳上去給資料流程和 mac-peek 看
    y = x.replace(url, "[feed]")
    y = re.sub(r"https?://(?:www\.)?fetchrss\.com\S*?(?=[\"'<\s])", "[fetchrss]", y)
    tags = {}
    for t in re.findall(r"<([a-zA-Z][\w:]*)", y): tags[t] = tags.get(t, 0) + 1
    o = {"title": f"FetchRSS feed：{len(blocks)} 則", "href": "", "imgs": 0, "big": [], "text": f"標籤 {json.dumps(tags, ensure_ascii=False)} ｜ " + y[:2500]}
    open(diag, "w", encoding="utf-8").write("<!-- FetchRSS feed 診斷 --><pre id=diag>" + json.dumps(o, ensure_ascii=False).replace("<", "\\u003c") + "</pre>")
open(out, "w", encoding="utf-8").write("<!-- FetchRSS feed（網址不公開） -->" + '<pre id="fb">' + json.dumps(imgs, ensure_ascii=False).replace("<", "\\u003c") + "</pre>")
print(len(imgs))
PY
)
      [ "${k:-0}" -gt 0 ] || rm -f "$D/$code-0.html"
      out+=("FB:$code,${k:-0}張")
    else out+=("FB:$code,讀不到feed"); fi
    rm -f "$D/$code-feed.xml"
  done < "$DIR/fbfeeds"
fi
n=0; m=0; bad=0
for f in "$D"/vs-*.html(N); do
  r=$(up "${f:t:r}" "$f"); if [ "$r" = "200" ]; then n=$((n+1)); else bad=$((bad+1)); fi
done
for f in "$D"/(uch|jn|luna|mn|um|vn|tfai|ucc|ace|tt|es|yl|vsi|vsx)-*.html(N); do # 喜樂今日、中壢光影上面已經傳了
  r=$(up "${f:t:r}" "$f"); if [ "$r" = "200" ]; then m=$((m+1)); else bad=$((bad+1)); fi
done
out+=("威秀:${n}間" "其他影城:${m}頁")
[ $bad -gt 0 ] && out+=("上傳失敗:${bad}")
log "${out[*]}"
tail -n 300 "$LOG" > "$LOG.tmp" && mv "$LOG.tmp" "$LOG"
# log 最後 80 行也傳上去（資料流程印出來，不用站長貼終端機就能查哪一間沒讀到）
tail -n 80 "$LOG" > "$D/log.txt" && up log "$D/log.txt" >/dev/null
exit 0
