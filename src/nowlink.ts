// 「現在有什麼可以看」找場次結果的分享連結（/s?nw=1&…）：App（src/main.tsx）和網頁伺服器的分享預覽（web/og.js）共用同一份寫法。
// 分享的是查詢條件，不是當下那份結果：打開的人用最新的場次再查一次。
// 收藏影城、附近在分享前就換成那幾間影城本身（np），打開的人看到的影城才會跟分享的人一樣。
// 縣市、連鎖、特殊廳用固定的短代號（連結短一點；之後畫面上的順序怎麼改都不影響舊連結）。這個檔案不 import 任何東西，伺服器也能直接用。

export interface NowLink {
  dates: string[]; // YYYY-MM-DD
  wins: string[]; // WINDOWS 的 id；空 = 整天
  area: "" | "all"; // all = 全台；空 = 照 cities（cities 也空、只有連鎖 = 全台）
  cities: string[];
  chains: string[]; // 連鎖名稱（CHAINS 的 name，或「獨立影城」）
  picks: string[]; // 影城代號
  formats: string[]; // FORMATS
  films: string[]; // 只找這幾部（片名）；空 = 影城有放的都找
  shows: NowShow[]; // 分享的人勾的那幾場（挑場次分享）；空 = 分享整個查詢結果
}
/** 一場：影城代號、日期（YYYY-MM-DD，凌晨場算前一個營業日）、開演時間（HH:MM）、片名 */
export interface NowShow { c: string; d: string; t: string; f: string }
export const NOW_SHOWS_MAX = 30;

const CITY: Record<string, string> = {
  基隆市: "kl", 台北市: "tp", 新北市: "ntp", 桃園市: "ty", 新竹市: "hc", 新竹縣: "hcc", 苗栗縣: "ml", 台中市: "tc", 彰化縣: "ch", 南投縣: "nt", 雲林縣: "yl",
  嘉義市: "cy", 嘉義縣: "cyc", 台南市: "tn", 高雄市: "ks", 屏東縣: "pt", 宜蘭縣: "il", 花蓮縣: "hl", 台東縣: "tt", 澎湖縣: "ph", 金門縣: "km", 連江縣: "lj",
};
const CHAIN: Record<string, string> = { 威秀: "vs", 秀泰: "st", 國賓: "ab", in89: "in", 新光: "sk", 喜樂時代: "ct", 百老匯: "bw", 美麗新: "mn", 光點: "sp", 獨立影城: "ind" };
const FMT: Record<string, string> = { IMAX: "imax", 杜比: "dolby", "4DX": "4dx", MX4D: "mx4d", ScreenX: "screenx", 巨幕: "giant", LED: "led", 頂級廳: "premium", "3D": "3d" };
const back = (m: Record<string, string>) => { const o: Record<string, string> = {}; for (const k of Object.keys(m)) o[m[k]] = k; return o; };
const CITY_OF = back(CITY), CHAIN_OF = back(CHAIN), FMT_OF = back(FMT);

/** 連結的參數（不含開頭的 ?）。不認得的縣市、連鎖（之後新增、還沒有代號的）直接寫名稱 */
export function nowLinkQuery(q: NowLink): string {
  const enc = (l: string[]) => l.map(encodeURIComponent).join(",");
  const parts = ["nw=1", `nd=${q.dates.map((d) => d.slice(5, 7) + d.slice(8, 10)).join(",")}`];
  if (q.wins.length && q.wins.indexOf("all") < 0) parts.push(`nt=${enc(q.wins)}`);
  if (q.area === "all") parts.push("nr=all");
  else if (q.cities.length) parts.push(`nr=${enc(q.cities.map((c) => CITY[c] || c))}`);
  if (q.chains.length) parts.push(`nc=${enc(q.chains.map((c) => CHAIN[c] || c))}`);
  if (q.picks.length) parts.push(`np=${enc(q.picks)}`);
  if (q.formats.length) parts.push(`nf=${enc(q.formats.map((f) => FMT[f] || f))}`);
  // 片名裡可能有半形逗號：片名之間用「|」隔開（片名本身的「|」拿掉）
  if (q.films.length) parts.push(`nm=${q.films.map((t) => encodeURIComponent(t.replace(/\|/g, " "))).join("|")}`);
  // 勾的場次：影城.月日.時分.第幾部片（片名另外放在 nsm，同一部只寫一次）
  if (q.shows.length) {
    const titles = Array.from(new Set(q.shows.map((x) => x.f)));
    parts.push(`nsm=${titles.map((t) => encodeURIComponent(t.replace(/\|/g, " "))).join("|")}`);
    parts.push(`ns=${q.shows.slice(0, NOW_SHOWS_MAX).map((x) => `${x.c}.${x.d.slice(5, 7)}${x.d.slice(8, 10)}.${x.t.replace(":", "")}.${titles.indexOf(x.f)}`).join(",")}`);
  }
  return parts.join("&");
}

/** 從連結讀回條件；get = 讀一個參數（已經解碼）。today = 台灣今天（YYYY-MM-DD），用來補年份：月日比今天早兩個月以上的算明年 */
export function nowLinkRead(get: (k: string) => string, today: string): NowLink | null {
  if (get("nw") !== "1") return null;
  const list = (k: string, max: number) => String(get(k) || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, max);
  const y = Number(today.slice(0, 4));
  const dates = list("nd", 7).filter((x) => /^\d{4}$/.test(x)).map((md) => {
    const d = `${y}-${md.slice(0, 2)}-${md.slice(2)}`;
    return Date.parse(d) < Date.parse(today) - 60 * 864e5 ? `${y + 1}-${md.slice(0, 2)}-${md.slice(2)}` : d;
  }).filter((d) => !isNaN(Date.parse(d)));
  const nr = list("nr", 30);
  const fullDate = (md: string) => {
    const d = `${y}-${md.slice(0, 2)}-${md.slice(2)}`;
    return Date.parse(d) < Date.parse(today) - 60 * 864e5 ? `${y + 1}-${md.slice(0, 2)}-${md.slice(2)}` : d;
  };
  const showTitles = String(get("nsm") || "").split("|").map((t) => t.trim()).slice(0, NOW_SHOWS_MAX);
  const shows: NowShow[] = [];
  for (const x of list("ns", NOW_SHOWS_MAX)) {
    const m = /^([\w-]{1,40})\.(\d{4})\.(\d{4})\.(\d{1,2})$/.exec(x);
    const f = m ? showTitles[Number(m[4])] : "";
    if (!m || !f || f.length > 80) continue;
    const d = fullDate(m[2]);
    if (isNaN(Date.parse(d))) continue;
    shows.push({ c: m[1], d, t: `${m[3].slice(0, 2)}:${m[3].slice(2)}`, f });
  }
  return {
    dates: Array.from(new Set(dates)).sort(),
    wins: list("nt", 6).filter((x) => /^[a-z]{2,12}$/.test(x)),
    area: nr[0] === "all" ? "all" : "",
    cities: nr[0] === "all" ? [] : nr.map((c) => CITY_OF[c] || c).filter((c) => c.length <= 6),
    chains: list("nc", 12).map((c) => CHAIN_OF[c] || c).filter((c) => c.length <= 12),
    picks: list("np", 120).filter((x) => /^[\w-]{1,40}$/.test(x)),
    formats: list("nf", 9).map((f) => FMT_OF[f] || f).filter((f) => f.length <= 12),
    films: Array.from(new Set(String(get("nm") || "").split("|").map((t) => t.trim()).filter((t) => t && t.length <= 80))).slice(0, 30),
    shows,
  };
}

const dayOf = (d: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (!m) return "";
  return `${+m[2]}/${+m[3]}（${"日一二三四五六"[new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay()]}）`;
};
/** 日期的短寫法：一天「12/11（五）」、連續幾天「12/11–12/13」、不連續「12/11 等 3 天」 */
export function nowLinkDays(dates: string[]): string {
  const ds = dates.slice().sort();
  if (!ds.length) return "";
  if (ds.length === 1) return dayOf(ds[0]);
  const md = (d: string) => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`;
  const run = ds.every((d, i) => !i || Date.parse(d) - Date.parse(ds[i - 1]) === 864e5);
  return run ? `${md(ds[0])}–${md(ds[ds.length - 1])}` : `${md(ds[0])} 等 ${ds.length} 天`;
}
/** 哪些影城的一句話：「台北市、新北市的威秀＋3 間影城」「全台的獨立影城」「5 間影城」 */
export function nowLinkWhere(q: NowLink): string {
  const regional = q.area === "all" || q.cities.length > 0 || q.chains.length > 0;
  const where = q.area === "all" || !q.cities.length ? "全台" : q.cities.length > 3 ? `${q.cities.slice(0, 2).join("、")}等 ${q.cities.length} 個縣市` : q.cities.join("、");
  const head = !regional ? "" : q.chains.length ? `${where}的${q.chains.join("、")}` : `${where}的影城`;
  const picks = q.picks.length ? `${q.picks.length} 間影城` : "";
  return [head, picks].filter(Boolean).join("＋") || "影城";
}
/** 分享預覽、分享文字的標題：「台北市、新北市的威秀・IMAX 場次｜12/11（五）」 */
export function nowLinkTitle(q: NowLink): string {
  if (q.shows.length) {
    const films = Array.from(new Set(q.shows.map((x) => x.f)));
    return `片友挑的 ${q.shows.length} 場《${films[0]}》${films.length > 1 ? `等 ${films.length} 部` : ""}｜${nowLinkDays(Array.from(new Set(q.shows.map((x) => x.d))))}`;
  }
  return `${nowLinkWhere(q)}${nowLinkFilms(q)}${q.formats.length ? `・${q.formats.join("、")} ` : q.films.length ? "的" : ""}場次｜${nowLinkDays(q.dates)}`;
}
/** 選了哪幾部片：「《哥吉拉-0.0》」「《哥吉拉-0.0》等 3 部」；沒選 = 空字串 */
export function nowLinkFilms(q: { films: string[] }): string {
  const f = q.films;
  if (!f.length) return "";
  return `・《${f[0]}》${f.length > 1 ? `等 ${f.length} 部` : ""}`;
}
