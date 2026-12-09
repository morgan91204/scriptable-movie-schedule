-- 片刻：用一般的 Safari 開威秀各影城的介紹頁，把頁面（拿掉程式、樣式、圖片）存成 vs-<影城代號>.html，給 run.sh 上傳。
-- 接著讀雲端讀不到的十幾間影城官網場次頁（官網對雲端回 403、406 或直接斷線），一樣原樣存成 <代號>-<第幾頁>.html。
-- 開一個新視窗、讀完自己關掉；每頁之間停幾秒。被擋（Access Denied、403）就停下那一間，不重試。
-- 最後一頁存完也多等幾秒再關視窗（頁面還在載入就關掉，Safari 有時會跳出詢問、卡住下一輪）。
on run argv
	set outDir to item 1 of argv
	tell application "Safari"
		make new document with properties {URL:"https://www.vscinemas.com.tw/theater/index.aspx"}
		set wid to id of front window
	end tell
	set ids to {}
	repeat with u in {"https://www.vscinemas.com.tw/theater/index.aspx", "https://www.vscinemas.com.tw/theater/index2.aspx"}
		my openUrl(wid, u)
		if my blocked(wid) then
			my closeWin(wid)
			return "威秀：被擋了"
		end if
		-- 威秀影城是 detail.aspx?id=N，MUVIE CINEMAS 是 detail2.aspx?id=N（記成 mN）
		set s to my js(wid, "[...new Set([...document.querySelectorAll('a[href]')].map(a=>a.href).map(h=>h.match(/theater\\/detail(2?)\\.aspx\\?id=(\\d+)/i)).filter(Boolean).map(m=>(m[1]?'m':'')+m[2]))].join(',')")
		set AppleScript's text item delimiters to ","
		repeat with i in (text items of s)
			if (i as text) is not "" and (ids does not contain (i as text)) then set end of ids to (i as text)
		end repeat
		set AppleScript's text item delimiters to ""
	end repeat
	-- MUVIE CINEMAS 台北松仁、台中 TIGER CITY：清單頁上不一定有連結，固定補上
	repeat with i in {"m23", "m12"}
		if ids does not contain (i as text) then set end of ids to (i as text)
	end repeat
	set got to 0
	repeat with i in ids
		delay 3
		if (i as text) starts with "m" then
			my openUrl(wid, "https://www.vscinemas.com.tw/theater/detail2.aspx?id=" & text 2 thru -1 of (i as text))
		else
			my openUrl(wid, "https://www.vscinemas.com.tw/theater/detail.aspx?id=" & i)
		end if
		if my blocked(wid) then exit repeat
		-- 場次表有時比頁面晚出來（MUVIE 台中）：最多再等 15 秒
		repeat 15 times
			if my js(wid, "document.querySelector('.theaterTime article, .bookList') ? 'y' : ''") is "y" then exit repeat
			delay 1
		end repeat
		-- 開頭記下網址和頁面裡的 iframe（場次表如果放在 iframe 裡，看得出要改讀哪裡）
		set h to my js(wid, "(()=>{const f=[...document.querySelectorAll('iframe')].map(e=>e.src).filter(Boolean).join(' ');const c=document.documentElement.cloneNode(true);c.querySelectorAll('script,style,noscript,svg,link,meta,iframe,img,select,header,footer').forEach(e=>e.remove());return '<!-- '+location.href+' -->'+(f?'<!-- iframe: '+f.replace(/--/g,'')+' -->':'')+c.outerHTML})()")
		if length of h > 5000 then
			my writeFile(outDir & "/vs-" & i & ".html", h)
			set got to got + 1
		end if
	end repeat
	set msg to "威秀：" & got & "/" & (count of ids) & " 間"
	-- 其他影城（只讀公開的場次頁，不登入、不碰訂票）
	-- 選日期才顯示那一天的（dates）、要翻頁的（pages）、一頁加上頁面裡的場次表連結（linked）
	repeat with x in {{"環球中華", "dates", "uch", "https://www.uch-movies.tw/time.aspx"}, ¬
		{"嘉年華", "dates", "jn", "https://www.3d-movies.tw/time.aspx"}, ¬
		{"新月豪華", "dates", "luna", "https://www.lunacinemax.com.tw/time_schedule.aspx"}, ¬
		{"美麗新", "dates", "mn", "https://www.miranewcinemas.com/Booking/Timetable"}, ¬
		{"喜樂今日", "pages", "ximen", "https://ximen.centuryasia.com.tw/ticket_online.aspx"}, ¬
		{"高雄環球", "linked", "um", "https://www.u-movie.com.tw/cinema/page.php?page_type=now&portal=cinema&ver=tw"}, ¬
		{"威尼斯", "linked", "vn", "https://www.venice-cinemas.com.tw/"}, ¬
		{"國家影視聽中心", "linked", "tfai", "https://www.tfai.org.tw/program/calendar"}, ¬
		{"全球", "linked", "ucc", "https://www.ucc-cinema.com.tw/product.html"}, ¬
		{"中壢光影", "linked", "zl", "https://www.taoyuan.arts-cinema.com/"}, ¬
		{"王牌", "linked", "ace", "https://www.acecinema.com.tw/"}, ¬
		{"三重天台", "linked", "tt", "https://www.t-movies.com.tw/"}}
		set {nm, how, code, u} to contents of x
		if how is "dates" then
			set r to my dated(wid, outDir, code, u)
		else if how is "pages" then
			set r to my paged(wid, outDir, code, u)
		else
			set r to my linked(wid, outDir, code, u)
		end if
		set msg to msg & "；" & nm & "：" & r
	end repeat
	delay 5
	my closeWin(wid)
	return msg
end run

-- 把現在這一頁（拿掉程式、樣式、圖片；留下選單，看得出有哪些日期）存成 <名稱>.html
on savePage(wid, outDir, nm)
	delay 3
	set h to my js(wid, "(()=>{const c=document.documentElement.cloneNode(true);c.querySelectorAll('script,style,noscript,svg,link,meta,iframe,img,header,footer').forEach(e=>e.remove());return '<!-- '+location.href+' -->'+c.outerHTML})()")
	if length of h > 2000 then
		my writeFile(outDir & "/" & nm & ".html", h)
		return true
	end if
	return false
end savePage

-- 選日期才會顯示那一天場次的頁：先存今天，再依序選後面的日期（最多 6 天），每選一次存一頁
on dated(wid, outDir, code, u)
	delay 3
	my openUrl(wid, u)
	if my blocked(wid) then return "被擋了"
	set n to 0
	if my savePage(wid, outDir, code & "-0") then set n to n + 1
	repeat with k from 1 to 6
		delay 3
		-- 日期選單（選項像 12/10、12月10日、2026-12-10），沒有選單就找寫著日期的連結、按鈕
		set r to my js(wid, "(()=>{const re=/\\d{1,2}\\s*[\\/月-]\\s*\\d{1,2}/;const s=[...document.querySelectorAll('select')].find(x=>x.options.length>1&&[...x.options].some(o=>re.test(o.text)));if(s){if(s.options.length<=" & k & ")return '';s.selectedIndex=" & k & ";s.dispatchEvent(new Event('change',{bubbles:true}));return 'select'}const b=[...document.querySelectorAll('a,button,li,span')].filter(e=>re.test(e.textContent.trim())&&e.textContent.trim().length<16);if(b.length>" & k & "){b[" & k & "].click();return 'click'}return ''})()")
		if r is "" then exit repeat
		delay 2
		repeat 30 times
			if my js(wid, "document.readyState") is "complete" then exit repeat
			delay 1
		end repeat
		if my blocked(wid) then exit repeat
		if my savePage(wid, outDir, code & "-" & k) then set n to n + 1
	end repeat
	return n & " 頁"
end dated

-- 要翻頁的（「第 (1) (2) (3) 頁」）：先存第 1 頁，再依序按第 2、3…頁（最多 8 頁）
on paged(wid, outDir, code, u)
	delay 3
	my openUrl(wid, u)
	if my blocked(wid) then return "被擋了"
	set n to 0
	if my savePage(wid, outDir, code & "-0") then set n to n + 1
	repeat with k from 2 to 8
		delay 3
		set r to my js(wid, "(()=>{const a=[...document.querySelectorAll('a')].find(e=>e.textContent.replace(/[\\s()（）]/g,'')==='" & k & "');if(!a)return '';a.click();return 'y'})()")
		if r is "" then exit repeat
		delay 2
		repeat 30 times
			if my js(wid, "document.readyState") is "complete" then exit repeat
			delay 1
		end repeat
		if my blocked(wid) then exit repeat
		if my savePage(wid, outDir, code & "-" & (k - 1)) then set n to n + 1
	end repeat
	return n & " 頁"
end paged

-- 先存首頁（<代號>-0），再開首頁上看起來是場次表的連結（同一個網站、網址或文字有 time、session、場次、時刻），最多 3 頁
on linked(wid, outDir, nm, u)
	delay 3
	my openUrl(wid, u)
	if my blocked(wid) then return "被擋了"
	set n to 0
	if my savePage(wid, outDir, nm & "-0") then set n to n + 1
	set s to my js(wid, "[...new Set([...document.querySelectorAll('a[href]')].filter(a=>a.host===location.host&&(/time|session|showtime/i.test(a.href)||/場次|時刻/.test(a.textContent))).map(a=>a.href.split('#')[0]).filter(h=>h!==location.href))].slice(0,3).join(' ')")
	set AppleScript's text item delimiters to " "
	set links to text items of s
	set AppleScript's text item delimiters to ""
	set k to 0
	repeat with l in links
		if (l as text) is not "" then
			set k to k + 1
			delay 3
			my openUrl(wid, l as text)
			if my blocked(wid) then exit repeat
			if my savePage(wid, outDir, nm & "-" & k) then set n to n + 1
		end if
	end repeat
	return n & " 頁"
end linked

on openUrl(wid, u)
	tell application "Safari" to set URL of current tab of window id wid to u
	delay 2
	repeat 30 times
		if my js(wid, "document.readyState") is "complete" then exit repeat
		delay 1
	end repeat
	delay 2
end openUrl

on js(wid, code)
	try
		tell application "Safari" to return (do JavaScript code in current tab of window id wid) as text
	on error
		return ""
	end try
end js

on blocked(wid)
	set t to my js(wid, "document.title")
	return t contains "Access Denied" or t starts with "403"
end blocked

on closeWin(wid)
	try
		tell application "Safari" to close window id wid
	end try
end closeWin

on writeFile(p, s)
	set f to open for access (POSIX file p) with write permission
	set eof of f to 0
	write s to f as «class utf8»
	close access f
end writeFile
