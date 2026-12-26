-- 片刻：用一般的 Safari 開威秀各影城的介紹頁，把頁面（拿掉程式、樣式、圖片）存成 vs-<影城代號>.html，給 run.sh 上傳。
-- 接著讀雲端讀不到的十幾間影城官網場次頁（官網對雲端回 403、406 或直接斷線），一樣原樣存成 <代號>-<第幾頁>.html。
-- 開一個新視窗、讀完自己關掉；每頁之間停幾秒。被擋（Access Denied、403）就停下那一間，不重試。
-- 最後一頁存完也多等幾秒再關視窗（頁面還在載入就關掉，Safari 有時會跳出詢問、卡住下一輪）。
on run argv
	set outDir to item 1 of argv
	set wid to my newWin("https://www.vscinemas.com.tw/theater/index.aspx")
	set ids to {}
	set vsBlocked to false
	repeat with uRef in {"https://www.vscinemas.com.tw/theater/index.aspx", "https://www.vscinemas.com.tw/theater/index2.aspx"}
		set u to uRef as text
		-- 視窗不聽使喚（2026-12-18：設不了網址，整輪連其他影城都沒讀到）：關掉、開一個新的再試一次
		if not my openUrl(wid, u) then
			my closeWin(wid)
			set wid to my newWin(u)
			my waitReady(wid)
		end if
		if my blocked(wid) then
			set vsBlocked to true
			exit repeat
		end if
		-- 威秀影城是 detail.aspx?id=N，MUVIE CINEMAS 是 detail2.aspx?id=N（記成 mN）
		set s to my js(wid, "[...new Set([...document.querySelectorAll('a[href]')].map(a=>a.href).map(h=>h.match(/theater\\/detail(2?)\\.aspx\\?id=(\\d+)/i)).filter(Boolean).map(m=>(m[1]?'m':'')+m[2]))].join(',')")
		-- 清單頁上一間都找不到：留一份診斷（標題、網址、頁面開頭的文字），查得出官網回了什麼
		if s is "" and (count of ids) is 0 then my diag(wid, outDir, "vsi")
		set AppleScript's text item delimiters to ","
		repeat with i in (text items of s)
			if (i as text) is not "" and (ids does not contain (i as text)) then set end of ids to (i as text)
		end repeat
		set AppleScript's text item delimiters to ""
	end repeat
	set got to 0
	set tried to 0
	if not vsBlocked then
		-- 清單頁讀不到影城連結時（2026-12-18 只剩固定補的兩間），照已知的影城代號讀；官網新開的影城清單頁正常時會自己加進來
		if (count of ids) < 10 then
			repeat with i in {"1", "2", "4", "5", "7", "9", "10", "11", "15", "16", "18", "20", "21", "22", "25", "26", "28", "29", "31", "34"}
				if ids does not contain (i as text) then set end of ids to (i as text)
			end repeat
		end if
		-- MUVIE CINEMAS 台北松仁、台中 TIGER CITY：清單頁上不一定有連結，固定補上
		-- 排在最前面：前幾間都沒讀到就停的時候，這兩間已經試過了
		set mIds to {}
		repeat with i in {"m23", "m12"}
			if ids does not contain (i as text) then set end of mIds to (i as text)
		end repeat
		set ids to mIds & ids
		set diagDone to false
		repeat with iRef in ids
			set i to iRef as text
			-- 前 4 間都沒讀到：官網這一輪不對勁，不一間一間硬試，下一輪再來
			if tried ≥ 4 and got is 0 then exit repeat
			set tried to tried + 1
			delay 3
			if i starts with "m" then
				set pageUrl to "https://www.vscinemas.com.tw/theater/detail2.aspx?id=" & text 2 thru -1 of i
			else
				set pageUrl to "https://www.vscinemas.com.tw/theater/detail.aspx?id=" & i
			end if
			if not my openUrl(wid, pageUrl) then
				my closeWin(wid)
				set wid to my newWin(pageUrl)
				my waitReady(wid)
			end if
			if my blocked(wid) then
				set vsBlocked to true
				exit repeat
			end if
			-- 場次表有時比頁面晚出來（MUVIE 台中）：最多再等 15 秒
			repeat 15 times
				if my js(wid, "document.querySelector('.theaterTime article, .bookList') ? 'y' : ''") is "y" then exit repeat
				delay 1
			end repeat
			-- 開頭記下網址和頁面裡的 iframe（場次表如果放在 iframe 裡，看得出要改讀哪裡）
			set h to my js(wid, "(()=>{const f=[...document.querySelectorAll('iframe')].map(e=>e.src).filter(Boolean).join(' ');const c=document.documentElement.cloneNode(true);c.querySelectorAll('script,style,noscript,svg,link,meta,iframe,img,select,header,footer').forEach(e=>e.remove());return '<!-- '+location.href+' -->'+(f?'<!-- iframe: '+f.replace(/--/g,'')+' -->':'')+c.outerHTML})()")
			-- 存之前再確認一次是這一間的頁面（網址的 id 對得上）
			set want to "id=" & i
			if i starts with "m" then set want to "detail2.aspx?id=" & text 2 thru -1 of i
			if length of h > 5000 and (my js(wid, "location.href")) ends with want then
				my writeFile(outDir & "/vs-" & i & ".html", h)
				set got to got + 1
			else if not diagDone then
				-- 第一間沒存到的留一份診斷
				my diag(wid, outDir, "vsx")
				set diagDone to true
			end if
		end repeat
	end if
	if vsBlocked then
		set msg to "威秀：被擋了（存到 " & got & " 間）"
	else
		set msg to "威秀：" & got & "/" & (count of ids) & " 間"
	end if
	-- 視窗不見了（被關掉、Safari 重開）：開一個新的給後面的影城用
	if not my alive(wid) then set wid to my newWin("about:blank")
	-- 其他影城（只讀公開的場次頁，不登入、不碰訂票）
	-- 選日期才顯示那一天的（dates）、要翻頁的（pages）、一頁加上頁面裡的場次表連結（linked）
	repeat with x in {{"環球中華", "dates", "uch", "https://www.uch-movies.tw/time.aspx"}, ¬
		{"嘉年華", "dates", "jn", "https://www.3d-movies.tw/time.aspx"}, ¬
		{"新月豪華", "one", "luna", "https://www.lunacinemax.com.tw/time_schedule.aspx"}, ¬
		{"美麗新", "mn", "mn", "https://www.miranewcinemas.com/Booking/Timetable"}, ¬
		{"高雄環球", "byday", "um", "https://www.u-movie.com.tw/cinema/page.php?page_type=now&portal=cinema&ver=tw&today={d}"}, ¬
		{"威尼斯", "vn", "vn", "https://www.venice-cinemas.com.tw/showtime.php"}, ¬
		{"國家影視聽中心", "tfai", "tfai", "https://www.tfai.org.tw/program/calendar"}, ¬
		{"全球", "linked", "ucc", "https://www.ucc-cinema.com.tw/product.html"}, ¬
		{"王牌", "linked", "ace", "https://www.acecinema.com.tw/"}, ¬
		{"三重天台", "linked", "tt", "https://www.t-movies.com.tw/"}, ¬
		{"誠品電影院", "wait", "es", "https://meet.eslite.com/tw/tc/gallery/movieschedule/201803020001"}}
		-- 員林影城（只在 Facebook 貼場次圖）：不開 Facebook 了，改由 run.sh 讀 FetchRSS 的 feed（fbPage 留著備用）
		set {nm, how, code, u} to contents of x
		-- 視窗中途不見了（2026-12-19：高雄環球讀到一半之後，後面幾間全部 0 頁）：開一個新的再讀這一間
		if not my alive(wid) then set wid to my newWin("about:blank")
		if how is "dates" then
			set r to my dated(wid, outDir, code, u)
		else if how is "one" then
			set r to my onePage(wid, outDir, code, u)
		else if how is "byday" then
			set r to my byDay(wid, outDir, code, u)
		else if how is "mn" then
			set r to my miranew(wid, outDir, code, u)
		else if how is "vn" then
			set r to my venice(wid, outDir, code, u)
		else if how is "pages" then
			set r to my paged(wid, outDir, code, u)
		else if how is "tfai" then
			set r to my tfaiCal(wid, outDir, code, u)
		else if how is "wait" then
			set r to my waitPage(wid, outDir, code, u)
		else if how is "fb" then
			set r to my fbPage(wid, outDir, code, u)
		else
			set r to my linked(wid, outDir, code, u)
		end if
		-- 一頁都沒存到（或粉絲專頁沒有圖）：留一份診斷（網址、標題、頁面開頭的文字、圖片大小），查得出卡在哪
		set rt to r as text
		if rt starts with "0 " or rt is "沒有圖" then my diag(wid, outDir, code)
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

-- 選日期才會顯示那一天場次的頁：先存今天，再依序選後面的日期（最多 10 天），每選一次存一頁
-- （環球中華、嘉年華的選單第一項是「請選擇觀看日期」、日期寫成 2026.12.10，選了之後整頁重新載入）
on dated(wid, outDir, code, u)
	delay 3
	my openUrl(wid, u)
	if my blocked(wid) then return "被擋了"
	set n to 0
	if my savePage(wid, outDir, code & "-0") then set n to n + 1
	repeat with k from 1 to 10
		delay 3
		-- 日期選單（選項像 12/10、12月10日、2026-12-10），沒有選單就找寫著日期的連結、按鈕
		set r to my js(wid, "(()=>{const re=/\\d{1,2}\\s*[\\/月.-]\\s*\\d{1,2}/;const s=[...document.querySelectorAll('select')].find(x=>x.options.length>1&&[...x.options].some(o=>re.test(o.text)));if(s){if(s.options.length<=" & k & ")return '';s.selectedIndex=" & k & ";s.dispatchEvent(new Event('change',{bubbles:true}));return 'select'}const b=[...document.querySelectorAll('a,button,li,span')].filter(e=>re.test(e.textContent.trim())&&e.textContent.trim().length<16);if(b.length>" & k & "){b[" & k & "].click();return 'click'}return ''})()")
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

-- 一頁就有每一天的（新月豪華：各廳播映場次）
on onePage(wid, outDir, code, u)
	delay 3
	my openUrl(wid, u)
	if my blocked(wid) then return "被擋了"
	if my savePage(wid, outDir, code & "-0") then return "1 頁"
	return "0 頁"
end onePage

-- 誠品電影院：官網會先跳一頁 Cloudflare 的檢查，一般 Safari 等幾秒就自己換成場次頁（2026-12-26 站長同意試）。
-- 只等（最多 30 秒）：不點、不勾、不重新整理。等不到場次表就當作被擋，這一輪停，資料流程改用開眼
on waitPage(wid, outDir, code, u)
	delay 3
	my openUrl(wid, u)
	repeat 15 times
		if my js(wid, "document.querySelector('.box .intro') && document.querySelector('.time-swiper') ? 'y' : ''") is "y" then
			if my savePage(wid, outDir, code & "-0") then return "1 頁"
			return "0 頁"
		end if
		delay 2
	end repeat
	my diag(wid, outDir, code)
	return "被擋了"
end waitPage

-- Facebook 粉絲專頁（員林影城只在這裡貼場次圖；2026-12 使用者同意試）：不登入、只開一次、往下捲兩次，
-- 記下貼文裡的大圖網址和說明文字，存成 <代號>-0.html（裡面是 JSON）。Safari 登入了 Facebook、或跳到登入頁就不讀。
on fbPage(wid, outDir, code, u)
	delay 3
	my openUrl(wid, u)
	if my blocked(wid) then return "被擋了"
	if my js(wid, "/\\/(login|checkpoint)/.test(location.pathname)?'y':''") is "y" then return "要登入，不讀"
	-- 沒登入的頁面會有登入欄位或登入連結；沒有就是 Safari 登入了 Facebook：不用登入的身分讀
	if my js(wid, "document.querySelector('input[name=email], a[href*=\"/login\"]')?'y':''") is not "y" then return "Safari 登入了 Facebook，不讀"
	set h to my fbImgs(wid, 400)
	if h contains "fbcdn" or h contains "scontent" then
		my writeFile(outDir & "/" & code & "-0.html", h)
		return "1 頁"
	end if
	-- 沒登入看不到專頁（員林：「目前無法查看此內容」）：改開 Facebook 給網站嵌入用的粉絲專頁外掛（公開、不用登入的時間軸）
	delay 3
	my openUrl(wid, "https://www.facebook.com/plugins/page.php?href=" & my enc(wid, u) & "&tabs=timeline&width=500&height=3000&small_header=true&hide_cover=true")
	if my blocked(wid) then return "被擋了"
	if my js(wid, "/\\/(login|checkpoint)/.test(location.pathname)?'y':''") is "y" then return "外掛要登入，不讀"
	set h to my fbImgs(wid, 200)
	if h contains "fbcdn" or h contains "scontent" then
		my writeFile(outDir & "/" & code & "-0.html", h)
		return "1 頁（外掛）"
	end if
	return "沒有圖"
end fbPage

-- 往下捲兩次，記下貼文大圖的網址和說明（外掛裡的圖比較小：最小寬度另外給）
on fbImgs(wid, minW)
	repeat 2 times
		my js(wid, "window.scrollBy(0, 1800)")
		delay 4
	end repeat
	return my js(wid, "(()=>{const a=[...document.images].filter(i=>i.naturalWidth>=" & minW & "&&/fbcdn|scontent/.test(i.src)).slice(0,8).map(i=>({src:i.src,alt:i.alt||''}));return '<!-- '+location.href+' --><pre id=\"fb\">'+JSON.stringify(a).replace(/</g,'\\u003c')+'</pre>'})()")
end fbImgs

on enc(wid, u)
	return my js(wid, "encodeURIComponent('" & u & "')")
end enc

-- 網址帶日期的（高雄環球：&today=2026-12-10）：網址裡的 {d} 換成今天起每一天，最多 11 天；那一天沒有場次（頁面沒有時間）就停
on byDay(wid, outDir, code, u)
	set n to 0
	repeat with k from 0 to 10
		set d to do shell script "date -v+" & k & "d +%Y-%m-%d"
		set AppleScript's text item delimiters to "{d}"
		set parts to text items of u
		set AppleScript's text item delimiters to d
		set v to parts as text
		set AppleScript's text item delimiters to ""
		delay 3
		my openUrl(wid, v)
		if my blocked(wid) then exit repeat
		if k > 0 and my js(wid, "/\\b\\d{1,2}:\\d\\d\\b/.test(document.body.innerText)?'y':''") is not "y" then exit repeat
		if my savePage(wid, outDir, code & "-" & k) then set n to n + 1
	end repeat
	return n & " 頁"
end byDay

-- 美麗新：場次資訊頁先選影城（1004 台茂、1005 大直皇家），場次表載出來（#movie_list_outer 有時間）才存，存成 mn-1004、mn-1005
on miranew(wid, outDir, code, u)
	set n to 0
	repeat with c in {"1004", "1005"}
		delay 3
		my openUrl(wid, u)
		if my blocked(wid) then return "被擋了"
		my js(wid, "(()=>{const s=document.querySelector('#sel_cinema');if(!s)return '';s.value='" & c & "';s.dispatchEvent(new Event('change',{bubbles:true}));const b=document.querySelector('#sel_cinema_btn');if(b)b.click();return 'y'})()")
		repeat 20 times
			delay 1
			if my js(wid, "(()=>{const o=document.querySelector('#movie_list_outer');return o&&/\\d{1,2}:\\d\\d/.test(o.innerText)?'y':''})()") is "y" then exit repeat
		end repeat
		-- 每部片只帶最近那一天：一部一部點開其他日期，等場次換掉（日期變成選中、時間表內容變了，最多 3 秒），把那一天的時間表抄到 #pk-mn 再存
		my js(wid, "window.__pk='run';(async()=>{const out=document.createElement('div');out.id='pk-mn';out.hidden=true;document.body.appendChild(out);const sleep=ms=>new Promise(r=>setTimeout(r,ms));for(const box of document.querySelectorAll('.movie_box')){const t=((box.querySelector('.MovieCName')||{}).textContent||'').trim();for(const d of [...box.querySelectorAll('.movie_date')]){const st=box.querySelector('.ShowTimeList');const before=st?st.innerHTML:'';if(!d.classList.contains('selected')){d.click();for(let i=0;i<30;i++){await sleep(100);const s2=box.querySelector('.ShowTimeList');if(d.classList.contains('selected')&&s2&&s2.innerHTML!==before)break;}await sleep(300);if(!d.classList.contains('selected'))continue;}const s3=box.querySelector('.ShowTimeList');const md=((d.innerText||'').match(/\\d{1,2}\\/\\d{1,2}/)||[''])[0];if(!md||!s3)continue;const c=document.createElement('div');c.className='pk-d';c.dataset.t=t;c.dataset.d=md;c.innerHTML=s3.innerHTML;out.appendChild(c);}}window.__pk='done';})();'started'")
		repeat 150 times
			delay 2
			if my js(wid, "window.__pk||''") is not "run" then exit repeat
		end repeat
		if my savePage(wid, outDir, code & "-" & c) then set n to n + 1
	end repeat
	return n & " 頁"
end miranew

-- 威尼斯：時刻表一頁 8 部片、要翻頁，日期用網址帶（showtime.php?movie_date=<選單的值>&page=N）；最多 7 天、每天最多 8 頁，存成 vn-<序號>
on venice(wid, outDir, code, u)
	delay 3
	my openUrl(wid, u)
	if my blocked(wid) then return "被擋了"
	set s to my js(wid, "[...document.querySelectorAll('#search_movie_date option')].map(o=>o.value).filter(Boolean).slice(0,7).map(encodeURIComponent).join(' ')")
	set AppleScript's text item delimiters to " "
	set ds to text items of s
	set AppleScript's text item delimiters to ""
	set n to 0
	repeat with d in ds
		if (d as text) is not "" then
			repeat with p from 1 to 8
				delay 3
				my openUrl(wid, u & "?movie_date=" & (d as text) & "&page=" & p)
				if my blocked(wid) then return n & " 頁（被擋了）"
				if my js(wid, "document.querySelector('.show-time-list')?'y':''") is not "y" then exit repeat
				if my savePage(wid, outDir, code & "-" & n) then set n to n + 1
				if my js(wid, "[...document.querySelectorAll('a[href*=\"page=\"]')].some(a=>/page=" & (p + 1) & "\\b/.test(a.getAttribute('href')))?'y':''") is not "y" then exit repeat
			end repeat
		end if
	end repeat
	return n & " 頁"
end venice

-- 先存首頁（<代號>-0），再開首頁上看起來是場次表的連結（同一個網站、網址或文字有 time、session、場次、時刻），最多 3 頁
-- 國家影視聽中心：節目日曆一天最多列 4 筆，多的藏在「+2」裡；一個一個點開，把跳出來的那一格抄到頁面最後（#pk-more，一天一個 .pk-day）再存
-- 這個月、下個月各存一頁（tfai-0、tfai-1）
on tfaiCal(wid, outDir, code, u)
	set n to 0
	set nx to do shell script "date -v1d -v+1m +%Y-%m"
	set k to 0
	repeat with v in {u, "https://www.tfai.org.tw/zh/program/calendar?month=" & nx}
		delay 3
		my openUrl(wid, v as text)
		if my blocked(wid) then exit repeat
		repeat 15 times
			if my js(wid, "document.querySelector('.fc-daygrid-day')?'y':''") is "y" then exit repeat
			delay 1
		end repeat
		set m to 0
		try
			set m to (my js(wid, "String(document.querySelectorAll('.fc-more-link').length)")) as integer
		end try
		repeat with i from 0 to m - 1
			set d to my js(wid, "(()=>{const a=document.querySelectorAll('.fc-more-link')[" & i & "];if(!a)return '';const d=(a.closest('[data-date]')||{}).dataset;a.click();return d?d.date:''})()")
			if d is not "" then
				delay 1
				my js(wid, "(()=>{const p=document.querySelector('.fc-popover');if(!p)return '';let b=document.getElementById('pk-more');if(!b){b=document.createElement('div');b.id='pk-more';document.body.appendChild(b)}const c=document.createElement('div');c.className='pk-day';c.dataset.date='" & d & "';c.innerHTML=p.innerHTML;b.appendChild(c);const x=p.querySelector('.fc-popover-close');if(x)x.click();return 'y'})()")
				delay 1
			end if
		end repeat
		if my savePage(wid, outDir, code & "-" & k) then set n to n + 1
		set k to k + 1
	end repeat
	return n & " 頁"
end tfaiCal

-- 診斷：存成 <名稱>-diag.html。只記公開頁面上本來就看得到的東西（網址、標題、開頭 2500 字、連結數、iframe、圖片大小）
on diag(wid, outDir, code)
	set h to my js(wid, "(()=>{const b=document.body;const t=((b&&b.innerText)||'').replace(/\\s+/g,' ').slice(0,2500);const im=[...document.images].map(i=>[i.naturalWidth,i.naturalHeight,(i.src||'').split('?')[0].slice(0,100)]);const o={href:location.href,title:document.title,ready:document.readyState,text:t,links:document.links.length,iframes:[...document.querySelectorAll('iframe')].map(f=>f.src).filter(Boolean).slice(0,5),imgs:im.length,big:im.filter(x=>x[0]>=400).slice(0,8)};const lt=String.fromCharCode(60);return lt+'!-- '+location.href+' --'+'>'+lt+'pre id=diag>'+JSON.stringify(o).split(lt).join(String.fromCharCode(92)+'u003c')+lt+'/pre>'})()")
	if length of h > 50 then my writeFile(outDir & "/" & code & "-diag.html", h)
end diag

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

-- 開一個新視窗，回傳視窗編號
on newWin(u)
	tell application "Safari"
		make new document with properties {URL:u}
		delay 1
		set w to id of front window
	end tell
	-- 新開的視窗也不能用：整支停掉（結束代碼不是 0），run.sh 會把 Safari 關掉，下一輪從乾淨的開始
	if not my alive(w) then error "Safari 新視窗不能用" number 1
	return w
end newWin

on alive(wid)
	try
		tell application "Safari" to get URL of current tab of window id wid
		return true
	on error
		return false
	end try
end alive

on waitReady(wid)
	delay 2
	repeat 30 times
		if my js(wid, "document.readyState") is "complete" then exit repeat
		delay 1
	end repeat
	delay 2
end waitReady

-- 設不了網址（視窗不見了、卡住）回傳 false，不讓整輪停掉
on openUrl(wid, u)
	set u to u as text
	try
		tell application "Safari" to set URL of current tab of window id wid to u
	on error
		return false
	end try
	delay 2
	-- 先等網址真的換成這一頁（上一頁本來就是 complete：只看 readyState 會把上一頁當成這一頁存下來，2026-12-10 MUVIE 台中存成台北松仁）
	repeat 30 times
		if my js(wid, "location.href") is u then exit repeat
		delay 1
	end repeat
	repeat 30 times
		if my js(wid, "document.readyState") is "complete" then exit repeat
		delay 1
	end repeat
	delay 2
	return true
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
