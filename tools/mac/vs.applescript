-- 片刻：用一般的 Safari 開威秀各影城的介紹頁，把頁面（拿掉程式、樣式、圖片）存成 vs-<影城代號>.html，給 run.sh 上傳。
-- 開一個新視窗、讀完自己關掉；每頁之間停幾秒。被擋（Access Denied）就整個停下來，不重試。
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
	my closeWin(wid)
	return "威秀：" & got & "/" & (count of ids) & " 間"
end run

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
	return (my js(wid, "document.title")) contains "Access Denied"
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
