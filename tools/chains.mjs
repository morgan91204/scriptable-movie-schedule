// 喜樂時代（南港、永和）、百老匯竹北、中影（真善美、屏東）、只有開眼有的幾間（微風、總督、麻吉、威尼斯：票捷 Tixi 售票網）官網的場次：讀公開的片單、場次資料（不碰訂票、會員），
// 整理成跟秀泰官網那份一樣的格式併進 showtimes.json；App 端官網為主、場次通補官網沒有的場次（src/core.ts 的 chainDays）。
//   6 小時才重讀一次（中間沿用上一份）、每個請求間隔 0.5 秒、一次最多 400 個請求；讀不到的影城沿用上一份。
//   美麗華官網人多時要排隊：照規矩等最多 3 分鐘（tools/queue.mjs），沒讀到每小時試一次。
//   喜樂時代高雄、今日店官網查不到場次（「查無資料」），照舊用場次通。
//   開眼的戲院用開眼的代碼（at-t02a03），App 端那一天官網有資料就整天照官網（開眼通常只有今天）。
// 用法：node tools/chains.mjs <這次的 tw-near.json> <這次的 showtimes.json（會直接改寫）> [上一次發佈的 showtimes.json] [這次的 at.json]
import fs from "node:fs";
import { readQueued } from "./queue.mjs";

const [nearPath, outPath, prevPath = "", atPath = ""] = process.argv.slice(2);
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const EVERY = 6 * 3600e3, MAX_REQ = 700, GAP = 500;
// 場次通的影城代碼 → 官網（喜樂時代、百老匯是同一套售票系統）
const VISTA = {
  "century-nangang": ["https://www.centuryasia.com.tw/Movie/", "Nangang"],
  "century-yonghe": ["https://www.centuryasia.com.tw/Movie/", "Beyond"],
  "broadway-zhubei": ["https://www.broadway-cineplex.com.tw/Movie/", "Zhubei"],
};
const CMPC = { "cmpc-wonderful": "https://wonderful.movie.com.tw", "cmpc-ptcinema": "https://ptcinema.movie.com.tw" };
// 票捷 Tixi：首頁選日期送出（公開的時刻查詢表單，不用登入），一次讀 7 天
const TIXI = { "at-t02a03": "https://breezecinemas.tixi.com.tw", "at-t02a05": "https://governor.tixi.com.tw", "at-t02e03": "https://fmmfilmmate.tixi.com.tw" };
// 威尼斯（venice.tixi.com.tw）不用：「水影威尼斯」廳不開放網路訂票，官網不列那一廳的場次（2026-12-10 少了一半），照舊用開眼
// 一頁就有全部日期的：美麗華（場次通也有，官網為主）、台鋁（開眼的戲院）
// 斗六環球中華（www.uch-movies.tw）不用：官網對雲端回應 403，不繞過
const PAGE = { "miramar-dazhi": "https://www.miramarcinemas.tw/Timetable/Index", "at-t07712": "https://mldcinema.com.tw/TimeList.php" };
// 其他各間各一支解析（tools/sites/<名稱>.mjs：export default async (ctx) => schedules；ctx 見下面 siteCtx）。
// 開眼的戲院（at-）凌晨場照開眼放在前一個營業日；場次通的影城放在實際日期
const SITES = {
  "at-t03311": "tyac", "at-t04426": "times", "at-t04902": "shanming",
  // 南投戲院（nantou）先不用：2026-12-10 片單一樣但時間幾乎都跟開眼不同（高寮大劫官網 14:40、16:50，開眼 14:35），併起來會兩邊混在一起
  "at-t06602": "ntmovie", "at-t06623": "cmmovie", "at-t07726": "kfa", "at-t03804": "hccc",
  "at-t02a06": "halar", "at-t03302": "sbc",
  "at-t03904": "ilan3", "at-t04404": "srm", "at-t04405": "ccmovie",
  "at-t04427": "zs73", // 中山73：官網只有每月一張節目圖，由 tools/zs73.mjs 讀成 JSON
  "century-kaohsiung": "ksml", // 一部片一天問一次（約 120 個請求），放最後：用完上限也不會害到別間
  // 宜蘭日新（ilan2）先不用：2026-12-10 官網 6 場、開眼 14 場，時間也對不上（官網 13:25、開眼 13:30），併起來會兩邊混在一起
};
const ids = [...Object.keys(VISTA), ...Object.keys(CMPC), ...Object.keys(TIXI), ...Object.keys(PAGE), ...Object.keys(SITES)].filter((id) => !process.env.CHAINS_ONLY || process.env.CHAINS_ONLY.split(",").includes(id)); // CHAINS_ONLY：測試時只讀這幾間

const read = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return null; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const near = read(nearPath), prev = read(prevPath), atData = read(atPath);
const out = read(outPath) || (prev ? { ...prev } : null);
if (!out || typeof out.cinemas !== "object") { console.log("喜樂、百老匯、中影、票捷官網場次：沒有可以併入的檔，這次略過"); process.exit(0); }
const keepPrev = (only) => { let n = 0; for (const id of only || ids) if (!out.cinemas[id] && prev?.cinemas?.[id]) { out.cinemas[id] = prev.cinemas[id]; n++; } return n; };
const save = () => fs.writeFileSync(outPath, JSON.stringify(out) + "\n");

// 上一份還新（6 小時內）就沿用；只有新加進來、上一份還沒有的影城先讀（讀不到的 6 小時內不再試）
const fresh = process.env.FORCE !== "1" && prev?.chainsAt && Date.now() - prev.chainsAt < EVERY;
// 官網要排隊的（美麗華）：沒讀到、或手上那份超過 6 小時的，每一輪（每小時）都試一次，不等 6 小時
const HOURLY = ["miramar-dazhi"];
const miss = fresh ? ids.filter((id) => (HOURLY.includes(id) ? !(Date.now() - (prev.cinemas?.[id]?.at || 0) < EVERY) : !prev.cinemas?.[id] && !(Date.now() - (prev.chainsMiss?.[id] || 0) < EVERY))) : ids;
out.chainsMiss = { ...(prev?.chainsMiss || {}) };
if (fresh && !miss.length) {
  keepPrev(); out.chainsAt = prev.chainsAt; save();
  console.log(`喜樂、百老匯、中影、票捷官網場次：上一份還新（${Math.round((Date.now() - prev.chainsAt) / 60000)} 分鐘前），沿用`);
  process.exit(0);
}
if (fresh) keepPrev();

let reqs = 0;
async function get(url, opt = {}) {
  if (reqs++ >= MAX_REQ) return "";
  if (reqs > 1) await sleep(GAP);
  try {
    const r = await fetch(url, { method: opt.body ? "POST" : "GET", body: opt.body, headers: { "User-Agent": UA, "Accept-Language": "zh-TW,zh;q=0.9", ...(opt.headers || {}) }, signal: AbortSignal.timeout(40000) });
    if (opt.jar) for (const c of r.headers.getSetCookie?.() || []) { const kv = c.split(";")[0]; opt.jar[kv.split("=")[0]] = kv; }
    return r.status === 200 ? await r.text() : "";
  } catch (_) { return ""; }
}
const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const text = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/[\s\u3000]+/g, " ").trim();
// 片名寫法跟場次通對齊（半形標點）
const tidy = (s) => String(s || "").normalize("NFKC").replace(/\s*:\s*/g, ":").replace(/，/g, ",").replace(/[\s\u3000]+/g, " ").trim();
const RATING = { yn: "普遍級", yp: "保護級", y12: "輔12級", y15: "輔15級", R: "限制級" };
const LANG = { 英文: "英語", 中文: "華語", 國語: "華語" }; // 中文、國語一律寫「華語」（使用者定的）
/** 「2D/英語」「數位/中文」「巨幕/日語」→「數位 英語」「數位 華語」「巨幕 日語」（跟秀泰官網一樣的「形式 語言」） */
const label = (s) => String(s || "").split("/").map((x) => x.trim()).filter(Boolean).map((x) => (x === "2D" ? "數位" : LANG[x] || x)).join(" ") || "一般場";
/** 廳名放在版本最前面（「7廳 數位 法語」，使用者要的：座位建議靠它對廳）；App 比對版本時 versionKey 會把廳拿掉 */
const withHall = (hall, lab) => {
  const h = tidy(hall).replace(/^第\s*(\d+)\s*廳$/, "$1廳");
  return h && lab.indexOf(h) < 0 ? `${h} ${lab}` : lab; // 只有廳名的寫「7廳 一般場」：比對版本時才對得上場次通的「一般場」
};
const add = (schedules, day, title, runtime, rating, lab, time) => {
  const list = schedules[day] || (schedules[day] = []);
  let m = list.find((x) => x.title === title);
  if (!m) list.push((m = { title, runtime, rating, versions: [] }));
  let v = m.versions.find((x) => x.label === lab);
  if (!v) m.versions.push((v = { label: lab, times: [] }));
  if (v.times.indexOf(time) < 0) v.times.push(time);
};
/** 官網的 datedata、timedata 是 Python 寫法的字串（單引號、True/False） */
const pyJson = (s) => { try { return typeof s === "string" ? JSON.parse(s.replace(/'/g, '"').replace(/\bTrue\b/g, "true").replace(/\bFalse\b/g, "false").replace(/\bNone\b/g, "null")) : s || []; } catch (_) { return []; } };

/** 喜樂時代、百老匯：片單一次給齊（含第一天的場次），其他日期一天一個請求；某天查無資料，後面的日期也還沒開賣，就不再讀 */
async function vista(base, theater) {
  const j = JSON.parse((await get(`${base}GetMovieList/${theater}`)) || "null");
  if (!j || !j.status || !Array.isArray(j.Data) || !j.Data.length) return null;
  const schedules = {};
  for (const f of j.Data) {
    const title = tidy(f.cname), runtime = Number(f.ShowTimes) || 0;
    const rating = RATING[String(f.filmlevel || "").trim().split(/\s+/).pop()] || "";
    const put = (td) => { for (const g of td || []) for (const t of g.subtimedata || []) if (t.showdate >= today && /^\d\d:\d\d$/.test(t["時間"] || "")) add(schedules, t.showdate, title, runtime, rating, withHall(t.hallname || g.hallname, label(t.SubName2 || g.SubName2)), t["時間"]); };
    const first = pyJson(f.timedata);
    put(first);
    const done = new Set(first.flatMap((g) => (g.subtimedata || []).map((t) => t.showdate)));
    for (const d of pyJson(f.datedata).map((x) => x.date).filter((d) => d >= today && !done.has(d)).sort()) {
      const r = JSON.parse((await get(`${base}GetMovieAlltime/${theater}/${f.programid}/${d}`)) || "null");
      if (!r || !r.status || !Array.isArray(r.Data) || !r.Data.length) break;
      put(r.Data);
    }
  }
  return schedules;
}

const CMPC_RATING = [[/普遍/, "普遍級"], [/保護/, "保護級"], [/12/, "輔12級"], [/15/, "輔15級"], [/限制/, "限制級"]];
/** 中影：時刻查詢頁列出每部片（lightbox/index?id=N），那一頁有全部日期和時間（有包場圖示的跳過）；片名、片長、分級在影片介紹頁 */
async function cmpc(host) {
  const list = await get(`${host}/time`);
  const films = [...new Set([...list.matchAll(/lightbox\/index\?id=(\d+)/g)].map((m) => m[1]))].slice(0, 40);
  if (!films.length) return null;
  const schedules = {};
  for (const id of films) {
    const lb = await get(`${host}/lightbox/index?id=${id}`);
    const inner = /\/movie\/inner\?id=(\d+)/.exec(lb);
    const page = inner ? await get(`${host}/movie/inner?id=${inner[1]}`) : "";
    const h2 = /<h2 class="page-title-1[^"]*">([\s\S]*?)<\/h2>/.exec(page);
    let title = tidy(text(h2 ? h2[1] : ""));
    // 屏東把語言寫在片名前面（中文版-戴帽子的貓）：移到版本
    const lang = /^(中文|英文|國語|日語|日文)版\s*[-－]\s*/.exec(title);
    if (lang) title = title.slice(lang[0].length);
    if (!title) continue;
    const lab = lang ? ({ 中文: "華語", 國語: "華語", 英文: "英語", 日語: "日語", 日文: "日語" })[lang[1]] : "一般場";
    const rt = /片\s*長：[\s\S]*?<span>\s*(?:(\d+)\s*時)?\s*(\d+)\s*分/.exec(page);
    const runtime = rt ? Number(rt[1] || 0) * 60 + Number(rt[2]) : 0;
    const lv = /級\s*別：[\s\S]*?<span>([^<]*)<\/span>/.exec(page);
    const rating = (lv && (CMPC_RATING.find(([re]) => re.test(lv[1])) || [])[1]) || "";
    for (const ul of lb.split(/<ul class="time_list/).slice(1)) {
      const d = /(\d{1,2})\s*\/\s*(\d{1,2})/.exec(ul);
      if (!d) continue;
      const y = Number(today.slice(0, 4)), mm = Number(d[1]);
      const yy = mm < Number(today.slice(5, 7)) - 6 ? y + 1 : y; // 12 月讀到 1 月是明年
      const day = `${yy}-${String(mm).padStart(2, "0")}-${String(d[2]).padStart(2, "0")}`;
      if (day < today) continue;
      for (const li of ul.split(/<li/).slice(2)) {
        if (/calendar-check/.test(li)) continue; // 已包場
        const t = /(\d{1,2}:\d\d)/.exec(text(li));
        if (t) add(schedules, day, title, runtime, rating, lab, t[1].padStart(5, "0"));
      }
    }
  }
  return schedules;
}

const TIXI_RATING = [[/普遍/, "普遍級"], [/保護/, "保護級"], [/12/, "輔12級"], [/15/, "輔15級"], [/限制/, "限制級"]];
const TIXI_LANG = { 中: "華語", 英: "英語", 日: "日語", 韓: "韓語", 台: "台語" };
/** 票捷 Tixi 的影城：首頁的表單帶日期送出，回來那一頁列出那天每部片（片名、片長、分級）、每個廳的版本和時間；
 *  時間按鈕裡寫著完整的開演日期時間（凌晨場是隔天的日期） */
async function tixi(host) {
  const jar = {};
  const home = await get(`${host}/`, { jar });
  const val = (id) => ((new RegExp(`id="${id}"[^>]*value="([^"]*)"`).exec(home) || [])[1] || "");
  const tok = (/id="formShowTime"[^>]*>\s*<input name="__RequestVerificationToken" type="hidden" value="([^"]+)"/.exec(home) || [])[1];
  const dates = [...home.matchAll(/<option[^>]*value="(\d{4}-\d\d-\d\d)"/g)].map((m) => m[1]).filter((d) => d >= today).slice(0, 7);
  if (!tok || !dates.length) return null;
  const schedules = {};
  for (const d of dates) {
    const body = new URLSearchParams({ __RequestVerificationToken: tok, selectDate: d, ChangeDate: d, SysCode: val("SysCode"), CoCode: val("CoCode"), CoName: val("CoName") }).toString();
    const html = await get(`${host}/`, { body, jar, headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: Object.values(jar).join("; ") } });
    for (const card of html.split(/<div class="movie_title">/).slice(1)) {
      let title = tidy(text(card.split("</div>")[0]));
      // 威尼斯把語言寫在片名前面（(英)暴戾夜2、(2D中)歡迎光臨魔法秘境）：移到版本
      const pre = /^\((2D|3D)?(中|英|日|韓|台)\)\s*/.exec(title);
      if (pre) title = title.slice(pre[0].length);
      if (!title) continue;
      const rt = /片長：\s*(?:(\d+)\s*時)?\s*(\d+)\s*分/.exec(card);
      const runtime = rt ? Number(rt[1] || 0) * 60 + Number(rt[2]) : 0;
      const lv = /class="movie_level[^"]*">([^<]*)</.exec(card);
      const rating = (lv && (TIXI_RATING.find(([re]) => re.test(lv[1])) || [])[1]) || "";
      for (const room of card.split(/<div class="room">/).slice(1)) {
        // 「B廳 (數位)戴帽子的貓-中」→ 版本「B廳 數位 華語」
        const sp = text((/<span class="font_blue">([\s\S]*?)<\/span>/.exec(room) || [])[1]);
        const fmt = (/^\(([^)]+)\)/.exec(sp) || [])[1] || "";
        const lang = TIXI_LANG[(/-(中|英|日|韓|台)[文語]?\s*$/.exec(sp) || [])[1]] || "";
        const hall = (/^\s*([^<]{1,10}廳)/.exec(text(room.split("<span")[0])) || [])[1] || "";
        const lab = withHall(hall, [fmt === "2D" ? "數位" : fmt || (pre ? "數位" : ""), lang || (pre ? TIXI_LANG[pre[2]] : "")].filter(Boolean).join(" ") || "一般場");
        // 凌晨場（隔天 00:50）跟開眼一樣放在前一個營業日（這一頁的日期），App 一律這樣顯示（src/core.ts 的 lateHome）
        for (const t of room.matchAll(/SetCorp\('\d{4}\/\d\d\/\d\d (\d\d:\d\d)/g)) add(schedules, d, title, runtime, rating, lab, t[1]);
      }
    }
  }
  return schedules;
}

const PAGE_RATING = [[/普遍/, "普遍級"], [/保護/, "保護級"], [/12/, "輔12級"], [/15/, "輔15級"], [/限制/, "限制級"]];
const ratingOf = (t) => (PAGE_RATING.find(([re]) => re.test(t || "")) || [])[1] || "";
const nextDay = (d) => new Date(Date.parse(d + "T00:00:00Z") + 864e5).toISOString().slice(0, 10);
/** 美麗華：一部片一塊，每天每個廳一組（「中文(CHI)」「IMAX」「Dolby Cinema」，跟場次通的寫法一樣）。
 *  凌晨場排在前一天那一組的最後：場次通的影城在這份檔裡凌晨場一律記實際日期，這裡移到隔天；App 讀的時候再統一放回前一晚（src/core.ts 的 lateHome） */
async function miramar(url) {
  // 先看會不會被轉去排隊（不跟過去：跟過去等於先佔一個名額又丟掉）；要排隊才開瀏覽器照規矩等，最多 3 分鐘
  let html = "";
  try {
    reqs++;
    const r = await fetch(url, { redirect: "manual", headers: { "User-Agent": UA, "Accept-Language": "zh-TW,zh;q=0.9" }, signal: AbortSignal.timeout(40000) });
    if (r.status === 200) html = await r.text();
    else if (r.status >= 300 && r.status < 400) {
      const q = await readQueued(url, { mark: "timetable_list" });
      console.log(`美麗華排隊：等了 ${q.waited} 秒${q.people ? `、當時 ${q.people} 人在等` : ""}，${q.why}`);
      html = q.html;
    }
  } catch (_) {}
  const schedules = {};
  const year = Number(today.slice(0, 4)), month = Number(today.slice(5, 7));
  for (const blk of html.split('<div class="timetable_list row">').slice(1)) {
    const title = tidy(text((/<div class="title">([\s\S]*?)<\/div>/.exec(blk) || [])[1]));
    if (!title) continue;
    const runtime = Number((/片長:\s*(\d+)/.exec(blk) || [])[1]) || 0;
    const rating = ratingOf((/badge_movie_level[^"]*">([^<]*)</.exec(blk) || [])[1]);
    for (const g of blk.matchAll(/<div class="block [0-9a-f-]{36}\s+(\d+)月(\d+)日">[\s\S]*?<div class="room">(?:<i[^>]*>[^<]*<\/i>)?([^<]*)<\/div>\s*<div class="time_area">([\s\S]*?)<\/div>/g)) {
      const mo = Number(g[1]), y = mo < month - 6 ? year + 1 : year;
      const day = `${y}-${String(mo).padStart(2, "0")}-${String(Number(g[2])).padStart(2, "0")}`;
      const lab = tidy(g[3]) || "一般場";
      for (const t of g[4].matchAll(/booking_time">(\d\d:\d\d)/g)) {
        const d = t[1] < "05:00" ? nextDay(day) : day;
        if (d >= today) add(schedules, d, title, runtime, rating, lab, t[1]);
      }
    }
  }
  return schedules;
}
/** 台鋁（MLD）：一部片一塊，「看其他日期」裡每天一組時間；版本寫在 MovieVer（目前都空白）。開眼的戲院：凌晨場照開眼放在前一個營業日 */
async function mld(url) {
  const html = await get(url);
  const schedules = {};
  for (const blk of html.split('<div class="showingBox">').slice(1)) {
    let title = tidy(text((/<div class="title">([\s\S]*?)<\/div>/.exec(blk) || [])[1]));
    // 片名前面的「(中)」「(英)」「(ATMOS)」是版本：移到版本
    const pre = [];
    for (let m; (m = /^\(([^)]{1,8})\)\s*/.exec(title)); title = title.slice(m[0].length)) pre.push(TIXI_LANG[m[1]] || m[1]);
    if (!title) continue;
    const runtime = Number((/片長：<span>(\d+)/.exec(blk) || [])[1]) || 0;
    const rating = ratingOf((/級別：<span>([^<]*)/.exec(blk) || [])[1]);
    const ver = text((/class="MovieVer">([^<]*)/.exec(blk) || [])[1]);
    const lab = [...pre, ver ? label(ver.replace(/\s+/g, "/")) : ""].filter(Boolean).join(" ") || "一般場";
    for (const it of blk.split('<div class="item">').slice(1)) {
      const day = (/<dt>(\d{4}-\d\d-\d\d)/.exec(it) || [])[1];
      if (!day || day < today) continue;
      for (const t of it.matchAll(/computerid=\d+"[^>]*>\s*(\d\d:\d\d)/g)) add(schedules, day, title, runtime, rating, lab, t[1]);
    }
  }
  return schedules;
}

// 片名改成場次通那一間的寫法（中影寫「南國再見，南國 4K數位修復」、場次通寫「南國再見,南國」）：
// 只留文字和數字、拿掉重映字樣後一樣，或其中一個是另一個的開頭（官網片名太長被截掉）才算同一部
const plain = (t) => String(t || "").normalize("NFKC").toLowerCase().replace(/4k|數位修復|修復|重映|數位|紀念版|版$/g, "").replace(/[^\p{L}\p{N}]/gu, "");
function alignTitles(id, schedules) {
  const tw = new Set();
  for (const d of Object.values(near?.days?.[id] || {})) for (const m of d?.movies || []) tw.add(m.title);
  // 開眼的戲院對開眼的片名（開眼那一份是 days[代碼][日期]）
  if (id.startsWith("at-")) for (const d of Object.values(atData?.days?.[id.slice(3)] || {})) for (const m of d?.movies || []) tw.add(m.title);
  const names = [...tw];
  const map = {};
  for (const list of Object.values(schedules)) for (const m of list) {
    if (map[m.title] === undefined) {
      const p = plain(m.title);
      const hit = names.filter((n) => { const q = plain(n); return q && p && (q === p || (Math.min(q.length, p.length) >= 4 && (q.startsWith(p) || p.startsWith(q)))); });
      map[m.title] = hit.length === 1 ? hit[0] : m.title;
    }
    m.title = map[m.title];
  }
  // 改名後同一天可能有兩筆同名：併成一筆
  for (const [d, list] of Object.entries(schedules)) {
    const merged = [];
    for (const m of list) {
      const same = merged.find((x) => x.title === m.title);
      if (!same) { merged.push(m); continue; }
      for (const v of m.versions) { const sv = same.versions.find((x) => x.label === v.label); if (sv) sv.times = [...new Set([...sv.times, ...v.times])]; else same.versions.push(v); }
    }
    for (const m of merged) for (const v of m.versions) v.times.sort();
    schedules[d] = merged;
  }
}

/** 給 tools/sites/*.mjs 用的工具：get(網址, {body, jar, headers})、add(schedules, 日期, 片名, 片長, 分級, 版本, 時間)、
 *  tidy（片名）、text（拿掉標籤）、today、label（「2D/英語」→「數位 英語」）、ratingOf（「保護級(6+)」→「保護級」）、nextDay、lang（中→華語…）、late（凌晨場放實際日期？） */
const siteCtx = (id) => ({ id, get, add, tidy, text, today, label, ratingOf, nextDay, withHall, lang: TIXI_LANG, late: !id.startsWith("at-") });
const got = [], failed = [];
for (const id of miss) {
  let s = null;
  try { s = VISTA[id] ? await vista(...VISTA[id]) : CMPC[id] ? await cmpc(CMPC[id]) : TIXI[id] ? await tixi(TIXI[id]) : PAGE[id] ? (id.startsWith("miramar") ? await miramar(PAGE[id]) : await mld(PAGE[id])) : await (await import(`./sites/${SITES[id]}.mjs`)).default(siteCtx(id)); } catch (_) { s = null; }
  const n = s ? Object.values(s).flat().reduce((a, m) => a + m.versions.reduce((b, v) => b + v.times.length, 0), 0) : 0;
  if (!n) { failed.push(id); continue; }
  alignTitles(id, s);
  out.cinemas[id] = { schedules: s, at: Date.now() };
  got.push(`${id} ${Object.keys(s).length} 天 ${n} 場`);
}
const kept = keepPrev(failed);
for (const id of failed) out.chainsMiss[id] = Date.now();
for (const id of Object.keys(out.chainsMiss)) if (out.cinemas[id] || !ids.includes(id)) delete out.chainsMiss[id];
if (got.length && !fresh) out.chainsAt = Date.now(); else if (prev?.chainsAt) out.chainsAt = prev.chainsAt;
save();
console.log(`喜樂、百老匯、中影、票捷官網場次：${got.join("、") || "都沒讀到"}${failed.length ? `；讀不到 ${failed.join("、")}（沿用上一份 ${kept} 間）` : ""}；請求 ${reqs} 個`);
