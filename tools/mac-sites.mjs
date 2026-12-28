// 站長的 Mac Mini 用 Safari 讀的其他影城（官網擋雲端機房；tools/mac/vs.applescript）：存下來的頁面 → 場次。
// 每間一支解析：(這間存下來的頁面 [{n, html}], today) => schedules（格式同 tools/chains.mjs 的 add）。
// 都是開眼的影城（at-），凌晨場照開眼放在前一個營業日：官網本來就把 00:xx 列在前一天的，照官網那一天。
const ent = (s) => String(s || "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const text = (s) => ent(String(s || "").replace(/<[^>]*>/g, " ")).replace(/[\s\u3000]+/g, " ").trim();
const tidy = (s) => String(s || "").normalize("NFKC").replace(/\s*:\s*/g, ":").replace(/[\s\u3000]+/g, " ").trim();
const pad = (t) => t.replace(/[：]/g, ":").replace(/^(\d):/, "0$1:");
const LANG = { 中: "華語", 中文: "華語", 國: "華語", 國語: "華語", 華語: "華語", 英: "英語", 英文: "英語", 英語: "英語", 日: "日語", 日文: "日語", 日語: "日語", 韓: "韓語", 韓文: "韓語", 韓語: "韓語", 台: "台語", 台語: "台語", 粵語: "粵語" };
const RATING = [[/普遍|^0$|grade_0\b/, "普遍級"], [/保護|^6$|grade_6\b/, "保護級"], [/輔導?十二|輔12|^12$|grade_12\b/, "輔12級"], [/輔導?十五|輔15|^15$|grade_15\b/, "輔15級"], [/限制|^18$|grade_18\b/, "限制級"]];
const ratingOf = (s) => (RATING.find(([re]) => re.test(String(s || ""))) || [])[1] || "";
const runtimeOf = (s) => { const m = /(\d+)\s*(?:小?時)\s*(\d+)\s*分/.exec(String(s || "")); return m ? Number(m[1]) * 60 + Number(m[2]) : 0; };
const add = (schedules, day, title, runtime, rating, lab, time) => {
  if (!title || !/^\d\d:\d\d$/.test(time)) return;
  const list = schedules[day] || (schedules[day] = []);
  let m = list.find((x) => x.title === title);
  if (!m) list.push((m = { title, runtime: runtime || 0, rating: rating || "", versions: [] }));
  if (!m.runtime && runtime) m.runtime = runtime;
  if (!m.rating && rating) m.rating = rating;
  let v = m.versions.find((x) => x.label === lab);
  if (!v) m.versions.push((v = { label: lab, times: [] }));
  if (v.times.indexOf(time) < 0) v.times.push(time);
};
/** 「歡迎光臨魔法秘境(中文版)」→ ["歡迎光臨魔法秘境", "華語"]；「(國語版)戴帽子的貓」也一樣 */
function splitLang(raw) {
  let title = tidy(raw), lang = "";
  const re = /\s*\((中文|國語|英語|英文|日語|日文|韓語|粵語|台語)(?:版|發音[^)]*)?\)/; // 「(中文發音中文字幕)」也算
  const m = re.exec(title);
  if (m) { lang = LANG[m[1]]; title = title.replace(m[0], "").trim(); }
  return [title, lang];
}
const lab = (...xs) => xs.filter(Boolean).join(" ") || "一般場";

/** 新月豪華（宜蘭）：各廳播映場次一頁就有每一天（放映日期 → 廳 → 片名 → 時間），00:xx 跟著前一天 */
export function luna(pages) {
  const s = {};
  const html = (pages[0] || {}).html || "";
  let day = "", hall = "";
  for (const m of html.matchAll(/_(SHOW_DATE|SCREEN_NAME|NAME_CHT|TIME)Label"[^>]*>([^<]*)</g)) {
    const v = ent(m[2]).trim();
    if (m[1] === "SHOW_DATE") { const d = /(\d{4})\/(\d\d)\/(\d\d)/.exec(v); day = d ? `${d[1]}-${d[2]}-${d[3]}` : ""; }
    else if (m[1] === "SCREEN_NAME") hall = v;
    else if (m[1] === "NAME_CHT") s._cur = splitLang(v);
    else if (day && s._cur) add(s, day, s._cur[0], 0, "", lab(hall === "VIP" ? "VIP" : "", s._cur[1]), pad(v));
  }
  delete s._cur;
  return s;
}

/** 高雄環球：電影時刻表（page_type=now，一天一頁）；每部片一張卡，時間的訂票連結帶 date=那一天 */
export function um(pages, today) {
  const s = {};
  for (const { html } of pages) {
    const pd = /<title>(\d{1,2})\/(\d{1,2})\(/.exec(html);
    const page = pd ? `${today.slice(0, 4)}-${pd[1].padStart(2, "0")}-${pd[2].padStart(2, "0")}` : "";
    for (const card of html.split('<article class="um-nowcard"').slice(1)) {
      const [title, lang] = splitLang(text((/um-nowcard__title">([\s\S]*?)<\/h2>/.exec(card) || [])[1]));
      const chips = [...card.matchAll(/<span class="um-chip[^"]*">([^<]*)</g)].map((x) => x[1]);
      const rating = ratingOf(chips.find((c) => /級/.test(c)));
      const runtime = runtimeOf(chips.find((c) => /片長/.test(c)));
      const bw = /黑白版/.test(title) ? "黑白版" : "";
      // 「高寮大劫(適用文化幣)」是同一部片的文化幣場：併回原本那一部，場次標「適用文化幣」
      const cp = /\s*\(適用文化幣\)/.test(title) ? "適用文化幣" : "";
      const name = title.replace(/^\(黑白版\)/, "").replace(/\s*\(適用文化幣\)/, "").trim();
      for (const t of card.matchAll(/ticket\.aspx\?[^"]*?date=(\d{4}-\d\d-\d\d)[^"]*"[\s\S]*?um-ticket__time">(\d{1,2}:\d\d)</g)) {
        // 凌晨場（05:00 前）如果訂票連結寫的是隔天，放回前一個營業日（跟開眼一樣）
        const day = Number(t[2].split(":")[0]) < 5 && page && t[1] > page ? page : t[1];
        add(s, day, name, runtime, rating, lab(bw, lang, cp), pad(t[2]));
      }
    }
  }
  return s;
}

/** 王牌映画（台中）：「全部場次」那一頁，每部片列出每一天的時間（首頁只有今天，不用） */
export function ace(pages) {
  const s = {};
  for (const { html } of pages) {
    if (!/class="movie_table"/.test(html)) continue;
    for (const blk of html.split('class="col-xs-12 padding_0 movie_list"').slice(1)) {
      let title = tidy(text((/<h3>([\s\S]*?)<\/h3>/.exec(blk) || [])[1]));
      const info = text((/class="txt_gray">([\s\S]*?)<\/p>/.exec(blk) || [])[1]);
      const pre = [];
      for (let m; (m = /^\(([^)]{1,10})\)\s*/.exec(title)); title = title.slice(m[0].length)) pre.push(m[1]);
      const fmt = pre.map((p) => p.replace(/^數位\s*/, "")).filter((p) => p && p !== "特別場" && !LANG[p]).join(" ");
      const lang = pre.map((p) => LANG[p]).find(Boolean) || "";
      const special = pre.includes("特別場") ? "特別場" : "";
      for (const row of blk.matchAll(/<th[^>]*>\s*(\d{4})\/(\d\d)\/(\d\d)[\s\S]*?<td>([\s\S]*?)<\/td>/g)) {
        const day = `${row[1]}-${row[2]}-${row[3]}`;
        for (const t of text(row[4].replace(/<p[\s\S]*?<\/p>/g, "")).matchAll(/\b(\d{1,2}:\d\d)\b/g)) add(s, day, tidy(title), runtimeOf(info), ratingOf(info), lab(special, fmt, lang), pad(t[1]));
      }
    }
  }
  return s;
}

/** 三重天台：首頁每部片一格（海報的 title 是片名、mtitle 的 class 是分級），一天一欄時間，時間後面的 span 是語言 */
export function tt(pages, today) {
  const s = {}, y = Number(today.slice(0, 4));
  const SPAN_LANG = { zh: "華語", en: "英語", ja: "日語", ko: "韓語" };
  for (const { html } of pages) {
    for (const blk of html.split('<div class="movie">').slice(1)) {
      const title = tidy(ent((/class="poster"[^>]*title="([^"]*)"/.exec(blk) || [])[1]));
      const rating = ratingOf((/class="mtitle">\s*<div class="C(\d+)"/.exec(blk) || [])[1]);
      for (const col of blk.split('<div class="date">').slice(1)) {
        const d = /^(\d{1,2})月(\d{1,2})日/.exec(col);
        if (!d) continue;
        const mm = Number(d[1]), yy = mm < Number(today.slice(5, 7)) - 6 ? y + 1 : y;
        const day = `${yy}-${String(mm).padStart(2, "0")}-${d[2].padStart(2, "0")}`;
        for (const t of col.matchAll(/>(\d{1,2}:\d\d)<\/a>(?:<span class="t\d+"><\/span>)?<span class="(\w+)">/g)) add(s, day, title, 0, rating, lab(SPAN_LANG[t[2]]), pad(t[1]));
      }
    }
  }
  return s;
}

/** 全球（台中）：現正熱映一頁，每部片寫著「12/4 ~ 12/10」這一週和每天一樣的時間 */
export function ucc(pages, today) {
  const s = {}, y = Number(today.slice(0, 4));
  for (const { html } of pages) {
    const t0 = text(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ""));
    // 片名 英文片名 (上映至…) 12/4 ~ 12/10 2時15分 10：30 12：30 …
    const re = /((?:\d+(?=[^\s\d：:\/~時分]))?[^\s\d][^]*?)\s+(\d{1,2})\/(\d{1,2})\s*~\s*(\d{1,2})\/(\d{1,2})\s+(\d+時\d+分)\s+((?:\d{1,2}：\d\d\s*)+)/g;
    for (const m of t0.matchAll(re)) {
      const head = m[1].replace(/\(上映至[^)]*\)/g, "").trim().split(" ");
      // 中文片名在英文片名前面：從後面往前跳過英文，再收中文那幾個字
      const zh = [];
      for (const w of head.reverse()) { if (/[\u3400-\u9fff]/.test(w)) { if (/現正熱映|電影時刻/.test(w)) break; zh.unshift(w); } else if (zh.length) break; }
      const title = tidy(zh.join(" "));
      if (!title) continue;
      const from = `${y}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`, to = `${Number(m[4]) < Number(m[2]) ? y + 1 : y}-${m[4].padStart(2, "0")}-${m[5].padStart(2, "0")}`;
      for (let d = from; d <= to; d = new Date(Date.parse(d + "T00:00:00Z") + 86400e3).toISOString().slice(0, 10)) {
        if (d < today) continue;
        for (const t of m[7].matchAll(/(\d{1,2})：(\d\d)/g)) add(s, d, title, runtimeOf(m[6].replace("時", " 時 ")), "", "一般場", pad(`${t[1]}:${t[2]}`));
      }
    }
  }
  return s;
}

/** 國家影視聽中心：節目日曆（一個月一頁），只收「電影放映」、不收講座和 VR */
export function tfai(pages) {
  const s = {}, seen = new Set();
  const one = (day, ev) => {
    if (!/prog-type Movie/.test(ev)) return;
    const title = tidy(text((/class="title">([\s\S]*?)<\/div>/.exec(ev) || [])[1]));
    const loc = text((/class="locat">([\s\S]*?)<\/div>/.exec(ev) || [])[1]);
    const t = /^(\d{1,2}:\d\d)-(\d{1,2}:\d\d)\s*(.*)$/.exec(loc);
    if (!title || !t || /^【|^VR/.test(title)) return;
    const k = `${day}|${pad(t[1])}|${title}`;
    if (seen.has(k)) return; // 「+2」點開的那一格會重複列出日曆上本來就有的
    seen.add(k);
    const [h1, m1] = t[1].split(":").map(Number), [h2, m2] = t[2].split(":").map(Number);
    add(s, day, title, (h2 * 60 + m2 - h1 * 60 - m1 + 1440) % 1440, "", lab(t[3] && t[3] !== "其他" ? t[3] : ""), pad(t[1]));
  };
  for (const { html } of pages) {
    // vs.applescript 把每個「+2」點開的內容抄在最後（#pk-more，一天一個 .pk-day），先切開，不然會算到月曆最後一格
    const cut = html.indexOf('<div id="pk-more"');
    const cal = cut < 0 ? html : html.slice(0, cut), more = cut < 0 ? "" : html.slice(cut);
    for (const cell of cal.split(/<td\b/).slice(1)) {
      const day = (/^[^>]*data-date="(\d{4}-\d\d-\d\d)"/.exec(cell) || [])[1];
      if (day) for (const ev of cell.split('class="fc-daygrid-event-harness').slice(1)) one(day, ev);
    }
    for (const box of more.split('class="pk-day"').slice(1)) {
      const day = (/^[^>]*data-date="(\d{4}-\d\d-\d\d)"/.exec(box) || [])[1];
      if (day) for (const ev of box.split('class="fc-daygrid-event-harness').slice(1)) one(day, ev);
    }
  }
  return s;
}

/** 環球中華（員林）、嘉年華（嘉義）：同一套網站（time.aspx），選一天整頁重新載入；那一天是日期選單選中的那一項。
 *  一部片一個 time_box：片名、片長「2 時 04 分」、廳、時間 */
export function uchLike(pages) {
  const s = {}, seen = new Set();
  for (const { html } of pages) {
    const day = (/<option selected="selected" value="(\d{4}-\d\d-\d\d)"/.exec(html) || [])[1];
    if (!day) continue; // 還沒選日期的那一頁
    for (const box of html.split('<div class="time_box').slice(1)) {
      const [title, lang] = splitLang(text((/class="movie_title[^"]*">([\s\S]*?)<\/div>/.exec(box) || [])[1]));
      const runtime = runtimeOf(text((/影片片長[:：]([^<]*)/.exec(box) || [])[1]));
      const ul = (/<ul class="time_item">([\s\S]*?)<\/ul>/.exec(box) || [])[1] || "";
      for (const t of ul.matchAll(/<li>\s*(\d{1,2}[:：]\d\d)\s*<\/li>/g)) {
        const time = pad(t[1]), k = `${day}|${title}|${lang}|${time}`;
        if (seen.has(k)) continue;
        seen.add(k);
        add(s, day, title, runtime, "", lab(lang), time);
      }
    }
  }
  return s;
}
export const uch = uchLike, jn = uchLike;

/** 美麗新（台茂 mn-1004、大直皇家 mn-1005）：一部片一塊（MovieCName、片長、分級、日期列、廳別＋時間）。
 *  頁面上每部片只帶日期列選中的那一天；其他天由 vs.applescript 一個一個點開，抄在 #pk-mn（一天一個 .pk-d），這裡一起讀 */
export function mn(pages, today) {
  const s = {}, seen = new Set();
  const dayOf = (mm, dd) => { const y = Number(today.slice(0, 4)); return `${mm < Number(today.slice(5, 7)) - 6 ? y + 1 : y}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`; };
  const rows = (day, title, runtime, html) => {
    for (const row of html.split(/<div class="movie_time row"[^>]*>/).slice(1)) {
      const hall = text((/class="MovieHallCht"[^>]*>([\s\S]*?)<\/div>/.exec(row) || [])[1]).replace(/首日場|首映場/g, "").replace(/廳/g, "").replace(/^標準$/, "").trim();
      for (const t of row.matchAll(/class="a_st"[^>]*>\s*(\d{1,2}:\d\d)\s*</g)) {
        const k = `${day}|${title}|${hall}|${t[1]}`;
        if (seen.has(k)) continue;
        seen.add(k);
        add(s, day, title, runtime, "", lab(hall), pad(t[1]));
      }
    }
  };
  for (const { html } of pages) {
    // vs.applescript 把每部片每個日期點開抄在最後（#pk-mn，一天一個 .pk-d：片名 data-t、日期 data-d）；先切開，不然會算進最後一部片
    const cut = html.indexOf('<div id="pk-mn"');
    const main = cut < 0 ? html : html.slice(0, cut), more = cut < 0 ? "" : html.slice(cut);
    const runtimes = {};
    for (const box of main.split('<div class="movie_box').slice(1)) {
      const title = tidy(text((/class="MovieCName"[^>]*>([\s\S]*?)<\/div>/.exec(box) || [])[1]));
      const md = /class="movie_date selected[^"]*"[^>]*>[\s\S]*?<div[^>]*>\s*(\d{1,2})\/(\d{1,2})\s*<\/div>/.exec(box);
      if (!title) continue;
      const runtime = (runtimes[title] = Number((/class="Duration"[^>]*>\s*(\d+)/.exec(box) || [])[1]) || 0);
      if (md) rows(dayOf(Number(md[1]), Number(md[2])), title, runtime, box);
    }
    for (const c of more.split('class="pk-d"').slice(1)) {
      const t = /data-t="([^"]*)"/.exec(c.slice(0, 400)), d = /data-d="(\d{1,2})\/(\d{1,2})"/.exec(c.slice(0, 400));
      if (!t || !d) continue;
      const title = tidy(ent(t[1]));
      rows(dayOf(Number(d[1]), Number(d[2])), title, runtimes[title] || 0, c);
    }
  }
  return s;
}

/** 威尼斯（中壢）：時刻表一天一頁、一頁 8 部片（vs.applescript 用網址帶日期、翻頁），時間不帶日期；00:xx～02:xx 跟著同一個營業日 */
export function vn(pages, today) {
  const s = {}, seen = new Set(); // 翻到最後一頁之後再按「下一頁」會一直停在最後一頁：同一場只算一次
  for (const { html } of pages) {
    if (!/class="show-time-list"/.test(html)) continue;
    // 哪一天：存檔時網址寫在第一行（showtime.php?movie_date=2026-12-11%20(…)），沒帶日期的是今天
    // 沒有網址那一行時（瘦身過的頁面），看分頁連結帶的日期（?movie_date=2026-12-11 (星期五)&page=2）
    const md = /^<!-- [^>]*movie_date=(\d{4}-\d\d-\d\d)/.exec(html) || /\?movie_date=(\d{4}-\d\d-\d\d)[^"]*?&amp;page=\d/.exec(html);
    const day = md ? md[1] : today;
    for (const blk of html.split('<div class="show-time-list">').slice(1)) {
      const raw = text((/<h2>([\s\S]*?)<\/h2>/.exec(blk) || [])[1]);
      const m = /^(.*?)\((\d)D(?:\s*([中英日韓])文?)?(?:\s*-\s*(Atmos|水影威尼斯|水影))?\)$/.exec(tidy(raw));
      if (!m) continue;
      const info = text((/<ul class="entry-meta[\s\S]*?<\/ul>/.exec(blk) || [""])[0]);
      for (const t of blk.matchAll(/<label>(\d\d:\d\d)<\/label>/g)) if (!seen.has(`${day}|${raw}|${t[1]}`) && seen.add(`${day}|${raw}|${t[1]}`)) add(s, day, tidy(m[1]), runtimeOf(info), ratingOf(info), lab(m[2] === "3D" ? "3D" : "數位", m[4] === "Atmos" ? "ATMOS" : m[4] ? "水影威尼斯" : "", LANG[m[3]] || ""), t[1]);
    }
  }
  return s;
}

/** 存下來的檔名開頭 → [開眼影城代碼, 解析]；還沒有可用的解析、或時間跟開眼對不上的先不列（見各行註解） */
/** 喜樂今日（ximen.centuryasia.com.tw/ticket_online.aspx，Mac 用 curl -k 存 ximen-0、ximen-1…，一頁一頁）：
 *  每部片只附「第一個放映日」那一天的時間（其他日期網頁上點了才載入），所以今天的場次是完整的（今天有放的片，第一個放映日就是今天），
 *  其他日期由 Mac 照網頁點日期的方式向官網要（ximen-9）。原始頁面的時間 <li> 帶 onclick（訂票連結）、預覽頁拿掉了，比對要容許屬性。2026-12-10 今天 27 場跟場次通（century-ximen）完全一樣 */
export function ximen(pages) {
  const out = {}, film = {};
  const put = (day, f, label, times) => {
    if (!times.length) return;
    const list = (out[day] ||= []);
    let m = list.find((x) => x.title === f.title);
    if (!m) list.push((m = { title: f.title, runtime: f.runtime, rating: f.rating, versions: [] }));
    // 官網寫「2廳 4樓 數位英語」「6廳 6樓 數位國 台 英語」：廳和樓層留著（使用者要的），「數位」跟語言隔開（「2廳 4樓 數位 英語」）；
    // 語言的寫法（英語、國 台 → 華語 台語）由 App 的 tidyLabel 統一，比對版本時 versionKey 把「2廳 4樓」當影廳拿掉
    const lb = String(label || "").replace(/\s+/g, " ").replace(/(^|\s)數位(?=[^\s\x00-\x7f])/, "$1數位 ").trim() || "一般場";
    const v = m.versions.find((x) => x.label === lb);
    if (v) v.times = [...new Set([...v.times, ...times])].sort();
    else m.versions.push({ label: lb, times: [...times].sort() });
  };
  for (const { html } of pages) {
    for (const sec of html.split(/<section class="tickets_movie_time_box"/).slice(1)) {
      const pid = (/^[^>]*\bid="(\d+)"/.exec(sec) || [])[1];
      const title = ((/class="times_title"[^>]*>([^<]*)</.exec(sec) || [])[1] || "").trim();
      if (pid && title) { const rt0 = /class="movie_rating_system"[^>]*>\s*(\d+)H(\d+)M/.exec(sec); film[pid] = { title, runtime: rt0 ? Number(rt0[1]) * 60 + Number(rt0[2]) : 0, rating: ((/class="running_time"[^>]*>([^<]*)</.exec(sec) || [])[1] || "").trim() }; }
      const d = /class="tickets_date_ing"[^>]*>\s*<span class="tdd_d"[^>]*\bvalue="(\d{4})\/(\d\d)\/(\d\d)"/.exec(sec);
      if (!title || !d) continue;
      const day = `${d[1]}-${d[2]}-${d[3]}`, rt = /class="movie_rating_system"[^>]*>\s*(\d+)H(\d+)M/.exec(sec);
      const rating = ((/class="running_time"[^>]*>([^<]*)</.exec(sec) || [])[1] || "").trim();
      for (const b of sec.split(/class="tickets_date_cs"[^>]*>/).slice(1)) {
        const label = b.slice(0, b.indexOf("<")).trim(), ul = b.slice(0, Math.max(0, b.indexOf("</ul>")));
        const times = [...ul.matchAll(/<li\b[^>]*>\s*(\d{1,2}:\d\d)\s*<\/li>/g)].map((m) => m[1].padStart(5, "0"));
        put(day, { title, runtime: rt ? Number(rt[1]) * 60 + Number(rt[2]) : 0, rating }, label, times);
      }
    }
  }
  // 其他日期：Mac 照網頁點日期的方式向官網要的（ximen-9，一段 <pre class="pk-x" data-pid data-d> 一個日期，內容是官網回的 JSON）
  for (const { html } of pages) {
    for (const x of html.matchAll(/<pre class="pk-x" data-pid="(\d+)" data-d="(\d{4})\/(\d\d)\/(\d\d)">([\s\S]*?)<\/pre>/g)) {
      const f = film[x[1]];
      if (!f) continue;
      let rooms = [];
      try { rooms = JSON.parse(x[5].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&")); } catch (_) { continue; }
      const day = `${x[2]}-${x[3]}-${x[4]}`;
      if ((out[day] || []).some((m) => m.title === f.title)) continue; // 頁面上已經有那一天（第一個放映日）
      for (const r of Array.isArray(rooms) ? rooms : []) {
        const times = (r.TimeList || []).map((t) => String(t.Time || "").trim()).filter((t) => /^\d{1,2}:\d\d$/.test(t)).map((t) => t.padStart(5, "0"));
        put(day, f, String(r.RoomName_CodeName || "").trim(), times);
      }
    }
  }
  return out;
}

/** 中壢光影：官網停用（2026-12 維護公告），片單改公告在 ACCUPASS 活動通。Mac 用 curl 讀主辦單位頁（zl-acc），
 *  頁面裡的資料有每一場活動：「【銀色冬季】12/11 片名 English + 映後座談」、開始時間（UTC）。工作坊、導讀課這類不是放映的不收 */
export function zl(pages) {
  const s = {};
  const html = (pages.find((p) => /accupass\.com/.test(p.html.slice(0, 300))) || {}).html || "";
  let data = "";
  for (const m of html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)) { try { data += JSON.parse(m[1]); } catch (_) {} }
  for (const m of data.matchAll(/"name":"((?:[^"\\]|\\.)*)","startDateTime":"(\d{4}-\d\d-\d\dT\d\d:\d\d):\d\d","endDateTime":"[^"]*","timeZone":8/g)) {
    let name = tidy(JSON.parse(`"${m[1]}"`));
    const tag = /^【([^】]*)】/.exec(name);
    if (!tag || /教育|推廣|工作坊|講座|課|導讀|研習|營/.test(tag[1])) continue;
    name = name.slice(tag[0].length).replace(/^\s*\d{1,2}\/\d{1,2}\s*/, "");
    const talk = /\+\s*映後(座談|QA|Q&A)/i.test(name);
    name = name.replace(/\s*\+\s*映後.*$/i, "").trim();
    // 中文片名後面接英文片名（英文裡也可能有全形冒號）：只留中文那段
    const zh = /^(.*?[\u3000-\u9fff\uff00-\uffef])\s+(?=[A-Za-z0-9])/.exec(name);
    const title = (zh ? zh[1] : name).trim();
    // 片長不填：活動時間含映後座談，不是片長（App 照電影資料的片長）
    const at = new Date(Date.parse(m[2] + ":00Z") + 8 * 3600e3).toISOString();
    add(s, at.slice(0, 10), title, 0, "", lab(talk ? "映後座談" : ""), at.slice(11, 16));
  }
  return s;
}

export const MAC_SITES = {
  // 喜樂今日：2026-12-10 照官網（場次表＋其他日期向官網要的 ximen-9）跟場次通逐天比，12/10–12/15 每一場都一樣（只有一場片名多寫「(特別場)」），官網還多了已開賣的 12/16 以後，使用者同意放進 App
  ximen: ["century-ximen", ximen],
  // 新月豪華（luna）先不用：2026-12-10 官網 53 場、開眼 54 場只有 39 場一樣（高寮大劫、神隱少女、袒裎相見的時間整組不同），併起來會兩邊混在一起
  um: ["at-t07704", um],
  ace: ["at-t04428", ace],
  tt: ["at-t02e04", tt],
  ucc: ["at-t04424", ucc],
  // 美麗新：Mac 每部片點開每個日期抄下來（vs.applescript 的 miranew）；2026-12-10 台茂 38/38、大直 39/39 場跟開眼一樣（開眼多的 7 場是 Mac 讀的時候已經開演、官網不列的早場）
  "mn-1004": ["at-t03301", mn],
  "mn-1005": ["at-t02d06", mn],
  // 國家影視聽中心（tfai）：開眼沒有，不在這裡；資料流程放進官網來源那一份（tools/tw.mjs 的 tfaiMac，App 端 core.EXTRA）
  // 威尼斯（vn）先不用：2026-12-10 那一輪只存到今天的第 1 頁（共 5 頁），只有開眼的 1/4；vs.applescript 已改成翻頁、帶日期，等新的一輪核對過再開
  // 環球中華（uch）、嘉年華（jn）：2026-12-10 那一輪只存到「請選擇觀看日期」那一頁（日期寫成 2026.12.10，沒認出是日期選單）；vs.applescript 已改，等有場次的頁面再寫解析
  // 中壢光影：官網停用，照 ACCUPASS 活動通的片單（開眼沒有這間的場次；2026-12-11 起）
  zl: ["at-t03312", zl],
  // 喜樂今日（ximen）、中壢光影（zl）：官網憑證有問題，Safari 打不開；改由 run.sh 用 curl -k 讀（站長同意的），等頁面再寫解析
};

/** 已經有解析、但還在試用（時間跟開眼還沒對過）的：狀況頁（tools/mac.mjs report）解析一次、今天跟開眼比，不放進 App */
export const MAC_TRIAL = { luna, vn, uch, jn };
