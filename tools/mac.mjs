// 站長的 Mac Mini 讀的官網場次（秀泰、新光、威秀擋雲端機房，住家網路的一般 Safari 讀得到；Mac 端程式在 tools/mac/）。
// Mac 每小時把原始內容傳到網頁伺服器（web/push.js 的 handleMac），這裡用金鑰 MAC_KEY 拿回來：
//   node tools/mac.mjs fetch <資料夾>            下載各來源（6 小時內的才算數）：st.json（秀泰）、sk-<影城>.html（新光）、vs-<影城>.html（威秀），
//                                                 讀到的時間寫在 <來源>.at；沒有金鑰或伺服器讀不到就什麼都不做
//   node tools/mac.mjs parse <資料夾> <輸出檔>      把新光（sk-*.html）、威秀（vs-*.html）的場次頁整理成跟 showtimes.json 一樣的格式（片名、版本統一寫法）
//   node tools/mac.mjs merge <資料夾> <showtimes.json> [上一份 showtimes.json]  同上，直接併進 showtimes.json（影城代碼照場次通）
//   node tools/mac.mjs stale <showtimes.json>     秀泰、威秀、新光、喜樂、百老匯、中影、票捷官網資料超過 26 小時沒更新：把那幾間拿掉（App 照舊只用場次通），不要讓舊場次一直留著
import fs from "node:fs";
import zlib from "node:zlib";

const API = process.env.MAC_API || "https://app.twmovietime.workers.dev/api/mac";
const FRESH = 6 * 3600e3, ST_STALE = 26 * 3600e3;
const [cmd, a1, a2, a3] = process.argv.slice(2);
import { MAC_SITES, MAC_TRIAL } from "./mac-sites.mjs";
const read = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return null; } };


// 官網的影城代號 → 場次通的影城代碼。威秀官網的 detail.aspx?id=N（MUVIE 是 detail2.aspx，記成 mN），新光是 cinemaId。
// 場次通的地址有幾間是錯的（台中大遠百寫成新光的地址），所以不用地址對，直接列；新開的影城對不到會在記錄裡列出來
export const MAC_CINEMA = {
  "vs-1": "vscinemas-xinyi", "vs-2": "vscinemas-jingzhan", "vs-4": "vscinemas-banciao", "vs-5": "vscinemas-linkou",
  "vs-7": "vscinemas-hsinchu", "vs-9": "vscinemas-hsinchu-bigcity", "vs-10": "vscinemas-toufen", "vs-11": "vscinemas-taichung",
  "vs-15": "vscinemas-tainan", "vs-16": "vscinemas-tainan-nanfang", "vs-18": "vscinemas-kaohsiung", "vs-20": "vscinemas-taoyuan",
  "vs-21": "vscinemas-hualien", "vs-22": "vscinemas-tainan-focus", "vs-25": "vscinemas-zhonghe", "vs-26": "vscinemas-taichung-ifg",
  "vs-28": "vscinemas-xindian", "vs-29": "vscinemas-taoyuan-tg", "vs-31": "vscinemas-ximen", "vs-34": "vscinemas-nangang",
  "vs-m12": "vscinemas-muvie-taichung", "vs-m23": "vscinemas-muvie-taipei",
  "sk-1001": "skcinemas-lionforest", "sk-1002": "skcinemas-tainan", "sk-1003": "skcinemas-taichung", "sk-1004": "skcinemas-taoyuan", "sk-1005": "skcinemas-tianmu",
};
// Mac 用 Safari 讀的其他影城（tools/mac/vs.applescript 的清單）：[檔名開頭, 名稱, 開眼影城代碼（比對用，沒有就留空）]
const MAC_OTHERS = [
  ["uch", "環球中華", "t04501"], ["jn", "嘉年華", "t05502"], ["luna", "新月豪華", "t03905"], ["mn-1004", "美麗新台茂", "t03301", "美麗新"], ["mn-1005", "美麗新大直皇家", "t02d06", "美麗新"], ["ximen", "喜樂今日", ""] /* 照官網放進 App（century-ximen，見 tools/mac-sites.mjs 的 MAC_SITES） */,
  ["um", "高雄環球", "t07704"], ["vn", "威尼斯", "t03303"], ["tfai", "國家影視聽中心", ""], ["ucc", "全球", "t04424"], ["zl", "中壢光影", "t03312"],
  ["ace", "王牌", "t04428"], ["tt", "三重天台", "t02e04"], ["es", "誠品電影院", "t02a08"], ["yl", "員林影城", "t04703"],
];
// 頁面標題要對得上才採用（MUVIE 台中的 detail2.aspx?id=12 會回台北松仁的頁面，2026-12-10 發現；台中的代號還要找）
const PAGE_NAME = { "vs-m12": /台中|TIGER/i, "vs-m23": /松仁/ };
const VS_RATING = { general: "普遍級", childview: "保護級", bigchild: "輔12級", teenager: "輔15級", adult: "限制級" };
const SK_RATING = { 0: "普遍級", 6: "保護級", 12: "輔12級", 15: "輔15級", 18: "限制級" };
const ent = (s) => String(s || "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const text = (s) => ent(String(s || "").replace(/<[^>]*>/g, " ")).replace(/[\s\u3000]+/g, " ").trim();
/** 只有月、日：取離今天最近的那一年（12 月讀到 01/09 是明年） */
const dayOf = (mm, dd, today) => {
  const y = Number(today.slice(0, 4));
  const c = [y - 1, y, y + 1].map((yy) => `${yy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`);
  return c.sort((a, b) => Math.abs(Date.parse(a) - Date.parse(today)) - Math.abs(Date.parse(b) - Date.parse(today)))[0];
};
const addDay = (day, n = 1) => new Date(Date.parse(day + "T00:00:00Z") + n * 86400e3).toISOString().slice(0, 10);
// ── 統一寫法：片名跟場次通對齊（半形標點），版本照秀泰官網的「形式 語言」（數位 英語、IMAX 日語）──
// 場次通把威秀的語言拿掉（同一部片只有一種語言時「數位(英)」只寫「數位」），這裡留著，資訊比較完整
const LANG = { 國: "華語", 華: "華語", 英: "英語", 日: "日語", 韓: "韓語", 法: "法語", 粵: "粵語", 泰: "泰語", 西班牙: "西班牙語", 多元語: "多元語", 台: "台語", 德: "德語", 義: "義大利語" };
export const tidyTitle = (s) => String(s || "").normalize("NFKC").replace(/_/g, " ").replace(/\s*:\s*/g, ":").replace(/，/g, ",").replace(/[\s\u3000]+/g, " ").trim();
/** 威秀：「IMAX 夜貓場(英)」→「IMAX 夜貓場 英語」；沒寫語言的照原樣 */
export function vsLabel(s) {
  const m = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(String(s || "").trim());
  return m ? [m[1].trim(), LANG[m[2]] || m[2]].filter(Boolean).join(" ") : String(s || "").trim() || "一般場";
}
/** 新光：「日語版」→「數位 日語」、「國語版」→「數位 華語」、「DolbyVisionAtmos日語版」→「DolbyVisionAtmos 日語」、「LUXE｜INFINITY VISION」→「LUXE INFINITY VISION」、「B．O．X」→「B.O.X」 */
export function skLabel(s) {
  let t = String(s || "").normalize("NFKC").replace(/[｜|]/g, " ").replace(/-/g, " ").replace(/\s+/g, " ").trim();
  t = t.replace(/^特別場(?=\S)/, "特別場 ");
  const lang = /(國語|英語|日語|韓語|粵語|法語|台語)版$/.exec(t);
  if (lang) t = t.slice(0, -3).trim();
  if (/黑白版$/.test(t)) t = ("黑白版 " + t.slice(0, -3).trim()).trim();
  t = t.replace(/^數位版$/, "數位");
  if (!t || t === "黑白版") t = [t, "數位"].filter(Boolean).join(" ");
  return [t, lang ? lang[1].replace("國語", "華語") : ""].filter(Boolean).join(" ");
}
const add = (schedules, day, title, rating, label, time) => {
  const list = schedules[day] || (schedules[day] = []);
  let m = list.find((x) => x.title === title);
  if (!m) list.push((m = { title, runtime: 0, rating, versions: [] }));
  if (!m.rating && rating) m.rating = rating;
  let v = m.versions.find((x) => x.label === label);
  if (!v) m.versions.push((v = { label, times: [] }));
  if (v.times.indexOf(time) < 0) v.times.push(time);
};
/** 威秀影城頁（theater/detail.aspx）：上面一排日期（#movieTimeN），下面每天一個 article：片名 h1（span 的 class 是分級）、版本 h4、時間 li */
export function parseVs(html, today) {
  const days = {};
  for (const m of html.matchAll(/href="#(movieTime-?\d+)"[^>]*>\s*(\d{1,2})\/(\d{1,2})/g)) days[m[1]] = dayOf(m[2], m[3], today);
  const schedules = {};
  const parts = html.split(/<article id="(movieTime-?\d+)"/);
  for (let i = 1; i < parts.length; i += 2) {
    const day = days[parts[i]];
    if (!day || day < addDay(today, -1)) continue;
    const body = parts[i + 1].split(/<\/article>/)[0];
    let title = "", rating = "", label = "";
    for (const t of body.matchAll(/<h1>([\s\S]*?)<\/h1>|<h4>([\s\S]*?)<\/h4>|<li[^>]*>\s*<a[^>]*>\s*(\d{1,2}:\d\d)\s*(<mark>[^<]*隔日)?/g)) {
      if (t[1] != null) {
        const cls = /<span class="([a-z]+)"/.exec(t[1]);
        rating = (cls && VS_RATING[cls[1]]) || "";
        title = tidyTitle(text(t[1].replace(/<span[\s\S]*$/, "")));
        label = "";
      } else if (t[2] != null) label = vsLabel(text(t[2]));
      else if (title && t[3]) {
        // 凌晨場寫成「00:20(隔日)」、排在前一天：跟場次通一樣記在實際開演的那一天
        const d = t[4] ? addDay(day) : day;
        if (d >= today) add(schedules, d, title, rating, label || "一般場", t[3].padStart(5, "0"));
      }
    }
  }
  return schedules;
}
/** 新光影城頁（Sessions?cinemaId=）：一部片一段（分級圖 age_N、片名 h3），底下每個日期一組：日期 h5、版本的標籤、時間按鈕 */
export function parseSk(html, today) {
  const schedules = {};
  for (const film of html.split(/<div class="pt-5 pb-3">/).slice(1)) {
    const h3 = /<h3[^>]*>([\s\S]*?)<\/h3>/.exec(film);
    if (!h3) continue;
    const title = tidyTitle(text(h3[1]));
    const age = /age_(\d+)\.png/.exec(film);
    const rating = (age && SK_RATING[age[1]]) || "";
    for (const g of film.split(/<div class="me-2 mt-4">/).slice(1)) {
      const d = /(\d{2})-(\d{2}) \(週/.exec(g);
      if (!d) continue;
      const day = dayOf(d[1], d[2], today);
      if (day < today) continue;
      const label = [...g.matchAll(/<span class="badge[^"]*">([\s\S]*?)<\/span>/g)].map((b) => skLabel(text(b[1]))).join(" ") || "一般場";
      for (const t of g.matchAll(/data-sessionId="\d+"[\s\S]*?<strong>\s*(\d{1,2}:\d\d)\s*<\/strong>/g)) add(schedules, day, title, rating, label, t[1].padStart(5, "0"));
    }
  }
  return schedules;
}

/** 資料夾裡的威秀、新光場次頁整理成 { 場次通的影城代碼: { schedules, at } } */
function parseDir(dir) {
  const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const cinemas = {}, miss = [], log = [], wrong = [];
  let at = 0;
  for (const f of fs.existsSync(a1) ? fs.readdirSync(a1).sort() : []) {
    const m = /^((vs|sk)-m?\d+)\.html$/.exec(f);
    if (!m) continue;
    const id = MAC_CINEMA[m[1]];
    if (!id) { miss.push(m[1]); continue; }
    const html = fs.readFileSync(`${a1}/${f}`, "utf8");
    const title = text((/<title>([\s\S]*?)<\/title>/i.exec(html) || [])[1]);
    // 頁面開頭記著實際的網址（vs.applescript）：id 要跟檔名對得上
    const href = (/^<!-- (\S+) -->/.exec(html) || [])[1] || "";
    const wantId = m[1].replace(/^vs-m?/, "");
    if (m[2] === "vs" && href && !new RegExp(`detail${m[1].startsWith("vs-m") ? "2" : ""}\\.aspx\\?id=${wantId}$`, "i").test(href)) { wrong.push(id); log.push(`${m[1]} 存到的是 ${href}，不用`); continue; }
    if (PAGE_NAME[m[1]] && !PAGE_NAME[m[1]].test(title)) { wrong.push(id); log.push(`${m[1]} 頁面是「${title}」，不是這一間，不用`); continue; }
    const schedules = m[2] === "vs" ? parseVs(html, today) : parseSk(html, today);
    for (const list of Object.values(schedules)) for (const x of list) for (const v of x.versions) v.times.sort();
    const n = Object.values(schedules).flat().reduce((a, x) => a + x.versions.reduce((b, v) => b + v.times.length, 0), 0);
    if (!n) { log.push(`${m[1]} 0 場`); continue; }
    cinemas[id] = { schedules, at: Number(fs.readFileSync(`${a1}/${m[1]}.at`, "utf8")) || 0 };
    at = Math.max(at, cinemas[id].at);
  }
  // 其他擋雲端的影城（tools/mac-sites.mjs）：同一間的幾頁一起解析
  const files = fs.existsSync(a1) ? fs.readdirSync(a1) : [];
  for (const [pre, [id, parse]] of Object.entries(MAC_SITES)) {
    // 美麗新一間一頁：mn-1004.html
    const names = files.filter((f) => new RegExp(`^${pre}(-(\\d+|acc))?\\.html$`).test(f)).sort((x, y) => parseInt(x.slice(pre.length + 1)) - parseInt(y.slice(pre.length + 1)));
    if (!names.length) continue;
    let schedules = {};
    try { schedules = parse(names.map((f) => ({ n: f, html: fs.readFileSync(`${a1}/${f}`, "utf8") })), today); } catch (e) { log.push(`${pre} 解析失敗`); continue; }
    for (const d of Object.keys(schedules)) if (d < today) delete schedules[d];
    for (const list of Object.values(schedules)) for (const x of list) for (const v of x.versions) v.times.sort();
    const n = Object.values(schedules).flat().reduce((a, x) => a + x.versions.reduce((b, v) => b + v.times.length, 0), 0);
    if (!n) { log.push(`${pre} 0 場`); continue; }
    const t = Math.max(0, ...names.map((f) => Number((fs.existsSync(`${a1}/${f.replace(/\.html$/, ".at")}`) && fs.readFileSync(`${a1}/${f.replace(/\.html$/, ".at")}`, "utf8")) || 0)));
    cinemas[id] = { schedules, at: t };
    log.push(`${pre} ${Object.keys(schedules).length} 天 ${n} 場`);
  }
  return { cinemas, at, wrong, note: `${miss.length ? `；對不到場次通的影城 ${miss.join("、")}` : ""}${log.length ? `；${log.join("、")}` : ""}` };
}
if (cmd === "parse") {
  const { cinemas, at, note } = parseDir(a1);
  fs.writeFileSync(a2, JSON.stringify({ updated: at || Date.now(), cinemas }) + "\n");
  console.log(`Mac Mini 威秀、新光：整理出 ${Object.keys(cinemas).length} 間${note}`);
} else if (cmd === "merge") {
  // 併進 showtimes.json（App 端威秀以官網為主、場次通補；新光整天照官網）。這次沒傳的影城沿用上一份（at 是官網讀到的時間，太舊的由 stale 拿掉）
  const { cinemas, wrong, note } = parseDir(a1);
  const out = read(a2) || { updated: Date.now(), cinemas: {} };
  out.cinemas = out.cinemas || {};
  const prev = read(a3);
  let kept = 0;
  for (const [id, c] of Object.entries(prev?.cinemas || {})) if ((/^(vscinemas|skcinemas)-/.test(id) || Object.values(MAC_SITES).some(([x]) => x === id)) && !cinemas[id] && !out.cinemas[id] && Date.now() - (Number(c.at) || 0) <= ST_STALE) { out.cinemas[id] = c; kept++; }
  Object.assign(out.cinemas, cinemas);
  try { fs.writeFileSync(`${a1}/wrong.json`, JSON.stringify(wrong)); } catch (_) {}
  for (const id of wrong) if (!cinemas[id]) delete out.cinemas[id]; // 頁面不是這一間：連上一份一起拿掉（App 改用場次通）
  fs.writeFileSync(a2, JSON.stringify(out) + "\n");
  console.log(`Mac Mini 威秀、新光和其他影城：這次整理出 ${Object.keys(cinemas).length} 間、沿用上一份 ${kept} 間${note}`);
} else if (cmd === "fetch") {
  const key = process.env.MAC_KEY || "";
  if (!key) { console.log("Mac Mini：沒有金鑰（MAC_KEY），略過"); process.exit(0); }
  fs.mkdirSync(a1, { recursive: true });
  const H = { authorization: `Bearer ${key}`, "user-agent": "data-fetch" };
  let idx;
  try {
    const r = await fetch(`${API}/index`, { headers: H, signal: AbortSignal.timeout(30000) });
    if (r.status !== 200) { console.log(`Mac Mini：伺服器回應 ${r.status}，略過`); process.exit(0); }
    idx = await r.json();
  } catch (e) { console.log(`Mac Mini：讀不到伺服器（${e.message}），略過`); process.exit(0); }
  fs.writeFileSync(`${a1}/idx.json`, JSON.stringify(idx || {})); // 每份最後傳上來的時間（狀況頁看哪一間多久沒存到：report）
  const got = [], old = [], want = [];
  for (const [src, v] of Object.entries(idx || {})) {
    if (!/^(st|sk-\d+|vs-m?\d+|(?:uch|jn|luna|mn|ximen|um|vn|tfai|ucc|zl|ace|tt|es|lux|yl|vsi|vsx)-(?:\d+|diag|acc|s\d)|log)$/.test(src)) continue; // 雲端讀不到的十幾間（tools/mac/vs.applescript；解析在 tools/mac-sites.mjs）
    // 站長用捷徑從 Facebook 分享上傳的場次圖（<代號>-s1…s4，一週一次）：三天內的都拿，資料流程停過幾小時也不會漏
    if (Date.now() - (Number(v.at) || 0) > (/-s\d$/.test(src) ? 3 * 864e5 : FRESH)) { old.push(src); continue; }
    want.push(src);
  }
  const save = (src, raw, at) => {
    const body = raw[0] === 0x1f && raw[1] === 0x8b ? zlib.gunzipSync(raw) : raw; // Mac 傳的是 gzip；捷徑傳的圖片是原檔
    fs.writeFileSync(`${a1}/${src}${src === "st" ? ".json" : src === "log" ? ".txt" : /-s\d$/.test(src) ? ".jpg" : ".html"}`, body);
    fs.writeFileSync(`${a1}/${src}.at`, String(at));
    got.push(src);
  };
  // 先一次打包拿（/bundle：一個請求很多份，省網頁伺服器每天的請求數；格式見 web/push.js 的 PushHub.mac）。
  // 伺服器還是舊版（404）、中途斷掉、哪一份沒在裡面：剩下的照舊一份一份拿，結果一樣。
  const BUNDLE_BYTES = 16e6, BUNDLE_N = 150;
  for (let i = 0, off = false; i < want.length && !off && !process.env.MAC_NO_BUNDLE; ) {
    const part = [];
    for (let sum = 0; i < want.length && part.length < BUNDLE_N; i++) {
      const n = Number(idx[want[i]].n) || 0;
      if (part.length && sum + n > BUNDLE_BYTES) break;
      part.push(want[i]); sum += n;
    }
    try {
      const r = await fetch(`${API}/bundle?ids=${part.join(",")}`, { headers: H, signal: AbortSignal.timeout(120000) });
      if (r.status !== 200) { off = true; break; }
      const buf = Buffer.from(await r.arrayBuffer());
      for (let p = 0; p + 4 <= buf.length; ) {
        const hl = buf.readUInt32BE(p);
        if (hl > 1000 || p + 4 + hl > buf.length) break;
        const h = JSON.parse(buf.subarray(p + 4, p + 4 + hl).toString("utf8"));
        p += 4 + hl;
        if (h.end) break;
        const n = Number(h.n);
        if (!Number.isInteger(n) || n <= 0 || p + n > buf.length) break; // 斷在半路：這一份不要
        if (part.includes(h.id) && !got.includes(h.id)) { try { save(h.id, buf.subarray(p, p + n), Number(h.at) || idx[h.id].at); } catch (_) {} }
        p += n;
      }
    } catch (_) { off = true; }
  }
  for (const src of want) {
    if (got.includes(src)) continue;
    try {
      const r = await fetch(`${API}/get/${src}`, { headers: H, signal: AbortSignal.timeout(60000) });
      if (r.status !== 200) continue;
      save(src, Buffer.from(await r.arrayBuffer()), Number(r.headers.get("x-at")) || idx[src].at);
    } catch (_) {}
  }
  const at = Math.max(0, ...Object.values(idx || {}).map((v) => Number(v.at) || 0));
  // Mac 那一輪的 log 最後幾行（哪一間被擋、存了幾頁）
  if (fs.existsSync(`${a1}/log.txt`)) console.log(`Mac Mini 的 log（最後 25 行）：\n${fs.readFileSync(`${a1}/log.txt`, "utf8").trim().split("\n").slice(-25).join("\n")}`);
  // 威秀沒讀到時 Mac 留的診斷（清單頁 vsi、影城頁 vsx）：印出來，不用到 Mac 上看就知道官網回了什麼
  for (const c of ["vsi", "vsx"]) { try { if (got.includes(c + "-diag") && at - (Number(idx[c + "-diag"]?.at) || 0) < 45 * 60e3) console.log(`威秀診斷 ${c}：` + ((/<pre id=diag>([\s\S]*?)<\/pre>/.exec(fs.readFileSync(`${a1}/${c}-diag.html`, "utf8")) || [])[1] || "").slice(0, 900)); } catch (_) {} }
  console.log(`Mac Mini：最後一次上傳 ${at ? new Date(at + 8 * 3600e3).toISOString().slice(5, 16).replace("T", " ") : "沒有"}；拿到 ${got.length} 份（${got.join("、")}）${old.length ? `；太舊不用 ${old.length} 份` : ""}`);
} else if (cmd === "report") {
  // 管理員專區「Mac Mini 抓取狀況」：一間一行（最後存到、頁數、App 用到的今天場次、狀態、Mac 那一輪怎麼說），加上 Facebook 讀圖和 Mac 的 log
  // node tools/mac.mjs report <Mac 資料夾> <showtimes.json> <official.json> <開眼 at.json> <fbsched.json> <輸出> [上一份輸出]
  const [, dir, stPath, offPath, atPath, fbPath, outPath, prevPath] = process.argv.slice(2);
  // 試用中的影城每天記一筆比對（官網幾場、開眼幾場、相同幾場、哪幾部片時間不同），留 14 天：
  // 一天只記第一次比得到的那一輪（白天越晚，官網越常把已開演的場次拿掉，比較不準）
  const prevDaily = (read(prevPath || "") || {}).daily || {};
  const daily = {};
  const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const idx = read(`${dir}/idx.json`) || {}, st = read(stPath) || {}, off = read(offPath) || {}, atd = read(atPath)?.days || {}, fb = read(fbPath) || {};
  const wrong = read(`${dir}/wrong.json`) || [];
  const logLines = fs.existsSync(`${dir}/log.txt`) ? fs.readFileSync(`${dir}/log.txt`, "utf8").trim().split("\n") : [];
  // Mac 那一輪各間的結果：Safari 那一行「威秀：20/22 間；環球中華：10 頁；…」、curl 那一行「秀泰:200 新光1001:200 … 樂聲:200,12部」
  const said = {};
  const lastSafari = [...logLines].reverse().find((l) => /威秀：(\d+\/\d+ 間|被擋了)/.test(l)) || "";
  for (const part of lastSafari.replace(/^.*?(?=威秀：)/, "").split("；")) { const i = part.indexOf("："); if (i > 0) said[part.slice(0, i).trim()] = part.slice(i + 1).trim(); }
  const lastCurl = [...logLines].reverse().find((l) => /秀泰:/.test(l)) || "";
  for (const tok of lastCurl.split(/\s+/)) { const m = /^(秀泰|新光\d+|樂聲|喜樂今日|中壢光影):(.+)$/.exec(tok); if (m) said[m[1]] = m[2] === "200" ? "存好了" : m[2].replace(/^200,/, m[1] === "樂聲" ? "存好了，介紹頁 " : "存好了，另外 "); }
  const timesOn = (sch, day) => (sch?.[day] || []).reduce((a, x) => a + x.versions.reduce((b, v) => b + v.times.length, 0), 0);
  const pagesOf = (code) => Object.entries(idx).filter(([k]) => k === code || k.startsWith(code + "-"));
  const fresh = (t) => Date.now() - t <= FRESH;
  const rows = [];
  const push = (g, code, name, id, how) => {
    const pg = pagesOf(code), at = Math.max(0, ...pg.map(([, v]) => Number(v.at) || 0)), n = pg.filter(([, v]) => fresh(Number(v.at) || 0)).length;
    const r = { g, code, name, id: id || "", at, pages: n, today: 0, state: "", note: "", mac: said[name] || "" };
    if (/被擋|Access Denied|403/.test(r.mac)) r.state = "block";
    else if (!n) r.state = "miss";
    else if (id && wrong.includes(id)) { r.state = "wrong"; r.note = "存到的不是這一間的頁面，不用"; }
    how(r);
    // Mac 一頁都沒存到時留的診斷（vs.applescript 的 diag）：標題和頁面開頭幾句
    const dg = fs.existsSync(`${dir}/${code}-diag.html`) ? (() => { try { return JSON.parse((/<pre id=diag>([\s\S]*?)<\/pre>/.exec(fs.readFileSync(`${dir}/${code}-diag.html`, "utf8")) || [])[1] || "null"); } catch (_) { return null; } })() : null;
    if (dg) r.diag = `「${String(dg.title || "").slice(0, 40)}」${dg.href && dg.href !== "about:blank" ? ` ${String(dg.href).slice(0, 80)}` : ""}；圖 ${dg.imgs || 0} 張（大圖 ${(dg.big || []).length}）；開頭：${String(dg.text || "").slice(0, 160)}`;
    rows.push(r);
  };
  const used = (getSch, atOf) => (r) => {
    const t = atOf();
    if (r.state === "wrong") return;
    r.today = timesOn(getSch(), today);
    if (t && Date.now() - t <= ST_STALE) r.state = r.state === "block" || r.state === "miss" ? r.state : "use";
    else if (!r.state) r.state = "old";
  };
  // 秀泰：一份 st.json 有全部影城
  const stIds = Object.keys(st.cinemas || {}).filter((k) => /^showtimes-/.test(k));
  push("秀泰", "st", "秀泰", "", (r) => {
    used(() => null, () => Number(st.stAt) || 0)(r);
    r.today = stIds.reduce((a, id) => a + timesOn(st.cinemas[id].schedules, today), 0);
    r.note = `${stIds.length} 間影城`;
  });
  for (const [code, id] of Object.entries(MAC_CINEMA)) {
    const sk = code.startsWith("sk-");
    push(sk ? "新光" : "威秀", code, sk ? `新光${code.slice(3)}` : code, id, used(() => st.cinemas?.[id]?.schedules, () => Number(st.cinemas?.[id]?.at) || 0));
    if (!sk) rows[rows.length - 1].mac = said["威秀"] ? `威秀 ${said["威秀"]}` : "";
  }
  push("其他", "lux", "樂聲", "lux", used(() => off.cinemas?.lux?.schedules, () => (off.cinemas?.lux ? Number(off.updated) || Date.now() : 0)));
  for (const [code, name, atId, logName] of MAC_OTHERS) {
    if (logName && said[logName] && !said[name]) said[name] = said[logName]; // Mac 的紀錄只寫一個名字（美麗新）
    const site = MAC_SITES[code];
    push("其他", code, name, site ? site[0] : code === "tfai" ? "tfai" : code === "es" ? "eslite" : "", (r) => {
      // 國家影視聽中心：開眼沒有，放在官網來源那一份（official.json，tools/tw.mjs 的 tfaiMac）
      if (code === "tfai") return used(() => off.cinemas?.tfai?.schedules, () => (off.cinemas?.tfai ? Number(off.updated) || Date.now() : 0))(r);
      // 誠品：同樣在 official.json；Mac 沒讀到時裡面是開眼的場次
      if (code === "es") { used(() => off.cinemas?.eslite?.schedules, () => (off.cinemas?.eslite ? Number(off.updated) || Date.now() : 0))(r); if (/開眼/.test(off.cinemas?.eslite?.notice || "")) r.note = "現在用開眼的場次"; return; }
      if (site) return used(() => st.cinemas?.[site[0]]?.schedules, () => Number(st.cinemas?.[site[0]]?.at) || 0)(r);
      if (r.state) return;
      r.state = "trial";
      const parse = MAC_TRIAL[code];
      if (!parse) { r.note = code === "yl" ? "Facebook 讀圖（見下面）" : "還沒寫解析"; return; }
      // 試用中、已經有解析的：解析一次，今天跟開眼比
      const names = fs.readdirSync(dir).filter((f) => new RegExp(`^${code}(-\\d+)?\\.html$`).test(f));
      let sch = {};
      try { sch = parse(names.map((f) => ({ n: f, html: fs.readFileSync(`${dir}/${f}`, "utf8") })), today); } catch (_) { r.note = "解析失敗"; return; }
      const mine = new Set((sch[today] || []).flatMap((x) => x.versions.flatMap((v) => v.times)));
      const atToday = atId ? atd[atId]?.[today]?.movies || [] : [];
      const theirs = new Set(atToday.flatMap((x) => x.versions.flatMap((v) => v.times)));
      r.today = mine.size;
      r.cmp = atId ? { mine: mine.size, at: theirs.size, same: [...mine].filter((t) => theirs.has(t)).length } : null;
      r.note = `解析出 ${Object.keys(sch).length} 天`;
      // 半夜到清晨開眼還沒有今天的場次（頁面是空的）：這時不算比對，免得看起來全部對不上
      if (r.cmp && !r.cmp.at) { r.cmp = null; r.note += "・開眼還沒有今天的場次，先不比"; }
      // 每天的比對紀錄：照片名比時間（片名兩邊寫法不同的，會兩邊各列一次）
      const hist = { ...(prevDaily[code] || {}) };
      if (r.cmp && !hist[today]) {
        const key = (t) => String(t || "").normalize("NFKC").replace(/[\s:：·・\-－!！?？,，.。'"「」『』()（）]/g, "").toLowerCase();
        const byTitle = (list) => { const o = {}; for (const x of list) { const k = key(x.title); (o[k] = o[k] || { t: x.title, s: new Set() }); for (const v of x.versions) for (const t of v.times) o[k].s.add(t); } return o; };
        const a = byTitle(sch[today] || []), b = byTitle(atToday), diff = [];
        for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
          const x = a[k]?.s || new Set(), y = b[k]?.s || new Set();
          const onlyMine = [...x].filter((t) => !y.has(t)).sort(), onlyAt = [...y].filter((t) => !x.has(t)).sort();
          if (onlyMine.length || onlyAt.length) diff.push({ t: (a[k] || b[k]).t, m: onlyMine, a: onlyAt });
        }
        hist[today] = { t: Date.now(), mine: r.cmp.mine, at: r.cmp.at, same: r.cmp.same, diff: diff.slice(0, 20) }; // t：哪一輪比的；at：開眼幾場
      }
      const keep = Object.keys(hist).sort().slice(-14);
      if (keep.length) daily[code] = Object.fromEntries(keep.map((d) => [d, hist[d]]));
    });
  }
  const up = Math.max(0, ...Object.values(idx).map((v) => Number(v.at) || 0));
  const fbOut = {};
  for (const [code, d] of Object.entries(fb)) fbOut[code] = { name: d.name || code, imgs: d.imgs || 0, got: d.got || 0, hist: (d.hist || []).slice(-8), cmp: d.cmp || [], streak: d.streak ?? null, days: Object.keys(d.days || {}).length };
  fs.writeFileSync(outPath, JSON.stringify({ updated: Date.now(), up, rows, fb: fbOut, log: logLines.slice(-30), daily }));
  console.log(`Mac Mini 抓取狀況：${rows.length} 列，${rows.filter((r) => r.state === "use").length} 間使用中`);
} else if (cmd === "stale") {
  const d = read(a1);
  if (!d || typeof d.cinemas !== "object") process.exit(0);
  const at = Number(d.stAt || d.updated) || 0;
  const ids = Object.keys(d.cinemas).filter((id) =>
    (/^showtimes-/.test(id) && Date.now() - at > ST_STALE) ||
    (/^(ambassador|vscinemas|skcinemas|century|broadway|cmpc|miramar|at)-/.test(id) && Date.now() - (Number(d.cinemas[id].at) || 0) > ST_STALE));
  if (!ids.length) process.exit(0);
  for (const id of ids) delete d.cinemas[id];
  fs.writeFileSync(a1, JSON.stringify(d) + "\n");
  console.log(`官網場次超過 ${ST_STALE / 3600e3} 小時沒更新：拿掉 ${ids.join("、")}，App 照舊用場次通`);
} else if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  console.log("用法：node tools/mac.mjs fetch <資料夾> | parse <資料夾> <輸出檔> | merge <資料夾> <showtimes.json> [上一份] | stale <showtimes.json> | report <資料夾> <showtimes.json> <official.json> <at.json> <fbsched.json> <輸出>");
  process.exit(1);
}
