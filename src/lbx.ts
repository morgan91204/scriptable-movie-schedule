// 從 Letterboxd 匯入：讀使用者自己從 Letterboxd 下載的匯出檔（Settings → Data → Export Your Data 的那個 .zip，或裡面的幾個 .csv）。
// 檔案只在使用者的瀏覽器裡解開、讀取，不上傳；之後只把「片名、年份」拿去對照台灣片名，使用者確認後才把要匯入的那幾筆送出。
// 匯出檔的格式（2026/11 實際看過的）：
//   ratings.csv  Date,Name,Year,Letterboxd URI,Rating                              （Rating 是 0.5～5 顆星）
//   diary.csv    Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date
//   reviews.csv  Date,Name,Year,Letterboxd URI,Rating,Rewatch,Review,Tags,Watched Date
//   watched.csv  Date,Name,Year,Letterboxd URI
//   watchlist.csv Date,Name,Year,Letterboxd URI                                    （待看清單；Date 是加進去的那一天）
//   lists/*.csv  自己做的片單，一份一個檔（2027/01 實際看過的；檔名可能是 null-數字，名稱要讀裡面的）：
//                第一行「Letterboxd list export v7」，接著 Date,Name,Tags,URL,Description 和一列內容，
//                空一行，再來 Position,Name,Year,URL,Description，一部一列
// 同一部片在不同檔案裡的網址不一樣（一個是片、一個是那一筆日記），所以用「片名＋年份」併在一起。
// 壓縮檔裡還有 likes/、deleted/、orphaned/ 這些資料夾，裡面有同名的檔案（按過愛心的、刪掉的），那些不讀。

export interface LbxItem {
  name: string; // Letterboxd 上的片名（多半是英文）
  year: string; // 首映年
  s: number; // 換算成 1～10 分（半顆星 = 1 分）；0 = 沒評分
  seen: string; // 觀影日期 YYYY-MM-DD；"?" = 標記看過但沒記日期
  views: string[]; // 日記上每一次的觀影日期（重看的也算，不重複，新的在前）
  x: string; // 影評（原文，可能很長、有換行）
}

/** Letterboxd 待看清單的一部：片名、首映年、加進去的日期（YYYY-MM-DD，沒有就空白） */
export interface LbxWant { name: string; year: string; at: string }

/** Letterboxd 上自己做的一份片單：名稱、介紹、日期、照順序的片 */
export interface LbxList { t: string; x: string; at: string; films: { name: string; year: string }[] }

/** 讀 CSV：欄位可以用雙引號包起來，裡面可以有逗號、換行，"" 代表一個引號 */
export function parseCsv(text: string): string[][] {
  const s = String(text || "").replace(/^﻿/, "");
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.length > 1 || row[0] !== "") rows.push(row);
  return rows;
}

/** 解開 .zip 裡指定的幾個檔案（只支援沒壓縮和 deflate 兩種，Letterboxd 的匯出檔就是這兩種）。回傳 路徑 → 內容 */
export async function unzip(buf: ArrayBuffer, want: (path: string) => boolean): Promise<Record<string, Uint8Array>> {
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  // 檔案目錄在最後面：從尾巴往回找「目錄結束」的記號
  let end = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) throw new Error("這不是 zip 檔");
  const count = dv.getUint16(end + 10, true);
  let p = dv.getUint32(end + 16, true);
  const dec = new (globalThis as any).TextDecoder();
  const out: Record<string, Uint8Array> = {};
  for (let n = 0; n < count && p + 46 <= u8.length; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), usize = dv.getUint32(p + 24, true);
    const nameLen = dv.getUint16(p + 28, true), extraLen = dv.getUint16(p + 30, true), commentLen = dv.getUint16(p + 32, true), local = dv.getUint32(p + 42, true);
    const path = dec.decode(u8.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;
    if (!want(path) || usize > 30e6 || local + 30 > u8.length) continue;
    const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
    const raw = u8.subarray(start, start + csize);
    if (method === 0) out[path] = raw;
    else if (method === 8) {
      const DS = (globalThis as any).DecompressionStream;
      if (!DS) throw new Error("這個瀏覽器解不開壓縮檔，請先自己解壓縮，再選裡面的 csv 檔");
      const stream = new (globalThis as any).Blob([raw]).stream().pipeThrough(new DS("deflate-raw"));
      out[path] = new Uint8Array(await new (globalThis as any).Response(stream).arrayBuffer());
    }
  }
  return out;
}

const WANT = ["ratings.csv", "diary.csv", "reviews.csv", "watched.csv", "watchlist.csv"];
/** 這個路徑是不是要讀的那四個檔案之一（在 likes/、deleted/、orphaned/、lists/ 或 Mac 壓縮時多出來的 __MACOSX 裡的不算） */
const wanted = (path: string): string => {
  const parts = path.split("/"), file = parts[parts.length - 1].toLowerCase();
  if (WANT.indexOf(file) < 0 || /^\._/.test(file)) return "";
  if (parts.slice(0, -1).some((d) => /^(likes|deleted|orphaned|lists|__MACOSX)$/i.test(d))) return "";
  return file;
};

/** 是不是自己做的片單（最外層的 lists/ 裡；likes/、deleted/、orphaned/ 裡的不算，likes/lists.csv 是按過愛心的別人的片單） */
const listFile = (path: string): boolean => { const p = path.split("/"), d = p.slice(0, -1); return /\.csv$/i.test(path) && !/^\._/.test(p[p.length - 1]) && /^lists$/i.test(d[d.length - 1] || "") && !d.some((x) => /^(likes|deleted|orphaned|__MACOSX)$/i.test(x)); };
/** 讀一份片單檔；不是片單就回 null */
export function readLbxList(text: string): LbxList | null {
  const rows = parseCsv(text), low = (r: string[]) => r.map((c) => c.trim().toLowerCase());
  if (!/^letterboxd list export/i.test((rows[0] || [""])[0].trim())) return null;
  const at = rows.findIndex((r) => low(r)[0] === "position"), hi = rows.findIndex((r, i) => i > 0 && (at < 0 || i < at) && low(r).indexOf("name") >= 0);
  if (at < 0) return null;
  const cell = (h: string[], r: string[] | undefined, k: string) => { const i = h.indexOf(k); return i < 0 || !r ? "" : String(r[i] || "").trim(); };
  const info = hi > 0 ? low(rows[hi]) : [], one = hi > 0 && hi + 1 < at ? rows[hi + 1] : undefined, head = low(rows[at]);
  const plain = (v: string) => v.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();
  const films = rows.slice(at + 1).map((r) => ({ name: cell(head, r, "name"), year: /^\d{4}$/.test(cell(head, r, "year")) ? cell(head, r, "year") : "" })).filter((f) => f.name);
  return { t: plain(cell(info, one, "name")), x: plain(cell(info, one, "description")), at: okDate(cell(info, one, "date")), films };
}
/** 片單的名稱、介紹放進片刻：太長截掉；介紹有連結或聯絡方式的不帶（片刻不放連結） */
export function lbxListText(l: LbxList, maxT: number, maxX: number): { t: string; x: string; noX: boolean } {
  const cut = (v: string, n: number) => { const c = Array.from(v); return c.length <= n ? v : c.slice(0, n - 1).join("").trim() + "…"; };
  const link = /https?:|www\.|@|\b[a-z0-9-]+\.(com|net|org|tw|it|co|io|me|tv|ly|app|info|cc|gg|link|page|site|xyz|ai|be|jp|uk|us)\b/i.test(l.x);
  return { t: cut(l.t, maxT) || "Letterboxd 片單", x: link ? "" : cut(l.x, maxX), noX: link };
}

/** 0.5～5 顆星 → 1～10 分 */
const toScore = (stars: string): number => { const n = Math.round(Number(stars) * 2); return n >= 1 && n <= 10 ? n : 0; };
const okDate = (d: string): string => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? d : "");

/** 把使用者選的檔案（一個 .zip，或幾個 .csv）整理成一部片一筆。同一部片有好幾筆日記的話：分數用 ratings.csv 的（那是目前的評分），
 *  觀影日期和影評用最新的那一筆 */
export async function readLetterboxd(files: { name: string; data: ArrayBuffer }[]): Promise<{ items: LbxItem[]; want: LbxWant[]; lists: LbxList[] }> {
  const texts: Record<string, string> = {}, lists: LbxList[] = [];
  const addList = (d: Uint8Array) => { const l = readLbxList(dec.decode(d)); if (l && l.films.length) lists.push(l); return !!l; };
  const dec = new (globalThis as any).TextDecoder();
  for (const f of files) {
    if (/\.zip$/i.test(f.name)) {
      const got = await unzip(f.data, (p) => !!wanted(p) || listFile(p));
      // 同名的取路徑最短的那個（最外層的）
      for (const path of Object.keys(got).sort((a, b) => a.length - b.length)) { const k = wanted(path); if (k && !(k in texts)) texts[k] = dec.decode(got[path]); else if (!k && listFile(path)) addList(got[path]); }
    } else if (/\.csv$/i.test(f.name) && addList(new Uint8Array(f.data))) continue; // 只選了片單的檔
    else { const k = wanted(f.name); if (k) texts[k] = dec.decode(new Uint8Array(f.data)); }
  }
  if (!Object.keys(texts).length && !lists.length) throw new Error("裡面找不到 Letterboxd 的資料（ratings.csv、diary.csv、reviews.csv、watched.csv、watchlist.csv）。請選 Letterboxd 匯出的那個 zip 檔。");
  const table = (file: string): Record<string, string>[] => {
    const rows = parseCsv(texts[file] || "");
    if (rows.length < 2) return [];
    const head = rows[0].map((h) => h.trim().toLowerCase());
    return rows.slice(1).map((r) => { const o: Record<string, string> = {}; head.forEach((h, i) => { o[h] = (r[i] || "").trim(); }); return o; }).filter((o) => o.name);
  };
  const items = new Map<string, LbxItem & { at: string }>();
  const get = (r: Record<string, string>) => {
    const key = r.name.toLowerCase() + "|" + (r.year || "");
    let it = items.get(key);
    if (!it) items.set(key, (it = { name: r.name, year: /^\d{4}$/.test(r.year || "") ? r.year : "", s: 0, seen: "", x: "", at: "", views: [] }));
    return it;
  };
  for (const r of table("watched.csv")) { const it = get(r); if (!it.seen) it.seen = "?"; }
  // 日記、影評：照記錄的時間從舊到新讀，後面的蓋掉前面的
  const byDate = (a: Record<string, string>, b: Record<string, string>) => (a["watched date"] || a.date || "").localeCompare(b["watched date"] || b.date || "");
  for (const r of table("diary.csv").sort(byDate)) { const it = get(r); const d = okDate(r["watched date"]); if (d && it.views.indexOf(d) < 0) it.views.unshift(d); if (d) it.seen = d; else if (!it.seen) it.seen = "?"; if (toScore(r.rating)) it.s = toScore(r.rating); }
  for (const r of table("reviews.csv").sort(byDate)) { const it = get(r); const d = okDate(r["watched date"]); if (d && it.views.indexOf(d) < 0) it.views.unshift(d); if (d) it.seen = d; else if (!it.seen) it.seen = "?"; if (toScore(r.rating)) it.s = toScore(r.rating); if (r.review) it.x = r.review; }
  for (const r of table("ratings.csv")) { const it = get(r); if (toScore(r.rating)) it.s = toScore(r.rating); if (!it.seen) it.seen = "?"; it.at = r.date || ""; }
  // 待看清單：已經在上面（看過、評過）的片不算；同一部只留一筆。照加進去的日期新的在前
  const want: LbxWant[] = [], wseen = new Set<string>();
  for (const r of table("watchlist.csv")) {
    const key = r.name.toLowerCase() + "|" + (r.year || "");
    if (items.has(key) || wseen.has(key)) continue;
    wseen.add(key);
    want.push({ name: r.name, year: /^\d{4}$/.test(r.year || "") ? r.year : "", at: okDate(r.date || "") });
  }
  want.sort((a, b) => b.at.localeCompare(a.at));
  const list = Array.from(items.values())
    .sort((a, b) => (b.seen === "?" ? "" : b.seen).localeCompare(a.seen === "?" ? "" : a.seen) || a.name.localeCompare(b.name))
    .map(({ at: _at, ...it }) => ({ ...it, views: it.views.slice().sort().reverse() }));
  lists.sort((a, b) => b.at.localeCompare(a.at));
  return { items: list, want, lists };
}

/** 匯入的影評最多留幾個字（比一般貼文的 140 字寬，伺服器也是這個數字） */
export const LBX_NOTE_MAX = 500;
/** 影評放進片刻的貼文：換行併成空白；超過上限就截掉、結尾加「…」。回傳 { x, cut } （cut = 有沒有被截） */
export function lbxNote(review: string, max: number): { x: string; cut: boolean } {
  const flat = String(review || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim(); // Letterboxd 的影評可以有 <i>、<b> 這類標記：拿掉
  const chars = Array.from(flat);
  return chars.length <= max ? { x: flat, cut: false } : { x: chars.slice(0, max - 1).join("") + "…", cut: true };
}

// ── 匯出：把片刻的片單做成 Letterboxd 匯入用的 CSV（letterboxd.com/import 收的那種）──
// Letterboxd 匯入檔認得的欄位：Title、Year、imdbID、tmdbID、Rating（0.5～5）、Rating10（1～10）、WatchedDate（YYYY-MM-DD）、Rewatch、Tags、Review。
// 這裡用 imdbID＋tmdbID＋Title＋Year＋Rating10＋WatchedDate＋Tags＋Review：有 IMDb 或 TMDB 編號的片 Letterboxd 可以直接認出來，不用靠中文片名去猜。
/** 一次觀影：哪一天看的、在哪裡看（顯示用的名稱）、跟誰一起看（暱稱） */
export interface ExportView { seen: string; place: string; w: string[]; tm?: string; sn?: number /* 影集：看完第幾季 */ }
export interface ExportEntry { k: string; title: string; fid?: string; s: number; x: string; sp?: number; seen: string; views: ExportView[]; tv?: number /* 是影集 */ }
/** 要匯出哪些內容（使用者勾的）。名稱跟 App 裡的欄位一致：分數、哪一天看的、在哪裡看、跟誰一起看、貼文、特典 */
export interface ExportPick { s: boolean; seen: boolean; loc: boolean; w: boolean; x: boolean; gifts: boolean; tops: boolean; grids: boolean; watch: boolean; badges: boolean; lists: boolean }
export interface ExportPost { x: string; sp: number; at: number }
export interface ExportGift { k: string; title: string; kind: string; name: string; cinema: string; d: string }
const csvCell = (v: string): string => (/[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v);
const toCsv = (rows: string[][]): string => rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
type Known = (e: ExportEntry) => { imdb: string; year: string; tm?: number } | null;
/** 給 Letterboxd 的匯入檔：每看一次一列（WatchedDate；第二次以後 Rewatch 標 true），分數每一列都帶，貼文只帶最新一則、放在最近那一次，
 *  在哪裡看放 Tags。沒勾「哪一天看的」或那部片沒有記日期：一部片一列、不帶日期。known：這部片的 IMDb 編號和年份（查不到就只有片名） */
export function letterboxdCsv(entries: ExportEntry[], known: Known, pick: ExportPick): string {
  const rows = [["imdbID", "tmdbID", "Title", "Year", "Rating10", "WatchedDate", "Rewatch", "Tags", "Review"]];
  for (const e of entries) {
    const m = known(e), head = [m ? m.imdb : "", m && m.tm ? String(m.tm) : "", e.title, m ? m.year : ""], score = pick.s && e.s >= 1 && e.s <= 10 ? String(e.s) : "", review = pick.x ? e.x || "" : "";
    const dated = pick.seen ? e.views.filter((v) => /^\d{4}-\d{2}-\d{2}$/.test(v.seen)).sort((a, b) => a.seen.localeCompare(b.seen)) : [];
    if (!dated.length) { rows.push([...head, score, "", "", pick.loc && e.views[0] ? e.views[0].place : "", review]); continue; }
    dated.forEach((v, i) => rows.push([...head, score, v.seen, i ? "true" : "", pick.loc ? v.place : "", i === dated.length - 1 ? review : ""]));
  }
  return toCsv(rows);
}
/** 待看清單一部：片名、IMDb 編號和年份（查得到才有）、加進來的日期 */
export interface ExportWatch { title: string; imdb: string; year: string; d: string; tm?: number; tv?: number }
/** 給 Letterboxd 的待看清單檔、片單檔（各自另外一個檔，照傳進來的順序）：imdbID、tmdbID、Title、Year，Letterboxd 匯入片單時認得這幾欄 */
export function letterboxdWatchCsv(list: ExportWatch[]): string {
  return toCsv([["imdbID", "tmdbID", "Title", "Year"], ...list.map((w) => [w.imdb, w.tm ? String(w.tm) : "", w.title, w.year])]);
}
/** 自己做的片單裡的一部：哪一份、第幾部 */
export interface ExportListRow { list: string; x: string; n: number; title: string; imdb: string; year: string; tv?: number }
/** 完整備份：一份表格，每一列是一種東西（片單、觀影、貼文、特典）。只是留底用，不保證別的服務讀得懂 */
export function backupCsv(entries: ExportEntry[], posts: Record<string, ExportPost[]>, gifts: ExportGift[], known: Known, pick: ExportPick, day: (at: number) => string, tops: Record<string, string[]> = {}, grids: Record<string, { t: string; k: string }[]> = {}, watch: ExportWatch[] = [], badges: { name: string; d: string }[] = [], lists: ExportListRow[] = []): string {
  const rows = [["類型", "片名", "年份", "IMDb 編號", "分數", "日期", "在哪裡看", "跟誰一起看", "內容", "有雷"]];
  const idOf: Record<string, string[]> = {};
  for (const e of entries) {
    const m = known(e), head = [e.title, m ? m.year : "", m ? m.imdb : ""];
    idOf[e.k] = head;
    rows.push(["看過", ...head, pick.s && e.s ? String(e.s) : "", "", "", "", e.tv ? "影集" : "", ""]);
    if (pick.seen || pick.loc || pick.w) for (const v of e.views) rows.push(["觀影", ...head, "", pick.seen ? (v.seen === "?" ? "不記得日期" : v.seen) : "", pick.loc ? v.place : "", pick.w ? v.w.join("、") : "", v.sn ? `看完第 ${v.sn} 季` : "", ""]);
    if (pick.x) for (const p of posts[e.k] || (e.x ? [{ x: e.x, sp: e.sp || 0, at: 0 }] : [])) rows.push(["貼文", ...head, "", p.at ? day(p.at) : "", "", "", p.x, p.sp ? "有雷" : ""]);
  }
  if (pick.gifts) for (const g of gifts) rows.push(["特典", ...(idOf[g.k] || [g.title, "", ""]), "", g.d || "", g.cinema || "", "", [g.kind, g.name].filter(Boolean).join("｜"), ""]);
  // 年度前十（自己排過的名單）：每一名一列，日期欄寫哪一年、內容欄寫第幾名
  if (pick.tops) for (const y of Object.keys(tops).sort()) tops[y].forEach((k, i) => { const e = entries.find((x) => x.k === k); rows.push(["年度前十", ...(idOf[k] || [e ? e.title : k, "", ""]), "", y, "", "", `第 ${i + 1} 名`, ""]); });
  // 年度 16 格：填了片的每一格一列，日期欄寫哪一年、內容欄寫題目
  if (pick.grids) for (const y of Object.keys(grids).sort()) grids[y].forEach((x) => { if (!x.k) return; const e = entries.find((z) => z.k === x.k); rows.push(["年度 16 格", ...(idOf[x.k] || [e ? e.title : x.k, "", ""]), "", y, "", "", x.t, ""]); });
  // 待看清單：每部一列，日期欄寫加進來的那一天
  if (pick.watch) for (const w of watch) rows.push(["待看", w.title, w.year, w.imdb, "", w.d, "", "", w.tv ? "影集" : "", ""]);
  // 片單：每一部一列，內容欄寫是哪一份、第幾部；介紹寫在第一部那一列
  if (pick.lists) for (const l of lists) rows.push(["片單", l.title, l.year, l.imdb, "", "", "", "", `${l.list}｜第 ${l.n} 部${l.tv ? "｜影集" : ""}${l.n === 1 && l.x ? `｜${l.x}` : ""}`, ""]);
  // 徽章：每一枚一列，日期欄寫拿到的那一天、內容欄寫哪一枚
  if (pick.badges) for (const b of badges) rows.push(["徽章", "", "", "", "", b.d, "", "", b.name, ""]);
  return toCsv(rows.map((r) => (r.length < 11 ? r.concat("") : r))); // 場次時間只有「觀影」那幾列有
}
