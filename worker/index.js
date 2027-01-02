// 片刻：觀眾即時評分（Cloudflare Worker + Durable Objects）
// 每部片一個 Durable Object（內建 SQLite），一台裝置一票、可以改票或取消，同時投票也不會算錯。
// 分數是 10 分制（1～10）。2026-11 以前是 5 星制：舊的評分在每部片第一次被讀到時一次換算成 ×2（1 星 → 2 分…5 星 → 10 分）。
// API（v2，10 分制）：
//   GET  /v2/stats?m=<片名鍵>&d=<裝置代號>   → { n, avg, dist:[1分..10分人數], mine }
//   POST /v2/vote  { m, d, s }               → 同上（s = 1～10；0 = 取消評分）
//   GET  /v2/all                             → { movies: { <片名鍵>: [1分..10分人數] }, tags: { <片名鍵>: { <標籤>: 人數 } }, notes: { <片名鍵>: 短評則數 } }（所有有人評分的片）
//   POST /v2/tags  { m, d, t:[標籤代號] }    → 同 stats（心得標籤：要先評過分才能選，最多 5 個；取消評分時標籤一起拿掉）
//   stats／vote／tags 的回應另外帶 tags（各標籤幾人選）、myTags（這台裝置選的）、notes（看得到的短評有幾則）
// 短評（一句話心得，最多 60 字；要先評過分，一台裝置一部片一則）：
//   GET  /v2/notes?m=&d=                     → { notes: [{ id, x, sp, s, at, mine, hidden }], reported: [id] }（新的在前，最多 100 則；被隱藏的只有作者自己看得到）
//   POST /v2/note   { m, d, x, sp }          → 同上（x 空字串 = 刪掉自己的短評；sp = 作者自己標「可能有雷」）
//   POST /v2/report { m, d, id, why }        → 同上（why：spoiler 劇透／abuse 不當內容／spam 廣告）
//     檢舉規則：同一則被 2 台不同裝置檢舉劇透 → 自動標成「可能有雷」（摺疊）；被 3 台不同裝置檢舉 → 自動隱藏。站長可以還原（還原後不再被自動隱藏）
//   POST /v2/note-add  { m, d, x, sp, r }    → 同上。新增一則（同一部片一個人最多 5 則）；帶 r = 回覆那一則（不用先評分，最多三層）；/v2/note 是舊版 App 用的「換掉我最新的那一則」
//   POST /v2/note-del  { m, d, id }          → 同上。刪掉自己的某一則
//   POST /v2/note-spoil { m, d, id, sp }     → 同上。自己的某一則補標或取消「有雷」
//   POST /v2/note-vote { m, d, id, v }       → 同上。推（1）、噓（-1）、收回（0）；清單裡每則的 p = 推減噓，my = 我的表態
//   GET  /v2/notes-all                       → { movies: { <片名鍵>: [{ id, x, sp, s, at }] } }（所有看得到的短評；每 30 分鐘匯出成靜態檔，也是備份）
//   POST /admin { op, m, id, notes }         → 站長管理（要帶 x-admin-key；金鑰只由 GitHub Actions 的「短評管理」臨時產生、用完就換掉）
//     op：flagged 列出被檢舉的／hide 隱藏／restore 還原／delete 刪除／import 從備份匯回
// 伺服器不會把裝置代號傳給任何人：短評對外只有流水號。
// 舊版 App 用的 v1（5 星制）照常能用：投 n 星存成 2n 分；讀的時候把 10 分制兩兩併成 5 星（1–2 分 = 1 星…9–10 分 = 5 星）
// 省請求數：GitHub Actions 每 30 分鐘把 /v1/all 存成靜態檔，App 平常讀靜態檔，只有投票（和每部片第一次查自己的票）才會打到這裡。
import { DurableObject, WorkerEntrypoint } from "cloudflare:workers";

const HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type",
};
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: HEADERS });
const okMovie = (m) => typeof m === "string" && m.length >= 1 && m.length <= 120;
const okFid = (f) => (typeof f === "string" && /^(tt\d{6,10}|tm\d{1,9})$/.test(f) ? f : ""); // 電影編號（正式的才記）
const okDevice = (d) => typeof d === "string" && /^[A-Za-z0-9_-]{16,64}$/.test(d) && !isAccountDev(d);
// 有登入帳號的人用「u_＋帳號識別碼」當代號（一個帳號一票，不分裝置）。這種代號只有網頁版伺服器驗過登入後、
// 透過服務綁定（AccountRpc）才能用；外面的網路直接打 /v2/* 帶這種代號一律不收，所以沒辦法冒用別人的帳號評分
const isAccountDev = (d) => typeof d === "string" && d.indexOf("u_") === 0;
const okAccountDev = (d) => typeof d === "string" && /^u_[0-9a-f]{40}$/.test(d);
const NOTE_MAX_ACCOUNT = 280; // 有帳號的人短評可以寫長一點
const NOTE_MAX_IMPORT = 500; // 從 Letterboxd 匯入的影評可以再長一點（原本就寫好的，不硬截成 140 字）
const NOTES_PER_FILM = 5; // 同一部片一個人最多發幾則短評
const REPLIES_PER_FILM = 30; // 同一部片一個人最多回覆幾則
// 心得標籤：只收代號（小寫英文），有哪些標籤、叫什麼名字由 App 決定；不收任何自由輸入的文字
const TAGS_MAX = 12; // 推薦程度 1＋亮點 3＋氛圍 3＋觀影提醒 5（各組的上限在 App 裡擋）
// 短評
const NOTE_MAX = 60; // 最多幾個字
const REPORT_WHY = ["spoiler", "abuse", "spam"];
const REPORT_SPOILER = 2; // 幾個登入的帳號檢舉劇透就自動標成可能有雷
const REPORT_HIDE = 3; // 幾個登入的帳號檢舉就自動隱藏（沒登入的只進管理員的待複查：裝置代號可以隨便編，一個人就湊得滿）
/** 整理短評文字：去掉控制字元、看不見的字元，換行和連續空白併成一個空白 */
/** 貼文、留言的文字拿掉格式記號（**粗體**、*斜體*、~~刪除線~~、行首的 > 和 -），併成一行；>!防雷!< 的那一段不露出來。通知、摘要用 */
/** 這則貼文算不算進徽章的片數：扣掉空白、標點、表情符號至少 10 個字，而且不是同幾個字一直重複（使用者定的，2026-12） */
const BADGE_CHARS = 10, BADGE_DAY = 3; // BADGE_DAY：同一天發的最多算幾部片
const noteCounts = (x) => { const c = String(x || "").match(/[\p{L}\p{N}]/gu) || []; return c.length >= BADGE_CHARS && new Set(c).size >= 4; };
const plainNote = (x) => String(x == null ? "" : x).replace(/>!.+?!</g, "（防雷）").replace(/\*\*(.+?)\*\*/g, "$1").replace(/~~(.+?)~~/g, "$1").replace(/\*(.+?)\*/g, "$1").replace(/^[ \t]*(?:>|-)[ \t]?/gm, "").replace(/\s*\n\s*/g, " ").trim();
/** 貼文、留言的文字：可以換行（引用、清單要用），最多 6 行，再多的併進最後一行；每一行裡連續的空白併成一個 */
const NOTE_LINES = 6;
const cleanNote = (x) => {
  const lines = String(x == null ? "" : x).normalize("NFC").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f​-‏‪-‮⁠-⁯﻿]/g, " ").split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  return lines.length > NOTE_LINES ? lines.slice(0, NOTE_LINES - 1).concat(lines.slice(NOTE_LINES - 1).join(" ")).join("\n") : lines.join("\n");
};
/** 不收連結和聯絡方式（擋廣告）：網址、常見網域、8 位以上的連續數字、LINE／IG 帳號 */
const noteHasContact = (x) => /https?:|www\.|[a-z0-9-]+\.(com|net|org|tw|cc|io|me|ly|gg|xyz|shop|top)\b|\d{8,}|(?:line|ig|telegram|tg|賴)\s*(?:id)?\s*[:：@]/i.test(x);
const okTags = (t) => Array.isArray(t) && t.length <= TAGS_MAX && t.every((x) => typeof x === "string" && /^[a-z]{2,10}$/.test(x)) && new Set(t).size === t.length;
/** 10 分制的各分人數 → 5 星制（給舊版 App）：1–2 分算 1 星…9–10 分算 5 星 */
const dist5 = (d10) => [0, 1, 2, 3, 4].map((i) => (Number(d10[i * 2]) || 0) + (Number(d10[i * 2 + 1]) || 0));
/** 還沒換算的舊資料（只有 5 格）→ 10 分制：n 星放在 2n 分 */
const dist10 = (d) => (d.length > 5 ? Array.from({ length: 10 }, (_, i) => Number(d[i]) || 0) : Array.from({ length: 10 }, (_, i) => (i % 2 ? Number(d[(i - 1) / 2]) || 0 : 0)));
/** 10 分制的統計 → 5 星制的統計（給舊版 App） */
const stats5 = (o) => {
  const dist = dist5(o.dist);
  const sum = dist.reduce((a, c, i) => a + c * (i + 1), 0);
  return { n: o.n, avg: o.n ? Math.round((sum / o.n) * 10) / 10 : 0, dist, mine: Math.ceil((o.mine || 0) / 2) };
};

/** 站長管理的動作（兩個入口共用：帶金鑰的 /admin，以及只有網頁版伺服器連得到的 AdminRpc）。
 *  flagged 列出被檢舉或被隱藏的／recent 最近的短評（人工巡一遍用）／hide 隱藏／restore 還原／delete 刪除／import 從備份匯回 */
/** 備份用：把這個儲存區的每一張資料表原樣讀出來（只讀）。
 *  以前一張表最多讀 50000 列、超過就悄悄少掉；現在照 rowid 一頁一頁給（一頁 DUMP_PAGE 列，回應不會太大），並附上每張表實際有幾列（n），
 *  備份程式對不上就當失敗。lim 沒給 = 舊版備份程式的問法，照舊一次最多 50000 列（多了 n，舊程式不看）。
 *  回傳 dump（每張表的第一頁）、n（第一頁就讀完的表的列數；沒讀完的在最後一頁給）、next（還沒讀完的表：下一頁從哪個 rowid 之後開始）。資料表都要有 rowid（不要建 WITHOUT ROWID 的表）。 */
const DUMP_PAGE = 5000;
const dumpNames = (sql) => sql.exec("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").toArray().map((t) => t.name).filter((t) => /^[a-z_]+$/.test(t) && !t.startsWith("_cf_"));
/** 一張表的一頁：rowid 大於 after 的前 lim 列（照 rowid 排，同一次要求裡不會跳過或重複；分好幾頁讀的中途有人整批重寫（posts 是刪掉再新增、編號會變）就可能多一列或少一列——超過一頁（DUMP_PAGE 列）才會遇到，到時候要改成不換編號的寫法）；next 是 0 = 讀完了 */
function dumpPage(sql, t, after, lim) {
  const rows = sql.exec('SELECT rowid AS "_rowid_", * FROM "' + t + '" WHERE rowid > ? ORDER BY rowid LIMIT ?', after, lim).toArray();
  const next = rows.length === lim ? rows[rows.length - 1]._rowid_ : 0;
  for (const r of rows) delete r._rowid_;
  // 列數只在最後一頁算（算一次要掃整張表：每頁都算的話，大表備份讀的列數會照頁數倍增，吃掉每天的讀取額度）
  return next ? { rows, next } : { rows, next, n: sql.exec('SELECT COUNT(*) AS n FROM "' + t + '"').one().n };
}
function dumpTables(sql, lim) {
  const dump = {}, n = {}, next = {};
  for (const t of dumpNames(sql)) {
    const p = dumpPage(sql, t, 0, lim || 50000);
    dump[t] = p.rows;
    if (p.next) next[t] = p.next; else n[t] = p.n; // 還有下一頁的表，列數等最後一頁再給
  }
  return { dump, n, next };
}
/** dump／dump-index 共用：b.t 有給 = 讀那張表的下一頁（b.after 之後）；b.pg = 新版備份程式（第一頁就照 DUMP_PAGE 切） */
function dumpOp(sql, b) {
  if (typeof b.t !== "string") return dumpTables(sql, b.pg ? DUMP_PAGE : 0);
  if (!dumpNames(sql).includes(b.t)) return { error: "bad table" };
  return dumpPage(sql, b.t, Math.max(0, Math.floor(Number(b.after)) || 0), DUMP_PAGE);
}
async function adminOp(env, b) {
  const op = String((b && b.op) || "");
  const index = env.INDEX.get(env.INDEX.idFromName("all"));
  if (op === "posts-reindex") {
    // 補登舊貼文：讓有短評的片一部一部重新同步（一次 25 部，回傳接下來從哪裡開始；after 給空的 = 從頭）。全部跑完才標成「可以用了」。只看狀況：b.peek
    if (b.peek) return { ok: true, ...(await index.postsCount()) };
    const keys = await index.noteKeys(typeof b.after === "string" ? b.after : "", 25);
    if (!b.after) await index.postsReady(false);
    let failed = 0;
    for (const k of keys) { try { await env.MOVIE.get(env.MOVIE.idFromName(k)).syncNotes(k, true); } catch (_) { failed++; } }
    const done = keys.length < 25;
    if (done && !failed) await index.postsReady(true);
    return { ok: true, n: keys.length, failed, done, next: keys.length ? keys[keys.length - 1] : "", ...(await index.postsCount()) };
  }
  // 貼文管理：每一則附上是哪個帳號發的（a），網頁伺服器再換成暱稱給管理員看。
  // 先問總表（一次全拿到）；總表沒有的（留言、舊貼文還沒補登完）才去問那幾部片，同時問——一部一部輪流問要把每部片的資料庫依序叫醒，會等好幾秒
  const withAuthors = async (rows) => {
    const { ready, by } = await index.postAuthors(rows.map((n) => [n.m, n.id]));
    const byKey = {};
    rows.forEach((n, i) => {
      if (by[i]) n.a = by[i];
      else if (!(ready && op === "recent" && !n.r)) (byKey[n.m] ||= []).push(n); // 最近的貼文、不是留言、總表又沒有 = 沒登入的訪客發的，不用問（待複查的分不出是不是留言，照問）
    });
    await Promise.all(Object.keys(byKey).slice(0, 200).map(async (k) => {
      try { const a = await env.MOVIE.get(env.MOVIE.idFromName(k)).noteAuthors(byKey[k].map((n) => n.id)); for (const n of byKey[k]) if (a[n.id]) n.a = a[n.id]; } catch (_) {}
    }));
  };
  if (op === "flagged") {
    const flagged = await index.flagged(), rows = [];
    for (const k of Object.keys(flagged)) for (const n of flagged[k]) { n.m = k; rows.push(n); }
    await withAuthors(rows);
    return { flagged };
  }
  if (op === "stats") return { stats: await index.stats() };
  if (op === "stats-more") return { more: await index.statsMore() };
  if (op === "genres") {
    const pending = await index.genrePending();
    const list = [];
    for (const k of Object.keys(pending)) { const r = await env.MOVIE.get(env.MOVIE.idFromName(k)).genreReport(); list.push({ m: k, n: pending[k], ...r }); }
    list.sort((a, c) => c.n - a.n);
    return { list };
  }
  if (op === "recent") {
    const list = [];
    for (const [k, notes] of Object.entries(await index.allNotes())) for (const n of notes) list.push({ m: k, ...n });
    list.sort((a, c) => c.at - a.at);
    const recent = list.slice(0, 200);
    await withAuthors(recent);
    return { recent, total: list.length };
  }
  if (op === "alias-set") {
    if (!/^(tt\d{6,10}|tm\d{1,9})$/.test(String(b.fid || "")) || !(b.k === "" || okMovie(b.k))) return { error: "bad request" };
    return index.setAlias(b.fid, b.k);
  }
  if (op === "combo-set") {
    // 連映場（兩部以上的片排在同一場）：這個片名鍵是哪幾部片。cb 是空的 = 拿掉
    if (!okMovie(b.m)) return { error: "bad movie" };
    const cb = b.cb == null ? null : okCombo(b.cb);
    if (cb === undefined) return { error: "bad request" };
    return index.setCombo(b.m, cb);
  }
  if (op === "shows") return index.showList();
  if (op === "show-set" || op === "show-drop") {
    // 套用（e = 種類；空字串 = 拿掉標示）／不採用：只清掉回報
    const s = okShows(b.s);
    if (!s || (op === "show-set" && !(b.e === "" || okShowKind(b.e)))) return { error: "bad request" };
    return index.setShows(s, op === "show-set" ? b.e : null);
  }
  if (op === "fw-set") {
    if (!okMovie(b.k) || !(b.to === "" || okMovie(b.to)) || b.k === b.to) return { error: "bad request" };
    return index.setFw(b.k, b.to);
  }
  if (op === "film-move") {
    // 把 from 底下的評分、短評搬到 to（devs／fid 有給 = 只搬這幾個人的、和評分時記著這個編號的）。go 不是 true = 只算會搬幾筆
    if (!okMovie(b.from) || !okMovie(b.to) || b.from === b.to) return { error: "bad request" };
    const devs = Array.isArray(b.devs) ? b.devs.filter((d) => typeof d === "string" && d.length <= 80).slice(0, 5000) : null;
    const from = env.MOVIE.get(env.MOVIE.idFromName(b.from)), to = env.MOVIE.get(env.MOVIE.idFromName(b.to));
    const ids = Array.isArray(b.notes) ? b.notes.map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 5000) : null; // 復原合併：指定搬哪幾則貼文（回覆跟著上層走）
    const d = await from.moveOut(devs, okFid(b.fid), ids);
    const plan = { votes: d.votes.length, notes: d.notes.length };
    if (b.go !== true) return { ok: true, dry: true, ...plan };
    const got = await to.moveIn(d, b.to);
    await from.moveDrop(d, b.from);
    return { ok: true, ...plan, moved: got };
  }
  if (op === "film-retag") {
    // 這部片底下，評分時記著 fid 的那幾筆改記成 to（管理員認定「這幾筆其實是另一部」；不搬資料）。go 不是 true = 只算幾筆
    if (!okMovie(b.m) || !okFid(b.fid) || !okFid(b.to) || b.fid === b.to) return { error: "bad request" };
    return env.MOVIE.get(env.MOVIE.idFromName(b.m)).retagFid(b.fid, b.to, b.go === true);
  }
  if (op === "dump-index") return index.dump({ t: b.t, after: b.after, pg: b.pg }); // 備份用：總表（各片的評分分布、管理員的認定、短評摘要）
  if (!okMovie(b.m)) return { error: "bad movie" };
  const movie = env.MOVIE.get(env.MOVIE.idFromName(b.m));
  if (op === "dump") return movie.dump({ t: b.t, after: b.after, pg: b.pg }); // 備份用：這部片的每一筆評分、短評、推噓、類別回報（原樣）
  if (op === "hide" || op === "restore" || op === "delete") {
    if (!Number.isInteger(Number(b.id))) return { error: "bad id" };
    return movie.moderate(op, Number(b.id), b.m);
  }
  if (op === "import" && Array.isArray(b.notes)) return movie.importNotes(b.notes.slice(0, 500), b.m);
  if (op === "genre-apply") return movie.applyGenre(b.g, b.m, okPoster(b.p), okIdent(b.im)); // p：連海報一起換（TMDB 路徑；沒給就不動海報）
  if (op === "ident-set") return movie.setIdent(b.im ? okIdent(b.im) : null, b.m); // 只改評分對應；im 是空的 = 拿掉
  if (op === "poster-set") return movie.setPoster(typeof b.p === "string" && (!b.p || b.p === "-") ? b.p : okPoster(b.p), b.m); // "-" = 這部片不要顯示自動找到的海報 // 只換海報；p 是空字串 = 拿掉
  if (op === "genre-clear") return movie.clearGenre(b.m);
  return { error: "bad op" };
}
/** 給網頁版伺服器用的帳號入口：登入的人評分、選標籤、寫短評、檢舉，都由網頁版伺服器驗過登入後從這裡進來。
 *  只能透過服務綁定呼叫，外面的網路連不到。回傳 { error } = 沒做成 */
export class AccountRpc extends WorkerEntrypoint {
  movie(m) { return this.env.MOVIE.get(this.env.MOVIE.idFromName(m)); }
  ok(m, dev) { return okMovie(m) && okAccountDev(dev); }
  async stats(m, dev) { return this.ok(m, dev) ? this.movie(m).stats(dev, m) : { error: "bad request" }; }
  async vote(m, dev, s, fid) { return this.ok(m, dev) && Number.isInteger(s) && s >= 0 && s <= 10 ? this.movie(m).vote(dev, s, m, okFid(fid)) : { error: "bad request" }; }
  async tags(m, dev, t) { return this.ok(m, dev) && okTags(t) ? (await this.movie(m).setTags(dev, t, m)) || { error: "vote first" } : { error: "bad request" }; }
  async note(m, dev, text, sp) {
    if (!this.ok(m, dev) || typeof text !== "string" || text.length > 1200) return { error: "bad request" };
    const x = cleanNote(text);
    if (Array.from(x).length > NOTE_MAX_ACCOUNT) return { error: "too long" };
    if (x && noteHasContact(x)) return { error: "no links" };
    return (await this.movie(m).setNote(dev, x, sp ? 1 : 0, m, true)) || { error: "vote first" };
  }
  /** 新增一則短評（一部片最多 5 則）、刪掉自己的某一則、推或噓別人的（by 可以是帳號或裝置） */
  async noteAdd(m, dev, text, sp, parent = 0, imported = false) {
    if (!this.ok(m, dev) || typeof text !== "string" || text.length > 2400) return { error: "bad request" };
    const x = cleanNote(text);
    if (!x) return { error: "bad request" };
    if (Array.from(x).length > (imported ? NOTE_MAX_IMPORT : NOTE_MAX_ACCOUNT)) return { error: "too long" };
    if (noteHasContact(x)) return { error: "no links" };
    return (await this.movie(m).addNote(dev, x, sp ? 1 : 0, m, true, Number.isInteger(parent) && parent > 0 ? parent : 0, !!imported)) || { error: "vote first" };
  }
  /** 回覆某一則（帳號或裝置都可以，不用先評分）。裝置的字數上限跟匿名短評一樣 */
  async noteReply(m, by, text, sp, parent) {
    const acct = okAccountDev(by);
    if (!okMovie(m) || !(acct || okDevice(by)) || typeof text !== "string" || text.length > 1200 || !Number.isInteger(parent) || parent < 1) return { error: "bad request" };
    const x = cleanNote(text);
    if (!x) return { error: "bad request" };
    if (Array.from(x).length > (acct ? NOTE_MAX_ACCOUNT : NOTE_MAX)) return { error: "too long" };
    if (noteHasContact(x)) return { error: "no links" };
    return (await this.movie(m).addNote(by, x, sp ? 1 : 0, m, true, parent)) || { error: "vote first" };
  }
  async noteSpoil(m, dev, id, sp) { return this.ok(m, dev) && Number.isInteger(id) ? this.movie(m).spoilNote(dev, id, sp ? 1 : 0, m, true) : { error: "bad request" }; }
  async noteEdit(m, dev, id, text, sp) {
    if (!this.ok(m, dev) || !Number.isInteger(id) || typeof text !== "string" || text.length > 2400) return { error: "bad request" };
    const x = cleanNote(text);
    if (!x) return { error: "bad request" };
    if (Array.from(x).length > NOTE_MAX_ACCOUNT) return { error: "too long" };
    if (noteHasContact(x)) return { error: "no links" };
    return this.movie(m).editNote(dev, id, x, sp ? 1 : 0, m, true);
  }
  async noteDel(m, dev, id) { return this.ok(m, dev) && Number.isInteger(id) ? this.movie(m).delNote(dev, id, m, true) : { error: "bad request" }; }
  /** 刪除帳號：這個人在這部片的分數、標籤、貼文、留言全部拿掉 */
  async wipeFilm(m, dev) { return this.ok(m, dev) ? this.movie(m).wipeDev(dev, m) : { error: "bad request" }; }
  /** 刪除帳號：片單上沒有、只寫過貼文或留過言的片。一次看 40 部，after = 上次看到哪裡；next 空的 = 看完了 */
  async wipeRest(dev, after) {
    if (!okAccountDev(dev)) return { error: "bad request" };
    const ks = await this.env.INDEX.get(this.env.INDEX.idFromName("all")).talkKeys(dev, String(after || ""), 40);
    await Promise.all(ks.map((k) => this.movie(k).wipeDev(dev, k)));
    return { next: ks.length === 40 ? ks[39] : "" };
  }
  async noteVote(m, by, id, v) {
    if (!okMovie(m) || !(okAccountDev(by) || okDevice(by)) || !Number.isInteger(id) || [1, 0, -1].indexOf(v) < 0) return { error: "bad request" };
    return this.movie(m).voteNote(by, id, v, m, true);
  }
  /** 這部片的短評。viewer = 看的人的代號（帳號或裝置；用來標「我的」「已檢舉」）。帳號寫的短評會帶 a = 作者的帳號代號，給網頁版伺服器換成暱稱 */
  async notes(m, viewer) { return okMovie(m) ? this.movie(m).listNotes(typeof viewer === "string" ? viewer : "", true) : { error: "bad request" }; }
  /** 某個帳號發過的貼文（只有編號和排序、篩選用的欄位），見 Index.postsBy */
  async postsBy(dev, o) { return okAccountDev(dev) ? this.env.INDEX.get(this.env.INDEX.idFromName("all")).postsBy(dev, o && typeof o === "object" ? o : {}) : { error: "bad request" }; }
  /** 徽章用：這個帳號算數的片（見 Index.badgeFilms）。加欄位以前的舊貼文：順手把那幾部片重新同步（一次最多 20 部），還有沒看完的回 done: false */
  async badgeFilms(dev, not, since) {
    if (!okAccountDev(dev)) return { error: "bad request" };
    const index = this.env.INDEX.get(this.env.INDEX.idFromName("all"));
    let r = await index.badgeFilms(dev, not, since);
    if (r.unknown.length) {
      for (const k of r.unknown.slice(0, 20)) { try { await this.movie(k).syncNotes(k, true); } catch (_) {} }
      r = await index.badgeFilms(dev, not, since);
    }
    return { films: r.films, posts: r.posts, done: r.ready && !r.unknown.length };
  }
  /** 沒登入的人留言、推噓、檢舉、送意見回饋前先問：這個來源 10 分鐘內是不是太多次了（IP 只在計次的那 10 分鐘留著）。true = 可以 */
  async anonOk(ip, kind) { return !ANON_IP[kind] || anonHit(this.env, ip, kind); }
  async report(m, by, id, why) {
    if (!okMovie(m) || !(okAccountDev(by) || okDevice(by)) || !Number.isInteger(id) || REPORT_WHY.indexOf(why) < 0) return { error: "bad request" };
    return this.movie(m).report(by, id, why, m, true);
  }
  /** 登入時把這台裝置原本匿名評的分、選的標籤、寫的短評併進帳號（帳號已經評過這部片就以帳號的為準）。回傳帳號現在在這部片的紀錄 */
  async adopt(m, from, to) { return okMovie(m) && okDevice(from) && okAccountDev(to) ? this.movie(m).adopt(from, to, m) : { error: "bad request" }; }
}

/** 給網頁版伺服器（Worker「app」）用的管理入口：只能透過 Cloudflare 的服務綁定呼叫，外面的網路連不到這裡，所以不用金鑰。
 *  誰是管理員由網頁版伺服器把關（登入的 Google 帳號要在管理員名單裡） */
export class AdminRpc extends WorkerEntrypoint {
  async admin(body) {
    const op = String((body && body.op) || "");
    if (["flagged", "recent", "hide", "restore", "delete", "stats", "stats-more", "genres", "genre-apply", "genre-clear", "poster-set", "ident-set", "alias-set", "fw-set", "combo-set", "shows", "show-set", "show-drop", "film-move", "film-retag", "posts-reindex"].indexOf(op) < 0) return { error: "bad op" };
    return adminOp(this.env, body);
  }
}

/** 比對兩段文字是不是一樣（先各自雜湊再比，花的時間不會洩漏對了幾個字） */
async function sameText(a, b) {
  const h = async (s) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([h(a), h(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

// 2026-11-23 改成 10 分制時，站長決定把在那之前的評分全部清掉、重新開始（不讓舊的 5 星換算結果影響新制）。
// 這個時間點以前投的票：每部片第一次被讀到時刪掉，總表也清空一次。之後投的不受影響
const RESET_BEFORE = 1795418236644;
// 有效的電影類別代號（跟 App 的 GENRES 一致）：回報時只收這些。1 = 互動式電影（片刻自己加的，TMDB 沒有）
const GENRE_CODES = new Set([1, 28, 12, 16, 35, 80, 99, 18, 10751, 14, 36, 27, 10402, 9648, 10749, 878, 10770, 53, 10752, 37]);
const cleanSrc = (t) => String(t || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 100); // 回報時附的「照 TMDB 哪一部」說明
// 管理員確認「這部片就是 IMDb 的這一部」：之後三大評分照這個編號抓。只收 tt 編號、英文片名、年份
const okDay = (d) => typeof d === "string" && /^(?:19|20)\d\d-\d\d-\d\d$/.test(d); // rd = 管理員更正的台灣上映日、rd0 = 來源給錯的那個日期、nt = TMDB 沒有這部片
// rt／rt2 = 管理員填的片長（分鐘；rt2 是「90–100 分鐘」這種範圍的上限）、rn = 片長旁邊的一行補充（互動式電影的結局數之類）。只收在 TMDB 沒有的片（nt）上
// 連映場的每一部：IMDb 編號、原文片名、年份，加上顯示用的中文片名（t）、TMDB 海報路徑（p）、TMDB 編號（tm）。2～12 部，不能重複
const okCombo = (list) => {
  if (!Array.isArray(list) || list.length < 2 || list.length > 12) return undefined;
  const out = [];
  for (const o of list) {
    if (!o || typeof o !== "object" || !/^tt\d{6,10}$/.test(String(o.id || "")) || out.some((x) => x.id === o.id)) return undefined;
    out.push({ id: String(o.id), name: cleanSrc(o.name).slice(0, 120), year: Number.isInteger(o.year) && o.year > 1880 && o.year < 2100 ? o.year : 0, t: cleanSrc(o.t).slice(0, 80),
      ...(okPoster(o.p) ? { p: okPoster(o.p) } : {}), ...(Number.isInteger(o.tm) && o.tm > 0 && o.tm < 1e9 ? { tm: o.tm } : {}) });
  }
  return out;
};
// 場次標示（某一場是不是特別場）：一場 = 影城 c、哪一天 d、幾點 t、片名鍵 k、廳別版本 l（已去掉場次種類的字）；i = IMDb 編號（有才帶），title／cn = 審核頁顯示用
const SHOW_KINDS = ["poster", "gift", "special", "fan", "cheer", "pre", "word", "no"]; // no = 不是特別場；跟 src/core.ts 的 SHOW_KINDS 一樣
const okShowKind = (e) => typeof e === "string" && (SHOW_KINDS.indexOf(e) >= 0 || (/^t:[\u4e00-\u9fffA-Za-z0-9]{2,10}$/.test(e) && !noteHasContact(e.slice(2)))); // t: = 自己填的名稱（「t:親子場」），審核過才公開
const SHOW_MAX = 60, SHOW_DAY = 100, SHOW_PEND = 2000; // 一次最多幾場、一台裝置一天最多報幾場、等審核的總數上限
const twDay = (off = 0) => new Date(Date.now() + 8 * 3600e3 + off * 86400e3).toISOString().slice(0, 10);
const okShows = (list) => {
  if (!Array.isArray(list) || !list.length || list.length > SHOW_MAX) return null;
  const out = [], lo = twDay(-1), hi = twDay(120);
  for (const s of list) {
    if (!s || typeof s !== "object" || !/^[\w-]{1,40}$/.test(String(s.c || "")) || !okDay(s.d) || s.d < lo || s.d > hi || !/^[0-2]\d:[0-5]\d$/.test(String(s.t || "")) || !okMovie(s.k) || typeof s.l !== "string") return null;
    out.push({ c: String(s.c), d: s.d, t: s.t, k: s.k, l: cleanSrc(s.l).slice(0, 60), ...(/^tt\d{6,10}$/.test(String(s.i || "")) ? { i: String(s.i) } : {}), title: cleanSrc(s.title).slice(0, 80), cn: cleanSrc(s.cn).slice(0, 40) });
  }
  return out;
};
const showKey = (s) => [s.c, s.d, s.t, s.k, s.l].join("|");
const okMin = (n) => Number.isInteger(n) && n > 0 && n < 1000;
const okRt = (o) => ({ ...(okMin(o.rt) ? { rt: o.rt } : {}), ...(okMin(o.rt) && okMin(o.rt2) && o.rt2 > o.rt ? { rt2: o.rt2 } : {}), ...(cleanSrc(o.rn) ? { rn: cleanSrc(o.rn).slice(0, 60) } : {}) }); // 管理員填的片長（可以是範圍）和一行補充
const okIdent = (o) => (o && typeof o === "object" && /^tt\d{6,10}$/.test(String(o.id || "")) ? { id: String(o.id), name: cleanSrc(o.name).slice(0, 120), year: Number.isInteger(o.year) && o.year > 1880 && o.year < 2100 ? o.year : 0, ...(Number.isInteger(o.ry) && o.ry > 1880 && o.ry < 2100 ? { ry: o.ry } : {}), ...(okDay(o.rd) ? { rd: o.rd } : {}), ...(okDay(o.rd) && okDay(o.rd0) && o.rd0 !== o.rd ? { rd0: o.rd0 } : {}), ...(o.nt === 1 ? { nt: 1 } : o.tr === 1 ? { tr: 1 } : {}), ...okRt(o) } : undefined); // ry = 認定的是哪一年在台灣上映的那一部
const okPoster = (p) => (typeof p === "string" && /^\/[\w.-]{1,60}$/.test(p) ? p : undefined); // 只收 TMDB 的海報路徑（/xxxx.jpg），不收任意網址
const cleanGenres = (a) => Array.from(new Set((Array.isArray(a) ? a : []).map(Number).filter((n) => GENRE_CODES.has(n)))).slice(0, 5).sort((x, y) => x - y);

// 所有公開接口：同一個 IP 一分鐘最多 180 次（計數放在記憶體裡，不花額外的請求；正常使用碰不到，擋的是程式狂打）
const READ_MAX = 180, READ_WINDOW = 60e3;
const readHits = new Map();
function tooMany(req) {
  const ip = req.headers.get("cf-connecting-ip");
  if (!ip) return false;
  const now = Date.now();
  let e = readHits.get(ip);
  if (!e || now - e.start > READ_WINDOW) {
    if (readHits.size > 5000) for (const [k, v] of readHits) if (now - v.start > READ_WINDOW) readHits.delete(k);
    e = { start: now, n: 0 };
    readHits.set(ip, e);
  }
  return ++e.n > READ_MAX;
}

// 同一個 IP 10 分鐘內最多投 60 次（擋灌票，一般人不會碰到）
const LIMIT_MAX = 60;
const LIMIT_WINDOW = 600e3;
// 沒登入的人另外算（使用者同意的，2026-12-30；登入的不受這幾項限制）：裝置代號可以隨便編，所以照來源 IP 算。
// 同一個 IP 10 分鐘內最多：talk 貼文和留言、act 推噓、rep 檢舉、fb 意見回饋（網頁伺服器來問）。手機網路、學校常常很多人共用一個 IP，不要再往下調
const ANON_IP = { talk: 10, act: 60, rep: 10, fb: 5 };
// 換 IP 也擋得住的一層：同一則貼文一天（台灣時間）最多收到幾則沒登入的留言（整串一起算）、幾個沒登入的推噓
const ANON_REPLY_DAY = 20, ANON_VOTE_DAY = 50;
/** 計次用的來源：IPv6 一戶（一支手機）就有整段位址可以換，只看前 64 位元 */
export const ipKey = (ip) => {
  const s = String(ip || "").toLowerCase();
  if (s.indexOf(":") < 0) return s || "unknown";
  const [a, b] = s.split("::"), head = a ? a.split(":") : [], tail = b ? b.split(":") : [];
  const full = b === undefined ? head : [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), ...tail];
  return full.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":") + "::/64";
};
const anonHit = (env, ip, kind) => env.LIMIT.get(env.LIMIT.idFromName(kind + "|" + ipKey(ip))).hit(ANON_IP[kind], LIMIT_WINDOW);

// 新舊網址每天各幾個請求（只有次數；決定什麼時候可以關掉舊網址）：先記在記憶體，滿 200 個或過 5 分鐘才寫一次，是約略值
export const HOSTS = { o: 0, c: 0, at: Date.now() };
function hostCount(url, env, ctx) {
  HOSTS[/\.workers\.dev$/.test(url.hostname) ? "o" : "c"]++;
  if (!ctx || (HOSTS.o + HOSTS.c < 200 && Date.now() - HOSTS.at < 5 * 60e3)) return;
  const { o, c } = HOSTS;
  HOSTS.o = HOSTS.c = 0; HOSTS.at = Date.now();
  ctx.waitUntil(Promise.resolve().then(() => env.INDEX.get(env.INDEX.idFromName("all")).hostAdd(o, c)).catch(() => null));
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    hostCount(url, env, ctx);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: HEADERS });
    if (tooMany(req)) return json({ error: "too many requests, try later" }, 429);
    try {
      if (url.pathname === "/") return json({ ok: true, service: "movie-ratings" });

      const v = (url.pathname.match(/^\/v([12])\//) || [])[1]; // 1 = 舊版 App（5 星制），2 = 10 分制
      const path = url.pathname.replace(/^\/v[12]\//, "/");
      const shape = (o) => (v === "1" ? stats5(o) : o);

      if (v && path === "/stats" && req.method === "GET") {
        const m = url.searchParams.get("m") || "";
        const d = url.searchParams.get("d") || "";
        if (!okMovie(m)) return json({ error: "bad movie" }, 400);
        return json(shape(await env.MOVIE.get(env.MOVIE.idFromName(m)).stats(okDevice(d) ? d : "", m)));
      }

      if (v && path === "/all" && req.method === "GET") {
        const all = await env.INDEX.get(env.INDEX.idFromName("all")).all();
        for (const k of Object.keys(all)) all[k] = v === "1" ? dist5(dist10(all[k])) : dist10(all[k]);
        if (v === "1") return json({ movies: all });
        const index = env.INDEX.get(env.INDEX.idFromName("all"));
        const notes = {}; // 每部片看得到的短評有幾則
        for (const [k, list] of Object.entries(await index.allNotes())) notes[k] = list.length;
        // pending = 被檢舉過、還沒有人處理的短評有幾則（只有數字，讓匯出的排程提醒站長去看）
        return json({ movies: all, tags: await index.allTags(), notes, pending: await index.pending() });
      }

      if (v && path === "/vote" && req.method === "POST") {
        let b;
        try {
          b = await req.json();
        } catch (_) {
          return json({ error: "bad json" }, 400);
        }
        const m = b && b.m, d = b && b.d, s = Number(b && b.s);
        if (!okMovie(m) || !okDevice(d) || !Number.isInteger(s) || s < 0 || s > (v === "1" ? 5 : 10)) return json({ error: "bad request" }, 400);
        const ip = ipKey(req.headers.get("cf-connecting-ip"));
        if (!(await env.LIMIT.get(env.LIMIT.idFromName(ip)).hit(LIMIT_MAX, LIMIT_WINDOW))) return json({ error: "too many votes, try later" }, 429);
        return json(shape(await env.MOVIE.get(env.MOVIE.idFromName(m)).vote(d, v === "1" ? s * 2 : s, m, okFid(b.fid))));
      }

      if (v === "2" && path === "/genre-over" && req.method === "GET") {
        // 管理員核可過的類別（全站一份，很小）：邊緣快取 5 分鐘
        const all = await env.INDEX.get(env.INDEX.idFromName("all")).genreOverAll();
        return new Response(JSON.stringify(all), { headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*", "cache-control": "public, max-age=300" } });
      }
      if (v === "2" && path === "/show-report" && req.method === "POST") {
        // 使用者回報：這幾場是（不是）特別場。只進待審清單，管理員套用才生效
        let b;
        try { b = await req.json(); } catch (_) { return json({ error: "bad json" }, 400); }
        const s = okShows(b && b.s);
        if (!s || !okDevice(b.d) || !okShowKind(b.e) || (b.x != null && typeof b.x !== "string")) return json({ error: "bad request" }, 400);
        const x = plainNote(cleanNote(b.x || ""));
        if (Array.from(x).length > 200) return json({ error: "too long" }, 422);
        if (noteHasContact(x)) return json({ error: "no links" }, 422);
        const ip = ipKey(req.headers.get("cf-connecting-ip"));
        if (!(await env.LIMIT.get(env.LIMIT.idFromName(ip)).hit(LIMIT_MAX, LIMIT_WINDOW))) return json({ error: "too many requests, try later" }, 429);
        const out = await env.INDEX.get(env.INDEX.idFromName("all")).reportShows(b.d, s, b.e, x);
        return out.error ? json(out, 429) : json(out);
      }
      if (v === "2" && path === "/genre-report" && req.method === "POST") {
        let b;
        try { b = await req.json(); } catch (_) { return json({ error: "bad json" }, 400); }
        const m = b && b.m, d = b && b.d;
        if (!okMovie(m) || !okDevice(d) || !Array.isArray(b.g)) return json({ error: "bad request" }, 400);
        const ip = ipKey(req.headers.get("cf-connecting-ip"));
        if (!(await env.LIMIT.get(env.LIMIT.idFromName(ip)).hit(LIMIT_MAX, LIMIT_WINDOW))) return json({ error: "too many requests, try later" }, 429);
        return json(await env.MOVIE.get(env.MOVIE.idFromName(m)).reportGenres(d, b.g, m, cleanSrc(b.src), {
          title: cleanSrc(b.title).slice(0, 80), // 片名原本的寫法（審核頁顯示用；鍵是去掉標點的）
          tid: Number.isInteger(b.tid) && b.tid > 0 && b.tid < 1e9 ? b.tid : 0, // 使用者選的是 TMDB 的哪一部
          tp: typeof b.tp === "string" && /^\/[\w.-]{1,60}$/.test(b.tp) ? b.tp : "", // 那一部的海報
          // 一起建議的其他修改：從 IMDb 找的那一部（tt）、照 TMDB 還是只用 IMDb（via）、上映日、片長
          more: { ...(/^tt\d{6,10}$/.test(String(b.tt || "")) ? { tt: String(b.tt) } : {}), ...(b.via === "t" || b.via === "i" ? { via: b.via } : {}), ...(okDay(b.rd) ? { rd: b.rd } : {}), ...(okDay(b.rd0) ? { rd0: b.rd0 } : {}), ...okRt(b) },
        }));
      }

      if (v === "2" && path === "/tags" && req.method === "POST") {
        let b;
        try {
          b = await req.json();
        } catch (_) {
          return json({ error: "bad json" }, 400);
        }
        const m = b && b.m, d = b && b.d, t = b && b.t;
        if (!okMovie(m) || !okDevice(d) || !okTags(t)) return json({ error: "bad request" }, 400);
        const ip = ipKey(req.headers.get("cf-connecting-ip"));
        if (!(await env.LIMIT.get(env.LIMIT.idFromName(ip)).hit(LIMIT_MAX, LIMIT_WINDOW))) return json({ error: "too many votes, try later" }, 429);
        const out = await env.MOVIE.get(env.MOVIE.idFromName(m)).setTags(d, t, m);
        return out ? json(out) : json({ error: "vote first" }, 409);
      }

      if (v === "2" && path === "/notes" && req.method === "GET") {
        const m = url.searchParams.get("m") || "";
        const d = url.searchParams.get("d") || "";
        if (!okMovie(m)) return json({ error: "bad movie" }, 400);
        return json(await env.MOVIE.get(env.MOVIE.idFromName(m)).listNotes(okDevice(d) ? d : ""));
      }

      if (v === "2" && path === "/notes-all" && req.method === "GET") return json({ movies: await env.INDEX.get(env.INDEX.idFromName("all")).allNotes() });

      if (v === "2" && (path === "/note-add" || path === "/note-del" || path === "/note-vote" || path === "/note-spoil") && req.method === "POST") {
        let b;
        try {
          b = await req.json();
        } catch (_) {
          return json({ error: "bad json" }, 400);
        }
        const m = b && b.m, d = b && b.d;
        if (!okMovie(m) || !okDevice(d)) return json({ error: "bad request" }, 400);
        const ip = ipKey(req.headers.get("cf-connecting-ip"));
        if (!(await env.LIMIT.get(env.LIMIT.idFromName(ip)).hit(LIMIT_MAX, LIMIT_WINDOW))) return json({ error: "too many requests, try later" }, 429);
        if ((path === "/note-add" || path === "/note-vote") && !(await anonHit(env, ip, path === "/note-add" ? "talk" : "act"))) return json({ error: "too many requests, try later" }, 429);
        const movie = env.MOVIE.get(env.MOVIE.idFromName(m));
        if (path === "/note-add") {
          if (typeof b.x !== "string" || b.x.length > 600) return json({ error: "bad request" }, 400);
          const x = cleanNote(b.x);
          if (!x) return json({ error: "bad request" }, 400);
          if (Array.from(x).length > NOTE_MAX) return json({ error: "too long" }, 422);
          if (noteHasContact(x)) return json({ error: "no links" }, 422);
          const parent = Number.isInteger(Number(b.r)) && Number(b.r) > 0 ? Number(b.r) : 0;
          const out = await movie.addNote(d, x, b.sp ? 1 : 0, m, false, parent);
          return !out ? json({ error: "vote first" }, 409) : out.error ? json(out, out.error === "too many" ? 429 : 422) : json(out);
        }
        const id = Number(b.id);
        if (!Number.isInteger(id) || id < 1) return json({ error: "bad request" }, 400);
        if (path === "/note-del") return json(await movie.delNote(d, id, m));
        if (path === "/note-spoil") return json(await movie.spoilNote(d, id, b.sp ? 1 : 0, m));
        const vv = Number(b.v);
        if ([1, 0, -1].indexOf(vv) < 0) return json({ error: "bad request" }, 400);
        const out = await movie.voteNote(d, id, vv, m);
        return json(out, out.error ? 429 : 200);
      }

      if (v === "2" && (path === "/note" || path === "/report") && req.method === "POST") {
        let b;
        try {
          b = await req.json();
        } catch (_) {
          return json({ error: "bad json" }, 400);
        }
        const m = b && b.m, d = b && b.d;
        if (!okMovie(m) || !okDevice(d)) return json({ error: "bad request" }, 400);
        const ip = ipKey(req.headers.get("cf-connecting-ip"));
        if (!(await env.LIMIT.get(env.LIMIT.idFromName(ip)).hit(LIMIT_MAX, LIMIT_WINDOW))) return json({ error: "too many requests, try later" }, 429);
        if (!(await anonHit(env, ip, path === "/report" ? "rep" : "talk"))) return json({ error: "too many requests, try later" }, 429);
        const movie = env.MOVIE.get(env.MOVIE.idFromName(m));
        if (path === "/report") {
          const id = Number(b.id), why = String(b.why || "");
          if (!Number.isInteger(id) || id < 1 || REPORT_WHY.indexOf(why) < 0) return json({ error: "bad request" }, 400);
          return json(await movie.report(d, id, why, m));
        }
        if (typeof b.x !== "string" || b.x.length > 600) return json({ error: "bad request" }, 400);
        const x = cleanNote(b.x);
        if (Array.from(x).length > NOTE_MAX) return json({ error: "too long" }, 422);
        if (x && noteHasContact(x)) return json({ error: "no links" }, 422);
        const out = await movie.setNote(d, x, b.sp ? 1 : 0, m);
        return out ? json(out) : json({ error: "vote first" }, 409);
      }

      if (url.pathname === "/admin" && req.method === "POST") {
        // 金鑰沒設、太短、或對不上都當成沒有這個網址
        const key = req.headers.get("x-admin-key") || "";
        const want = String(env.ADMIN_KEY || "");
        if (want.length < 32 || !(await sameText(key, want))) return json({ error: "not found" }, 404);
        let b;
        try {
          b = await req.json();
        } catch (_) {
          return json({ error: "bad json" }, 400);
        }
        const out = await adminOp(env, b);
        return json(out, out.error ? 400 : 200);
      }

      return json({ error: "not found" }, 404);
    } catch (e) {
      return json({ error: "server error" }, 500);
    }
  },
};

/** 一部電影的所有評分 */
export class Movie extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.env = env;
    this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS votes (dev TEXT PRIMARY KEY, score INTEGER NOT NULL, at INTEGER NOT NULL)");
    // 5 星制 → 10 分制：舊的分數一次換算成 ×2。換算和「已經換算過」的記號寫在同一筆交易裡，不會只做一半、也不會做兩次
    this.sql.exec("CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)");
    if (!this.sql.exec("SELECT v FROM meta WHERE k = 'scale'").toArray().length) {
      ctx.storage.transactionSync(() => {
        this.sql.exec("UPDATE votes SET score = score * 2");
        this.sql.exec("INSERT INTO meta (k, v) VALUES ('scale', '10')");
      });
    }
    // 清掉改制以前的舊評分（一次性；刪除和「已經清過」的記號寫在同一筆交易裡）
    if (!this.sql.exec("SELECT v FROM meta WHERE k = 'reset'").toArray().length) {
      ctx.storage.transactionSync(() => {
        this.sql.exec("DELETE FROM votes WHERE at < ?", RESET_BEFORE);
        this.sql.exec("INSERT INTO meta (k, v) VALUES ('reset', ?)", String(RESET_BEFORE));
      });
    }
    this.ensureTags();
    // 短評：一台裝置一則。keep = 站長還原過（不再被自動隱藏）；rs = 從備份匯回時記的分數（平常分數直接對評分表）
    this.sql.exec("CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, dev TEXT UNIQUE NOT NULL, x TEXT NOT NULL, sp INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, keep INTEGER NOT NULL DEFAULT 0, rs INTEGER)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS note_reports (id INTEGER NOT NULL, dev TEXT NOT NULL, why TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (id, dev))");
    // 短評改成一個人可以發好幾則（像留言區）：原本的表規定「一個人一則」，換成沒有這個限制的新表，舊資料原封不動搬過去（編號不變）
    if (!this.sql.exec("SELECT v FROM meta WHERE k = 'notes_multi'").toArray().length) {
      ctx.storage.transactionSync(() => {
        this.sql.exec("CREATE TABLE notes_new (id INTEGER PRIMARY KEY AUTOINCREMENT, dev TEXT NOT NULL, x TEXT NOT NULL, sp INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, keep INTEGER NOT NULL DEFAULT 0, rs INTEGER)");
        this.sql.exec("INSERT INTO notes_new (id, dev, x, sp, at, hidden, keep, rs) SELECT id, dev, x, sp, at, hidden, keep, rs FROM notes");
        this.sql.exec("DROP TABLE notes");
        this.sql.exec("ALTER TABLE notes_new RENAME TO notes");
        this.sql.exec("CREATE INDEX notes_dev ON notes (dev)");
        this.sql.exec("INSERT INTO meta (k, v) VALUES ('notes_multi', '1')");
      });
    }
    // 回覆：parent = 回的是哪一則（0 = 不是回覆）。del = 已經刪掉，但底下還有別人的回覆，所以留一個空殼撐住討論串
    if (!this.sql.exec("SELECT v FROM meta WHERE k = 'notes_reply'").toArray().length) {
      ctx.storage.transactionSync(() => {
        this.sql.exec("ALTER TABLE notes ADD COLUMN parent INTEGER NOT NULL DEFAULT 0");
        this.sql.exec("ALTER TABLE notes ADD COLUMN del INTEGER NOT NULL DEFAULT 0");
        this.sql.exec("INSERT INTO meta (k, v) VALUES ('notes_reply', '1')");
      });
    }
    // 事後編輯：ed = 最後一次改內容的時間（0 = 沒改過）；畫面上標「已編輯」
    if (!this.sql.exec("SELECT 1 FROM pragma_table_info('notes') WHERE name = 'ed'").toArray().length) this.sql.exec("ALTER TABLE notes ADD COLUMN ed INTEGER NOT NULL DEFAULT 0");
    // im = 1：從 Letterboxd 匯入的（不算進徽章的片數，也不標「首位片友」）
    if (!this.sql.exec("SELECT 1 FROM pragma_table_info('notes') WHERE name = 'im'").toArray().length) this.sql.exec("ALTER TABLE notes ADD COLUMN im INTEGER NOT NULL DEFAULT 0");
    // 每則貼文今天收到幾則沒登入的留言（k = talk）、幾個沒登入的推噓（act）：只有次數，隔天就清掉
    this.sql.exec("CREATE TABLE IF NOT EXISTS anon_day (day TEXT NOT NULL, id INTEGER NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, id, k))");
    // 推和噓：一個人對一則只有一筆，v = 1 推、-1 噓
    this.sql.exec("CREATE TABLE IF NOT EXISTS note_votes (id INTEGER NOT NULL, dev TEXT NOT NULL, v INTEGER NOT NULL, PRIMARY KEY (id, dev))");
    // 類別回報：一台裝置一部片一筆（g = 逗號隔開的 TMDB 類別代號，排序過）。管理員核可的覆蓋放在 meta 的 og
    this.sql.exec("CREATE TABLE IF NOT EXISTS genre_reports (dev TEXT PRIMARY KEY, g TEXT NOT NULL, at INTEGER NOT NULL)");
    try { this.sql.exec("ALTER TABLE genre_reports ADD COLUMN src TEXT NOT NULL DEFAULT ''"); } catch (_) {} // 使用者是照 TMDB 的哪一部帶入的（「片名（年份）」；自己勾的是空的）
  }
  /** 心得標籤的欄位（後來才加的）：第一次用到時補上 */
  /** 評分上多記一欄電影編號（後來才加的）：App 認得出是哪一部時帶上來。同名的兩部片之後要分開時，沒登入的人的評分才知道該跟哪一部走 */
  ensureFid() {
    if (this.fidReady) return;
    if (!this.sql.exec("SELECT 1 FROM pragma_table_info('votes') WHERE name = 'fid'").toArray().length) this.sql.exec("ALTER TABLE votes ADD COLUMN fid TEXT NOT NULL DEFAULT ''");
    this.fidReady = true;
  }
  ensureTags() {
    if (this.sql.exec("SELECT v FROM meta WHERE k = 'tags'").toArray().length) return;
    this.ctx.storage.transactionSync(() => {
      this.sql.exec("ALTER TABLE votes ADD COLUMN tags TEXT NOT NULL DEFAULT ''");
      this.sql.exec("INSERT INTO meta (k, v) VALUES ('tags', '1')");
    });
  }
  /** 把這部片的統計同步到總表（有變才送）；失敗不影響投票 */
  async sync(key, dist, tags = {}) {
    if (!key) return;
    const names = Object.keys(tags).sort();
    // 前面的 10 = 十分制（跟換算前存的記號不同，換算後會重新同步一次）；沒有標籤時記號跟以前一樣，不會全部重送
    const sig = "10:" + dist.join(",") + (names.length ? "|" + names.map((k) => k + tags[k]).join(",") : "");
    if ((await this.ctx.storage.get("indexed")) === sig) return;
    try {
      await this.env.INDEX.get(this.env.INDEX.idFromName("all")).put(key, dist, tags);
      await this.ctx.storage.put("indexed", sig);
    } catch (_) {}
  }
  async stats(dev, key) {
    const out = this.count(dev);
    await this.sync(key, out.dist, out.tags); // 跟總表對一次（有變才送）：有評分的補進去，清空了的從總表拿掉
    const og = this.genreOverride(), op = this.posterOverride();
    return og.length || op ? { ...out, ...(og.length ? { og } : {}), ...(op ? { op } : {}) } : out;
  }
  /** 心得標籤：要先評過分；回傳 null = 還沒評分 */
  async setTags(dev, tags, key) {
    if (!this.sql.exec("SELECT 1 FROM votes WHERE dev = ?", dev).toArray().length) return null;
    this.sql.exec("UPDATE votes SET tags = ? WHERE dev = ?", tags.join(","), dev);
    const out = this.count(dev);
    await this.sync(key, out.dist, out.tags);
    return out;
  }
  dump(b) { return dumpOp(this.sql, b || {}); }
  // ── 搬家（管理員核可的合併／分開）：把這部片的評分、短評搬到另一個片名鍵底下 ──
  /** 要搬的那一批。devs 有給 = 只搬這幾個人的（同名的兩部片分開時）：他們的評分、他們發的短評連同底下整串回覆；沒給 = 全部 */
  moveOut(devs, fid, ids) {
    this.ensureTags();
    this.ensureFid();
    const all = (q, ...a) => this.sql.exec(q, ...a).toArray();
    const rows = all("SELECT dev, score, at, tags, fid FROM votes");
    // 只搬一部分（同名的兩部片分開）：名單上的人（登入的，網頁伺服器照片單上的編號給的），加上評分時記著這個編號的（沒登入的也算）
    const only = Array.isArray(devs) || fid ? new Set([...(devs || []), ...(fid ? rows.filter((v) => v.fid === fid).map((v) => v.dev) : [])]) : null;
    const votes = rows.filter((v) => !only || only.has(v.dev));
    const every = all("SELECT id, dev, x, sp, at, hidden, keep, rs, parent, del, ed, im FROM notes ORDER BY id");
    const take = new Set();
    const pick = ids ? new Set(ids) : null; // 有指定貼文編號：只搬那幾則（和它們的回覆），不看是誰寫的
    for (const n of every) if ((pick ? pick.has(n.id) : !only || (only.has(n.dev) && !n.parent)) || take.has(n.parent)) take.add(n.id); // 依編號順序：上層先出現，回覆跟著上層走
    const notes = every.filter((n) => take.has(n.id));
    return { votes, notes, note_votes: all("SELECT id, dev, v FROM note_votes").filter((r) => take.has(r.id)), note_reports: all("SELECT id, dev, why, at FROM note_reports").filter((r) => take.has(r.id)) };
  }
  retagFid(fid, to, go) {
    this.ensureFid();
    const votes = this.sql.exec("SELECT COUNT(*) AS c FROM votes WHERE fid = ?", fid).toArray()[0].c;
    if (go) this.sql.exec("UPDATE votes SET fid = ? WHERE fid = ?", to, fid);
    return { ok: true, votes };
  }
  /** 搬進來。同一個人兩邊都評過：留比較新的那一筆。短評全部留（重複搬不會多出一份：同一個人、同樣內容、同樣時間的當成同一則） */
  async moveIn(d, key) {
    let votes = 0, kept = 0, notes = 0;
    const vd = []; // 評分真的搬過來的那幾個人（復原合併時照這份搬回去）
    this.ensureTags();
    this.ensureFid();
    const map = {};
    this.ctx.storage.transactionSync(() => {
      for (const v of d.votes || []) {
        const old = this.sql.exec("SELECT at FROM votes WHERE dev = ?", v.dev).toArray()[0];
        if (old && old.at >= v.at) { kept++; continue; }
        this.sql.exec("INSERT INTO votes (dev, score, at, tags, fid) VALUES (?, ?, ?, ?, ?) ON CONFLICT(dev) DO UPDATE SET score = excluded.score, at = excluded.at, tags = excluded.tags, fid = excluded.fid", v.dev, v.score, v.at, v.tags || "", v.fid || "");
        votes++; vd.push(v.dev);
      }
      for (const n of d.notes || []) {
        const parent = n.parent ? map[n.parent] || 0 : 0;
        const same = this.sql.exec("SELECT id FROM notes WHERE dev = ? AND x = ? AND at = ? AND parent = ?", n.dev, n.x, n.at, parent).toArray()[0];
        if (same) { map[n.id] = same.id; continue; }
        this.sql.exec("INSERT INTO notes (dev, x, sp, at, hidden, keep, rs, parent, del, ed, im) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", n.dev, n.x, n.sp, n.at, n.hidden, n.keep, n.rs, parent, n.del, n.ed || 0, n.im || 0);
        map[n.id] = this.sql.exec("SELECT last_insert_rowid() AS id").toArray()[0].id;
        notes++;
      }
      for (const r of d.note_votes || []) if (map[r.id]) this.sql.exec("INSERT OR IGNORE INTO note_votes (id, dev, v) VALUES (?, ?, ?)", map[r.id], r.dev, r.v);
      for (const r of d.note_reports || []) if (map[r.id]) this.sql.exec("INSERT OR IGNORE INTO note_reports (id, dev, why, at) VALUES (?, ?, ?, ?)", map[r.id], r.dev, r.why, r.at);
    });
    const out = this.count("");
    await this.sync(key, out.dist, out.tags);
    await this.syncNotes(key, true);
    return { votes, kept, notes, map, vd }; // map：搬過來的每一則，舊編號 → 新編號（網頁伺服器要把貼文照片跟著改掛）
  }
  /** 搬走之後，把原本那一份清掉（只清剛才交出去的那一批） */
  async moveDrop(d, key) {
    this.ctx.storage.transactionSync(() => {
      for (const v of d.votes || []) this.sql.exec("DELETE FROM votes WHERE dev = ? AND at = ?", v.dev, v.at); // 搬的期間又重評的不刪
      for (const n of (d.notes || []).slice().reverse()) {
        this.sql.exec("DELETE FROM note_votes WHERE id = ?", n.id);
        this.sql.exec("DELETE FROM note_reports WHERE id = ?", n.id);
        this.sql.exec("DELETE FROM notes WHERE id = ? AND dev = ? AND at = ?", n.id, n.dev, n.at);
      }
    });
    const out = this.count("");
    await this.sync(key, out.dist, out.tags);
    await this.syncNotes(key, true);
    return { ok: true };
  }
  async vote(dev, score, key, fid) {
    this.ensureFid();
    if (score === 0) {
      this.sql.exec("DELETE FROM votes WHERE dev = ?", dev);
      this.dropNote(dev); // 取消評分：短評一起刪
    }
    else this.sql.exec("INSERT INTO votes (dev, score, at, fid) VALUES (?, ?, ?, ?) ON CONFLICT(dev) DO UPDATE SET score = excluded.score, at = excluded.at, fid = CASE WHEN excluded.fid != '' THEN excluded.fid ELSE votes.fid END", dev, score, Date.now(), fid || "");
    const out = this.count(dev);
    await this.sync(key, out.dist, out.tags);
    // 取消評分（短評一起刪了）或這個人在這部片有貼文（總表上記的分數要跟著改）：重新同步
    if (score === 0 || this.sql.exec("SELECT 1 FROM notes WHERE dev = ? AND del = 0 LIMIT 1", dev).toArray().length) await this.syncNotes(key);
    return out;
  }

  // ── 短評 ──
  /** 刪掉幾則短評（連同它們收到的推噓、檢舉）。底下還有回覆的不真的刪，清空內容留一個空殼（畫面顯示「已刪除」），
   *  討論串才不會斷掉；空殼底下的回覆都沒了，空殼也一起清掉 */
  dropNotes(ids) {
    for (const id of ids) {
      const row = this.sql.exec("SELECT parent FROM notes WHERE id = ?", id).toArray()[0];
      if (!row) continue;
      this.sql.exec("DELETE FROM note_reports WHERE id = ?", id);
      this.sql.exec("DELETE FROM note_votes WHERE id = ?", id);
      if (this.sql.exec("SELECT 1 FROM notes WHERE parent = ? LIMIT 1", id).toArray().length) this.sql.exec("UPDATE notes SET x = '', sp = 0, del = 1, hidden = 0, keep = 0 WHERE id = ?", id);
      else {
        this.sql.exec("DELETE FROM notes WHERE id = ?", id);
        // 往上看：上一層如果是空殼、現在也沒有別的回覆了，一起清掉
        let up = row.parent;
        while (up) {
          const p = this.sql.exec("SELECT parent, del FROM notes WHERE id = ?", up).toArray()[0];
          if (!p || !p.del || this.sql.exec("SELECT 1 FROM notes WHERE parent = ? LIMIT 1", up).toArray().length) break;
          this.sql.exec("DELETE FROM notes WHERE id = ?", up);
          up = p.parent;
        }
      }
    }
  }
  /** 取消評分時：這個人在這部片發的短評刪掉（回覆別人的那些留著：回覆不用先評分） */
  dropNote(dev) { this.dropNotes(this.sql.exec("SELECT id FROM notes WHERE dev = ? AND parent = 0 AND del = 0", dev).toArray().map((r) => r.id)); }
  /** 刪除帳號：分數、貼文、留言都拿掉；底下還有別人回覆、要留空殼的，空殼上也不留代號。沒有東西就不動、不重新同步 */
  async wipeDev(dev, key) {
    const ids = this.sql.exec("SELECT id FROM notes WHERE dev = ? AND del = 0", dev).toArray().map((r) => r.id);
    const voted = this.hasVoted(dev);
    this.ctx.storage.transactionSync(() => {
      this.sql.exec("DELETE FROM votes WHERE dev = ?", dev);
      this.dropNotes(ids);
      this.sql.exec("UPDATE notes SET dev = '' WHERE dev = ? AND del = 1", dev);
    });
    if (voted) { const out = this.count(""); await this.sync(key, out.dist, out.tags); }
    if (ids.length || voted) await this.syncNotes(key, true);
    return { ok: true, n: ids.length };
  }
  /** 貼文、留言旁邊的小標籤（只給網頁版伺服器）：f1 首位片友（這部片在片刻的第一則貼文；匯入的不算）、
   *  oa 這則留言是發文的人自己寫的、ou 發文的人推了這則留言、r1 這則貼文底下最早的一則留言（發文的人自己留的不算） */
  noteMarks() {
    const out = {}, put = (id, k) => { (out[id] ||= {})[k] = 1; };
    const rows = this.sql.exec("SELECT id, dev, parent, hidden, del, im FROM notes ORDER BY at, id").toArray();
    const by = new Map(rows.map((r) => [r.id, r]));
    const first = rows.find((r) => !r.parent && !r.hidden && !r.del);
    if (first && !first.im && isAccountDev(first.dev)) put(first.id, "f1");
    const has = new Set(), ups = new Set(this.sql.exec("SELECT v.id, v.dev FROM note_votes v JOIN notes n ON n.id = v.id WHERE v.v = 1 AND n.parent > 0").toArray().map((r) => r.id + "|" + r.dev));
    for (const r of rows) {
      if (!r.parent || r.hidden || r.del) continue;
      let top = by.get(r.parent), i = 0;
      while (top && top.parent && i++ < 9) top = by.get(top.parent);
      if (!top || top.del || top.hidden) continue; // 那則貼文已經刪掉、被隱藏：不標
      if (r.dev === top.dev) { put(r.id, "oa"); continue; }
      if (ups.has(r.id + "|" + top.dev)) put(r.id, "ou");
      if (!has.has(top.id)) { has.add(top.id); put(r.id, "r1"); }
    }
    return out;
  }
  /** 這部片的短評（新的在前，最多 200 則；怎麼排由 App 決定）。p = 推減噓，my = 我推（1）或噓（-1）過。
   *  被隱藏的只有作者自己看得到（會標 hidden，讓他知道別人看不到了） */
  listNotes(dev, withAuthor = false) {
    const notes = [];
    const mineVotes = {};
    const mark = withAuthor ? this.noteMarks() : {};
    if (dev) for (const r of this.sql.exec("SELECT id, v FROM note_votes WHERE dev = ?", dev)) mineVotes[r.id] = r.v;
    // r = 回的是哪一則（沒有就不是回覆）；del = 已刪除的空殼（底下還有回覆）。被隱藏的：作者自己看得到原文；
    // 別人只有在它底下還有回覆時才看到一個「已隱藏」的空殼（不含內容）
    for (const r of this.sql.exec("SELECT n.id, n.x, n.sp, n.at, n.hidden, n.dev, n.parent, n.del, n.ed, COALESCE(v.score, n.rs, 0) AS s, (SELECT COALESCE(SUM(nv.v), 0) FROM note_votes nv WHERE nv.id = n.id) AS p, EXISTS (SELECT 1 FROM notes c WHERE c.parent = n.id) AS kids FROM notes n LEFT JOIN votes v ON v.dev = n.dev ORDER BY n.at DESC, n.id DESC LIMIT 400")) {
      const mine = !!dev && r.dev === dev && !r.del;
      if (r.hidden && !mine && !r.kids) continue;
      const shell = r.del || (r.hidden && !mine);
      notes.push({ id: r.id, x: shell ? "" : r.x, sp: shell ? 0 : r.sp ? 1 : 0, s: shell ? 0 : r.s, at: r.at, p: shell ? 0 : r.p, ...(r.parent ? { r: r.parent } : {}), ...(r.del ? { del: 1 } : {}), ...(r.ed && !shell ? { ed: 1 } : {}), ...(mineVotes[r.id] && !shell ? { my: mineVotes[r.id] } : {}), ...(mine ? { mine: 1 } : {}), ...(r.hidden ? { hidden: 1 } : {}), ...(withAuthor && !shell && isAccountDev(r.dev) ? { a: r.dev.slice(2) } : {}), ...(!shell && mark[r.id] ? mark[r.id] : {}) });
    }
    const reported = dev ? this.sql.exec("SELECT id FROM note_reports WHERE dev = ?", dev).toArray().map((r) => r.id) : [];
    return { notes, reported, max: NOTES_PER_FILM };
  }
  hasVoted(dev) { return this.sql.exec("SELECT 1 FROM votes WHERE dev = ?", dev).toArray().length > 0; }
  /** 舊版 App 的做法（一個人只有一則，可以改）：換掉他最新的那一則；x 空的 = 刪掉最新的那一則。要先評過分；回傳 null = 還沒評分 */
  async setNote(dev, x, sp, key, withAuthor = false) {
    if (!this.hasVoted(dev)) return null;
    const old = this.sql.exec("SELECT id, x FROM notes WHERE dev = ? AND parent = 0 AND del = 0 ORDER BY at DESC, id DESC LIMIT 1", dev).toArray()[0];
    if (old && x && old.x === x) this.sql.exec("UPDATE notes SET sp = MAX(sp, ?) WHERE id = ?", sp, old.id); // 只改「可能有雷」：可以自己加上，不能把被檢舉標上的拿掉
    else {
      if (old) this.dropNotes([old.id]);
      if (x) this.sql.exec("INSERT INTO notes (dev, x, sp, at) VALUES (?, ?, ?, ?)", dev, x, sp, Date.now());
    }
    await this.syncNotes(key);
    return this.listNotes(dev, withAuthor);
  }
  /** 這則貼文今天還收不收沒登入的留言／推噓；收就記一次 */
  anonRoom(id, k, max) {
    const day = twDay(), had = this.sql.exec("SELECT n FROM anon_day WHERE day = ? AND id = ? AND k = ?", day, id, k).toArray()[0];
    if (had && had.n >= max) return false;
    if (!had) this.sql.exec("DELETE FROM anon_day WHERE day < ?", day);
    this.sql.exec("INSERT INTO anon_day (day, id, k, n) VALUES (?, ?, ?, 1) ON CONFLICT(day, id, k) DO UPDATE SET n = n + 1", day, id, k);
    return true;
  }
  /** 新增一則短評，或回覆某一則（parent）。短評要先評過分、同一部片一個人最多 NOTES_PER_FILM 則；
   *  回覆不用先評分、一個人最多 REPLIES_PER_FILM 則。內容跟自己之前的一樣不重複加。回傳 null = 還沒評分；{ error } = 不行的原因 */
  async addNote(dev, x, sp, key, withAuthor = false, parent = 0, imported = false) {
    let target = null, root = 0; // target = 被回覆的那一則（發通知用）、root = 整串最上面那一則
    if (parent) {
      const p = this.sql.exec("SELECT id, parent, dev, x FROM notes WHERE id = ? AND hidden = 0 AND del = 0", parent).toArray()[0];
      if (!p) return { error: "parent gone" };
      if (p.dev !== dev) target = { a: isAccountDev(p.dev) ? p.dev.slice(2) : "", x: Array.from(plainNote(p.x)).slice(0, 40).join(""), id: p.id };
      // 討論串最多三層回覆（短評底下三層）：回第三層的，接在同一層後面。level = 被回的那一則在第幾層（短評本身是 0）
      let level = 0, up = p.parent;
      root = p.id;
      while (up && level < 9) { root = up; level++; up = (this.sql.exec("SELECT parent FROM notes WHERE id = ?", up).toArray()[0] || {}).parent || 0; }
      if (level >= 3) parent = p.parent;
    } else if (!this.hasVoted(dev)) return null;
    const mine = this.sql.exec("SELECT x, parent FROM notes WHERE dev = ? AND del = 0", dev).toArray();
    if (mine.some((r) => r.x === x && (r.parent || 0) === parent)) return { error: "duplicate" };
    if (mine.filter((r) => (parent ? r.parent : !r.parent)).length >= (parent ? REPLIES_PER_FILM : NOTES_PER_FILM)) return { error: parent ? "too many replies" : "too many notes" };
    if (parent && !isAccountDev(dev) && !this.anonRoom(root, "talk", ANON_REPLY_DAY)) return { error: "too many" };
    this.sql.exec("INSERT INTO notes (dev, x, sp, at, parent, im) VALUES (?, ?, ?, ?, ?, ?)", dev, x, sp, Date.now(), parent, imported ? 1 : 0);
    await this.syncNotes(key);
    return { ...this.listNotes(dev, withAuthor), ...(withAuthor && target ? { t: target } : {}) };
  }
  /** 刪掉自己的某一則 */
  async delNote(dev, id, key, withAuthor = false) {
    if (this.sql.exec("SELECT 1 FROM notes WHERE id = ? AND dev = ? AND del = 0", id, dev).toArray().length) { this.dropNotes([id]); await this.syncNotes(key); }
    return this.listNotes(dev, withAuthor);
  }
  /** 自己的短評事後補標（或取消）「有雷」：內容不能改，但有沒有雷可以改 */
  async spoilNote(dev, id, sp, key, withAuthor = false) {
    if (this.sql.exec("SELECT 1 FROM notes WHERE id = ? AND dev = ? AND del = 0", id, dev).toArray().length) { this.sql.exec("UPDATE notes SET sp = ? WHERE id = ?", sp ? 1 : 0, id); await this.syncNotes(key); }
    return this.listNotes(dev, withAuthor);
  }
  /** 改自己某一則的內容（和有沒有雷）：留言、推噓、照片都留著，時間不變，標上「已編輯」。
   *  跟自己另一則一模一樣的不收。o = 改之前的內容（只有走服務綁定進來的才帶：網頁版伺服器拿來比對新提到了誰，不傳給 App） */
  async editNote(dev, id, x, sp, key, withAuthor = false) {
    const old = this.sql.exec("SELECT x, parent FROM notes WHERE id = ? AND dev = ? AND del = 0", id, dev).toArray()[0];
    if (!old) return { error: "gone" };
    if (this.sql.exec("SELECT 1 FROM notes WHERE dev = ? AND del = 0 AND id != ? AND x = ? AND parent = ?", dev, id, x, old.parent || 0).toArray().length) return { error: "duplicate" };
    if (old.x !== x) this.sql.exec("UPDATE notes SET x = ?, sp = ?, ed = ? WHERE id = ?", x, sp ? 1 : 0, Date.now(), id);
    else this.sql.exec("UPDATE notes SET sp = ? WHERE id = ?", sp ? 1 : 0, id);
    await this.syncNotes(key);
    return { ...this.listNotes(dev, withAuthor), ...(withAuthor ? { o: old.x } : {}) };
  }
  /** 推或噓一則短評：v = 1 推、-1 噓、0 收回。一個人對一則只算一次，不能推噓自己的 */
  async voteNote(dev, id, v, key, withAuthor = false) {
    const note = this.sql.exec("SELECT dev, x FROM notes WHERE id = ? AND hidden = 0 AND del = 0", id).toArray()[0];
    if (note && note.dev !== dev) {
      if (v && !isAccountDev(dev) && !this.sql.exec("SELECT 1 FROM note_votes WHERE id = ? AND dev = ?", id, dev).toArray().length && !this.anonRoom(id, "act", ANON_VOTE_DAY)) return { error: "too many" };
      if (v) this.sql.exec("INSERT INTO note_votes (id, dev, v) VALUES (?, ?, ?) ON CONFLICT(id, dev) DO UPDATE SET v = excluded.v", id, dev, v);
      else this.sql.exec("DELETE FROM note_votes WHERE id = ? AND dev = ?", id, dev);
      await this.syncNotes(key);
    }
    // t = 被推噓的那一則是誰的（帳號才有 a）、內容開頭：只有走服務綁定進來的才會帶，網頁版伺服器拿來發通知，不會傳給 App
    return { ...this.listNotes(dev, withAuthor), ...(withAuthor && note && note.dev !== dev ? { t: { a: isAccountDev(note.dev) ? note.dev.slice(2) : "", x: Array.from(plainNote(note.x)).slice(0, 40).join(""), id } } : {}) };
  }
  /** 把匿名裝置在這部片的紀錄併進帳號。回傳帳號現在的 { s 分數, t 標籤, x 最新一則短評, sp, at }（沒有評分就是 s = 0） */
  async adopt(from, to, key) {
    if (this.hasVoted(from)) {
      this.ctx.storage.transactionSync(() => {
        if (this.hasVoted(to)) {
          // 帳號已經評過：裝置那一份拿掉（一個人不算兩票）；裝置回覆別人的那些歸到帳號名下
          this.dropNote(from);
          this.sql.exec("DELETE FROM votes WHERE dev = ?", from);
          this.sql.exec("UPDATE notes SET dev = ? WHERE dev = ?", to, from);
        } else {
          this.sql.exec("UPDATE votes SET dev = ? WHERE dev = ?", to, from);
          this.sql.exec("UPDATE notes SET dev = ? WHERE dev = ?", to, from);
        }
        // 裝置推噓過的也算到帳號上（帳號已經對同一則表過態的，以帳號的為準）；自己推自己的不算
        this.sql.exec("UPDATE OR IGNORE note_votes SET dev = ? WHERE dev = ?", to, from);
        this.sql.exec("DELETE FROM note_votes WHERE dev = ?", from);
        this.sql.exec("DELETE FROM note_votes WHERE dev = ? AND id IN (SELECT id FROM notes WHERE dev = ?)", to, to);
      });
      const out = this.count(to);
      await this.sync(key, out.dist, out.tags);
      await this.syncNotes(key);
    }
    const v = this.sql.exec("SELECT score, tags, at FROM votes WHERE dev = ?", to).toArray()[0];
    const n = this.sql.exec("SELECT x, sp FROM notes WHERE dev = ? AND parent = 0 AND del = 0 ORDER BY at DESC, id DESC LIMIT 1", to).toArray()[0];
    return { s: v ? v.score : 0, t: v && v.tags ? String(v.tags).split(",").filter(Boolean) : [], x: n ? n.x : "", sp: n && n.sp ? 1 : 0, at: v ? v.at : 0 };
  }
  /** 檢舉：一個人對一則只算一次，不能檢舉自己的。自動隱藏、自動標有雷只算登入的帳號；沒登入的照樣記下來給管理員複查 */
  async report(dev, id, why, key, withAuthor = false) {
    const note = this.sql.exec("SELECT dev, keep FROM notes WHERE id = ? AND del = 0", id).toArray()[0];
    if (note && note.dev !== dev) {
      this.sql.exec("INSERT OR IGNORE INTO note_reports (id, dev, why, at) VALUES (?, ?, ?, ?)", id, dev, why, Date.now());
      if (note.keep === 1) this.sql.exec("UPDATE notes SET keep = 3 WHERE id = ?", id); // 按過「沒問題」的又被檢舉：再審一次（照樣不自動隱藏）
      if (!note.keep) {
        const all = this.sql.exec("SELECT COUNT(*) AS c FROM note_reports WHERE id = ? AND substr(dev, 1, 2) = 'u_'", id).toArray()[0].c;
        const spoil = this.sql.exec("SELECT COUNT(*) AS c FROM note_reports WHERE id = ? AND why = 'spoiler' AND substr(dev, 1, 2) = 'u_'", id).toArray()[0].c;
        if (spoil >= REPORT_SPOILER) this.sql.exec("UPDATE notes SET sp = 1 WHERE id = ?", id);
        if (all >= REPORT_HIDE) this.sql.exec("UPDATE notes SET hidden = 1 WHERE id = ?", id);
      }
      await this.syncNotes(key);
    }
    return this.listNotes(dev, withAuthor);
  }
  /** 站長管理：隱藏、還原（還原後不再被自動隱藏）、刪除。keep 不是 0 = 站長處理過了（1 沒問題、2 隱藏）：不再算待處理，也不再自動隱藏；3 = 按過沒問題又被檢舉，要再審；被檢舉自動隱藏的 keep 是 0，還要審 */
  async moderate(op, id, key) {
    if (op === "hide") this.sql.exec("UPDATE notes SET hidden = 1, keep = 2 WHERE id = ?", id);
    if (op === "restore") this.sql.exec("UPDATE notes SET hidden = 0, keep = 1 WHERE id = ?", id);
    if (op === "delete") this.dropNotes([id]);
    await this.syncNotes(key, true);
    return { ok: true, left: this.sql.exec("SELECT COUNT(*) AS c FROM notes").toArray()[0].c };
  }
  /** 從備份匯回：內容一樣的不重複加。匯回的短評沒有作者（原作者不能再改），分數用備份裡記的 */
  async importNotes(list, key) {
    let added = 0;
    for (const n of list) {
      const x = cleanNote(n && n.x);
      if (!x || Array.from(x).length > NOTE_MAX_IMPORT || this.sql.exec("SELECT 1 FROM notes WHERE x = ?", x).toArray().length) continue;
      const s = Number(n.s);
      this.sql.exec("INSERT INTO notes (dev, x, sp, at, rs) VALUES (?, ?, ?, ?, ?)", "restored:" + crypto.randomUUID(), x, n.sp ? 1 : 0, Number(n.at) || Date.now(), Number.isInteger(s) && s >= 1 && s <= 10 ? s : 0);
      added++;
    }
    await this.syncNotes(key, true);
    return { ok: true, added };
  }
  /** 把這部片的短評同步到總表：看得到的（給匯出、備份）和被檢舉過的（給站長看）。失敗不影響使用者的操作 */
  async syncNotes(key, must = false) {
    if (!key) return;
    const visible = [], flagged = [];
    for (const r of this.sql.exec("SELECT n.id, n.x, n.sp, n.at, n.hidden, n.keep, n.parent, COALESCE(v.score, n.rs, 0) AS s, (SELECT COALESCE(SUM(nv.v), 0) FROM note_votes nv WHERE nv.id = n.id) AS p FROM notes n LEFT JOIN votes v ON v.dev = n.dev WHERE n.del = 0 ORDER BY n.at DESC, n.id DESC LIMIT 500")) {
      if (!r.hidden) visible.push({ id: r.id, x: r.x, sp: r.sp ? 1 : 0, s: r.s, at: r.at, ...(r.p ? { p: r.p } : {}), ...(r.parent ? { r: r.parent } : {}) });
      const why = {};
      for (const w of this.sql.exec("SELECT why, COUNT(*) AS c FROM note_reports WHERE id = ? GROUP BY why", r.id)) why[w.why] = w.c;
      if (r.hidden || Object.keys(why).length) flagged.push({ id: r.id, x: r.x, sp: r.sp ? 1 : 0, hidden: r.hidden ? 1 : 0, keep: r.keep && r.keep !== 3 ? 1 : 0, why, p: r.p, at: r.at });
    }
    // 帳號發的貼文（不含留言）：總表另外記「誰在哪部片發了哪一則」，個人的貼文清單才能照每一則的時間排、篩選
    const posts = this.sql.exec("SELECT n.id, n.dev, n.x, n.im, n.sp, n.at, n.hidden, COALESCE(v.score, n.rs, 0) AS s FROM notes n LEFT JOIN votes v ON v.dev = n.dev WHERE n.del = 0 AND COALESCE(n.parent, 0) = 0 AND substr(n.dev, 1, 2) = 'u_' ORDER BY n.id DESC LIMIT 500").toArray()
      .map((r) => ({ id: r.id, dev: r.dev, sp: r.sp ? 1 : 0, at: r.at, hidden: r.hidden ? 1 : 0, s: r.s || 0, q: !r.im && noteCounts(r.x) ? 1 : 0 }));
    try {
      await this.env.INDEX.get(this.env.INDEX.idFromName("all")).putNotes(key, visible, flagged, posts);
    } catch (e) {
      if (must) throw e;
    }
  }
  // ── 類別回報（審核制）──
  /** 管理員核可的類別覆蓋（代號陣列；沒有就空） */
  genreOverride() {
    const r = this.sql.exec("SELECT v FROM meta WHERE k = 'og'").toArray()[0];
    return r && r.v ? r.v.split(",").map(Number).filter((n) => n > 0) : [];
  }
  /** 使用者回報這部片的類別（勾選正確的類別組）：一台裝置一筆、可改。空陣列 = 收回自己的回報 */
  async reportGenres(dev, codes, key, src, extra) {
    const g = cleanGenres(codes);
    const x = extra || {};
    if (x.title) this.sql.exec("INSERT INTO meta (k, v) VALUES ('gt', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", x.title);
    const more = x.more && Object.keys(x.more).length ? x.more : null;
    if (src && (x.tid || x.tp || more)) src = JSON.stringify({ s: src, id: x.tid || 0, p: x.tp || "", ...(more ? { x: more } : {}) }); // 連 TMDB 編號、海報、其他建議的修改一起記，審核時看得到是哪一部
    if (g.length) this.sql.exec("INSERT INTO genre_reports (dev, g, at, src) VALUES (?, ?, ?, ?) ON CONFLICT(dev) DO UPDATE SET g = excluded.g, at = excluded.at, src = excluded.src", dev, g.join(","), Date.now(), src || "");
    else this.sql.exec("DELETE FROM genre_reports WHERE dev = ?", dev);
    const n = this.sql.exec("SELECT COUNT(*) AS c FROM genre_reports").toArray()[0].c;
    try { const idx = this.env.INDEX.get(this.env.INDEX.idFromName("all")); if (n) await idx.bumpGenre(key, n); else await idx.clearGenre(key); } catch (_) {}
    return { ok: true, og: this.genreOverride(), mine: g };
  }
  /** 管理員：這部片的待審回報（把相同的勾選組聚在一起、數人頭）和目前的覆蓋 */
  /** 管理員的貼文管理用：這幾則是哪個帳號發的（id → 帳號代號）。沒登入的裝置發的不列。只給管理入口用，不放進公開的匯出 */
  noteAuthors(ids) {
    const out = {};
    for (const id of (Array.isArray(ids) ? ids : []).slice(0, 500)) {
      const r = this.sql.exec("SELECT dev FROM notes WHERE id = ?", Number(id) || 0).toArray()[0];
      if (r && isAccountDev(r.dev)) out[id] = r.dev.slice(2);
    }
    return out;
  }
  genreReport() {
    const groups = {}, srcs = {};
    // 同一組類別、照同一部（連其他建議的修改都一樣）的聚在一起數人頭；選的是不同部的分開列
    for (const r of this.sql.exec("SELECT g, src FROM genre_reports")) { const k = r.g + "\n" + (r.src || ""); groups[k] = (groups[k] || 0) + 1; srcs[k] = r.src || ""; }
    const src = (t) => { if (t && t[0] === "{") { try { const o = JSON.parse(t); return { src: String(o.s || ""), tid: Number(o.id) || 0, tp: String(o.p || ""), ...(o.x && typeof o.x === "object" ? { more: o.x } : {}) }; } catch (_) {} } return { src: t || "", tid: 0, tp: "" }; };
    const reports = Object.keys(groups).map((k) => ({ g: k.split("\n")[0].split(",").map(Number), n: groups[k], ...src(srcs[k]) })).sort((a, c) => c.n - a.n);
    const t = this.sql.exec("SELECT v FROM meta WHERE k = 'gt'").toArray()[0];
    return { override: this.genreOverride(), reports, title: (t && t.v) || "" };
  }
  /** 管理員核可的海報（TMDB 路徑；沒有就空字串） */
  posterOverride() {
    const r = this.sql.exec("SELECT v FROM meta WHERE k = 'op'").toArray()[0];
    return (r && r.v) || "";
  }
  /** 管理員確認的 IMDb 對應（{id,name,year}；沒有就 null） */
  identOverride() {
    const r = this.sql.exec("SELECT v FROM meta WHERE k = 'oi'").toArray()[0];
    try { return r && r.v ? JSON.parse(r.v) : null; } catch (_) { return null; }
  }
  /** 管理員：只改（或拿掉）這部片的評分對應 */
  async setIdent(im, key) {
    if (im === undefined) return { error: "bad ident" };
    if (im) this.sql.exec("INSERT INTO meta (k, v) VALUES ('oi', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", JSON.stringify(im));
    else this.sql.exec("DELETE FROM meta WHERE k = 'oi'");
    try { await this.env.INDEX.get(this.env.INDEX.idFromName("all")).setGenreOver(key, this.genreOverride(), this.posterOverride(), im); } catch (_) {}
    return { ok: true, ident: im };
  }
  /** 管理員：只換（或拿掉）這部片的海報，類別和回報都不動 */
  async setPoster(p, key) {
    if (p === undefined) return { error: "bad poster" };
    if (p) this.sql.exec("INSERT INTO meta (k, v) VALUES ('op', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", p);
    else this.sql.exec("DELETE FROM meta WHERE k = 'op'");
    try { await this.env.INDEX.get(this.env.INDEX.idFromName("all")).setGenreOver(key, this.genreOverride(), p, this.identOverride()); } catch (_) {}
    return { ok: true, poster: p };
  }
  /** 管理員：套用一組類別當覆蓋，清掉這部片的回報。poster 有給就連海報一起換 */
  async applyGenre(codes, key, poster, ident) {
    if (poster) this.sql.exec("INSERT INTO meta (k, v) VALUES ('op', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", poster);
    if (ident) this.sql.exec("INSERT INTO meta (k, v) VALUES ('oi', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", JSON.stringify(ident));
    const g = cleanGenres(codes);
    if (g.length) this.sql.exec("INSERT INTO meta (k, v) VALUES ('og', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", g.join(","));
    else this.sql.exec("DELETE FROM meta WHERE k = 'og'");
    this.sql.exec("DELETE FROM genre_reports");
    try { const idx = this.env.INDEX.get(this.env.INDEX.idFromName("all")); await idx.clearGenre(key); await idx.setGenreOver(key, g, this.posterOverride(), this.identOverride()); } catch (_) {}
    return { ok: true, override: g, poster: this.posterOverride(), ident: this.identOverride() };
  }
  /** 管理員：忽略這部片的回報（清掉回報，覆蓋不動） */
  async clearGenre(key) {
    this.sql.exec("DELETE FROM genre_reports");
    try { await this.env.INDEX.get(this.env.INDEX.idFromName("all")).clearGenre(key); } catch (_) {}
    return { ok: true };
  }
  count(dev) {
    const dist = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (const r of this.sql.exec("SELECT score, COUNT(*) AS c FROM votes GROUP BY score")) if (r.score >= 1 && r.score <= 10) dist[r.score - 1] = r.c;
    const n = dist.reduce((a, b) => a + b, 0);
    const sum = dist.reduce((a, c, i) => a + c * (i + 1), 0);
    const tags = {};
    for (const r of this.sql.exec("SELECT tags FROM votes WHERE tags != ''")) for (const t of String(r.tags).split(",")) if (t) tags[t] = (tags[t] || 0) + 1;
    let mine = 0, myTags = [];
    if (dev) {
      const row = this.sql.exec("SELECT score, tags FROM votes WHERE dev = ?", dev).toArray()[0];
      mine = row ? row.score : 0;
      myTags = row && row.tags ? String(row.tags).split(",").filter(Boolean) : [];
    }
    const notes = this.sql.exec("SELECT COUNT(*) AS c FROM notes WHERE hidden = 0 AND del = 0").toArray()[0].c;
    return { n, avg: n ? Math.round((sum / n) * 10) / 10 : 0, dist, mine, tags, myTags, notes };
  }
}

/** 總表：所有有人評分的片，各分數人數（給 /v2/all 一次讀完）。換算成 10 分制以前存的是 5 格，讀出來時由上面的 dist10 補成 10 格 */
export class Index extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS summary (k TEXT PRIMARY KEY, d TEXT NOT NULL)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS genre_over (k TEXT PRIMARY KEY, g TEXT NOT NULL)");
    try { this.sql.exec("ALTER TABLE genre_over ADD COLUMN i TEXT NOT NULL DEFAULT ''"); } catch (_) {} // 管理員確認的 IMDb 對應（JSON）
    try { this.sql.exec("ALTER TABLE genre_over ADD COLUMN p TEXT NOT NULL DEFAULT ''"); } catch (_) {} // 管理員核可的海報（TMDB 路徑）
    this.sql.exec("CREATE TABLE IF NOT EXISTS genre_pending (k TEXT PRIMARY KEY, n INTEGER NOT NULL, at INTEGER NOT NULL)"); // 哪幾部片有待審的類別回報
    // 例外表：這個電影編號的評分、短評、片單存在哪個片名鍵底下（管理員核可的合併／分開才會有；平常是空的，各片照自己的片名存）
    this.sql.exec("CREATE TABLE IF NOT EXISTS film_alias (fid TEXT PRIMARY KEY, k TEXT NOT NULL, at INTEGER NOT NULL)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS combos (k TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL)"); // 連映場：片名鍵 → 哪幾部片（JSON）
    // 場次標示：管理員套用的（show_ev）和使用者回報、等審核的（show_rep，一台裝置一場一筆）；放映日過了就刪
    this.sql.exec("CREATE TABLE IF NOT EXISTS show_ev (k TEXT PRIMARY KEY, d TEXT NOT NULL, e TEXT NOT NULL, v TEXT NOT NULL)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS show_rep (k TEXT NOT NULL, dev TEXT NOT NULL, d TEXT NOT NULL, e TEXT NOT NULL, v TEXT NOT NULL, x TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (k, dev))");
    // 合併後的轉址：這個片名鍵的資料已經搬到另一個鍵底下（App 讀寫時直接換過去，不用先認出編號）
    this.sql.exec("CREATE TABLE IF NOT EXISTS key_fw (k TEXT PRIMARY KEY, t TEXT NOT NULL, at INTEGER NOT NULL)");
    // 改制時把總表清空一次（舊評分全部不算）；之後有人投票，那部片會再同步進來
    this.sql.exec("CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)");
    if (!this.sql.exec("SELECT v FROM meta WHERE k = 'reset'").toArray().length) {
      ctx.storage.transactionSync(() => {
        this.sql.exec("DELETE FROM summary");
        this.sql.exec("INSERT INTO meta (k, v) VALUES ('reset', ?)", String(RESET_BEFORE));
      });
    }
    this.sql.exec("CREATE TABLE IF NOT EXISTS notes (k TEXT PRIMARY KEY, v TEXT NOT NULL, f TEXT NOT NULL)");
    // 帳號發的貼文（不含留言）：誰（dev）在哪部片（k）發了哪一則（id）、發文時間、有沒有雷、那時的分數、有沒有被隱藏。內容不放這裡
    this.sql.exec("CREATE TABLE IF NOT EXISTS posts (k TEXT NOT NULL, id INTEGER NOT NULL, dev TEXT NOT NULL, at INTEGER NOT NULL, sp INTEGER NOT NULL DEFAULT 0, s INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (k, id))");
    this.sql.exec("CREATE INDEX IF NOT EXISTS posts_dev ON posts (dev, at)");
    // q = 算不算進徽章的片數（1 算、0 不算、-1 = 加這一欄以前的舊資料，還沒看過內容）
    if (!this.sql.exec("SELECT 1 FROM pragma_table_info('posts') WHERE name = 'q'").toArray().length) this.sql.exec("ALTER TABLE posts ADD COLUMN q INTEGER NOT NULL DEFAULT -1");
    // 心得標籤的欄位（後來才加的）
    if (!this.sql.exec("SELECT v FROM meta WHERE k = 'tags'").toArray().length) {
      ctx.storage.transactionSync(() => {
        this.sql.exec("ALTER TABLE summary ADD COLUMN t TEXT NOT NULL DEFAULT ''");
        this.sql.exec("INSERT INTO meta (k, v) VALUES ('tags', '1')");
      });
    }
  }
  put(key, dist, tags = {}) {
    if (dist.every((x) => !x)) this.sql.exec("DELETE FROM summary WHERE k = ?", key);
    else this.sql.exec("INSERT INTO summary (k, d, t) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET d = excluded.d, t = excluded.t", key, dist.join(","), Object.keys(tags).length ? JSON.stringify(tags) : "");
  }
  /** 一部片的短評：v = 看得到的（匯出、備份用），f = 被檢舉過或被隱藏的（站長管理用） */
  putNotes(key, visible, flagged, posts) {
    if (!visible.length && !flagged.length) this.sql.exec("DELETE FROM notes WHERE k = ?", key);
    else this.sql.exec("INSERT INTO notes (k, v, f) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, f = excluded.f", key, JSON.stringify(visible), JSON.stringify(flagged));
    if (Array.isArray(posts)) this.ctx.storage.transactionSync(() => {
      this.sql.exec("DELETE FROM posts WHERE k = ?", key);
      for (const p of posts) this.sql.exec("INSERT INTO posts (k, id, dev, at, sp, s, hidden, q) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", key, p.id, p.dev, p.at, p.sp ? 1 : 0, p.s || 0, p.hidden ? 1 : 0, p.q ? 1 : 0);
    });
  }
  /** 刪除帳號時要去看的片：有留言的（總表沒記留言是誰寫的，那幾部片自己會認）、有被檢舉或隱藏的、這個人發過貼文的。照片名鍵的順序，從 after 之後拿 */
  talkKeys(dev, after, limit) {
    return this.sql.exec(`SELECT k FROM notes WHERE k > ? AND (v LIKE '%"r":%' OR f != '[]' OR k IN (SELECT k FROM posts WHERE dev = ?)) ORDER BY k LIMIT ?`, after, dev, limit).toArray().map((r) => r.k);
  }
  /** 某個帳號的貼文（一則一筆，只有編號和排序、篩選要用的欄位，內容還是向那部片拿）。
   *  o：sort（add-／add+／score-／score+）、sc（hi／mid／lo）、yr（台灣時間的年份）、sp（1 只要有雷、0 只要沒雷）、hid（含被隱藏的：本人才給）、
   *  not（不要的片名鍵：設成只有自己看得到的）、only（[片名鍵, 編號] 的清單：只要這幾則）、offset、limit。
   *  ready = 舊貼文補登完了沒（還沒的話清單不完整，網頁伺服器照舊的做法） */
  postsBy(dev, o = {}) {
    const ready = this.sql.exec("SELECT 1 FROM meta WHERE k = 'posts_ready'").toArray().length > 0;
    const not = new Set(Array.isArray(o.not) ? o.not.map(String) : []), only = Array.isArray(o.only) ? new Set(o.only.map((x) => x[0] + "\n" + x[1])) : null;
    const yearOf = (at) => new Date(at + 8 * 3600e3).getUTCFullYear();
    // 一個人的貼文頂多幾千則：整份拿出來在這裡篩、排（條件裡有片名鍵的清單，寫成 SQL 反而麻煩）
    const mine = this.sql.exec("SELECT k, id, at, sp, s, hidden FROM posts WHERE dev = ? ORDER BY at DESC, id DESC LIMIT 5000", dev).toArray().filter((r) => (o.hid || !r.hidden) && !not.has(r.k) && !(o.film && r.k.startsWith("tv:")));
    const years = [...new Set(mine.map((r) => yearOf(r.at)))].sort((a, b) => b - a).map(String);
    const yr = /^20\d\d$/.test(String(o.yr || "")) ? Number(o.yr) : 0;
    const rows = mine.filter((r) => (o.sc === "hi" ? r.s >= 8 : o.sc === "mid" ? r.s >= 5 && r.s <= 7 : o.sc === "lo" ? r.s >= 1 && r.s <= 4 : true)
      && (!yr || yearOf(r.at) === yr) && (o.sp === 1 ? !!r.sp : o.sp === 0 ? !r.sp : true) && (!only || only.has(r.k + "\n" + r.id)));
    if (o.sort === "add+") rows.reverse();
    else if (o.sort === "score-") rows.sort((a, b) => b.s - a.s || b.at - a.at || b.id - a.id);
    else if (o.sort === "score+") rows.sort((a, b) => a.s - b.s || b.at - a.at || b.id - a.id);
    const offset = Math.max(0, Number(o.offset) || 0), limit = Math.max(1, Math.min(5000, Number(o.limit) || 20));
    return { ready, total: rows.length, all: mine.length, years, rows: rows.slice(offset, offset + limit).map((r) => ({ k: r.k, id: r.id, at: r.at, sp: r.sp, s: r.s, ...(r.hidden ? { hidden: 1 } : {}) })) };
  }
  /** 貼文管理用：[片名鍵, 編號] 的清單 → 同樣順序的帳號代號（by，查不到的是空字串：留言、沒登入的訪客）。ready = 舊貼文補登完了沒 */
  postAuthors(refs) {
    const by = (Array.isArray(refs) ? refs : []).slice(0, 1000).map(([k, id]) => { const r = this.sql.exec("SELECT dev FROM posts WHERE k = ? AND id = ?", String(k), Number(id) || 0).toArray()[0]; return r ? r.dev.slice(2) : ""; });
    return { ready: this.sql.exec("SELECT 1 FROM meta WHERE k = 'posts_ready'").toArray().length > 0, by };
  }
  /** 徽章用（只算電影，影集的貼文不算；使用者定的，2027-01-01）：這個帳號寫過貼文、算數的片，照第一次算進去的順序（一部片算一次、同一天最多 BADGE_DAY 部；被隱藏的、not 裡的不算）。
   *  unknown = 還沒看過內容的舊貼文在哪幾部片（呼叫的人重新同步那幾部之後再問一次） */
  badgeFilms(dev, not = [], since = 0) {
    const skip = new Set(Array.isArray(not) ? not.map(String) : []), unknown = new Set(), seen = new Set(), day = {}, films = [];
    for (const r of this.sql.exec("SELECT k, id, at, q FROM posts WHERE dev = ? AND hidden = 0 AND substr(k, 1, 3) != 'tv:' ORDER BY at, id LIMIT 5000", dev)) {
      if (skip.has(r.k) || seen.has(r.k)) continue;
      if (r.q === -1) { unknown.add(r.k); continue; }
      if (!r.q) continue;
      const d = Math.floor((r.at + 8 * 3600e3) / 864e5);
      if ((day[d] || 0) >= BADGE_DAY) continue;
      day[d] = (day[d] || 0) + 1;
      seen.add(r.k);
      films.push({ k: r.k, at: r.at });
    }
    return { ready: this.sql.exec("SELECT 1 FROM meta WHERE k = 'posts_ready'").toArray().length > 0, films, unknown: [...unknown],
      // since 以後每一則算數的貼文（每月主題用；同一部片再寫一則也列）
      posts: since ? this.sql.exec("SELECT k, at FROM posts WHERE dev = ? AND hidden = 0 AND q = 1 AND at >= ? AND substr(k, 1, 3) != 'tv:' ORDER BY at, id LIMIT 3000", dev, Number(since) || 0).toArray().filter((r) => !skip.has(r.k)) : [] };
  }
  /** 補登舊貼文用：有短評的片名鍵，從 after 之後拿 n 個（照字母順序，可以分批、可以重跑） */
  noteKeys(after, n) { return this.sql.exec("SELECT k FROM notes WHERE k > ? ORDER BY k LIMIT ?", String(after || ""), n).toArray().map((r) => r.k); }
  postsReady(on) { if (on) this.sql.exec("INSERT OR REPLACE INTO meta (k, v) VALUES ('posts_ready', ?)", String(Date.now())); else this.sql.exec("DELETE FROM meta WHERE k = 'posts_ready'"); }
  postsCount() { return { posts: this.sql.exec("SELECT COUNT(*) AS c FROM posts").one().c, films: this.sql.exec("SELECT COUNT(DISTINCT k) AS c FROM posts").one().c, ready: this.sql.exec("SELECT 1 FROM meta WHERE k = 'posts_ready'").toArray().length > 0 }; }
  allNotes() {
    const out = {};
    for (const r of this.sql.exec("SELECT k, v FROM notes WHERE v != '[]' ORDER BY k")) { try { out[r.k] = JSON.parse(r.v); } catch (_) {} }
    return out;
  }
  pending() {
    let n = 0;
    for (const r of this.sql.exec("SELECT f FROM notes WHERE f != '[]'")) { try { n += JSON.parse(r.f).filter((x) => !x.keep).length; } catch (_) {} }
    return n;
  }
  flagged() {
    const out = {};
    for (const r of this.sql.exec("SELECT k, f FROM notes WHERE f != '[]' ORDER BY k")) { try { out[r.k] = JSON.parse(r.f); } catch (_) {} }
    return out;
  }
  /** 每部片的心得標籤（各標籤幾人選）；沒有人選標籤的片不列 */
  allTags() {
    const out = {};
    for (const r of this.sql.exec("SELECT k, t FROM summary WHERE t != '' ORDER BY k")) { try { out[r.k] = JSON.parse(r.t); } catch (_) {} }
    return out;
  }
  dump(b) { return dumpOp(this.sql, b || {}); }
  all() {
    const out = {};
    for (const r of this.sql.exec("SELECT k, d FROM summary ORDER BY k")) out[r.k] = String(r.d).split(",").map(Number);
    return out;
  }
  /** 管理員核可的類別：全站一份清單（片的鍵 → 類別代號），清單篩選「無類別」時要知道哪些已經補過 */
  async setGenreOver(key, g, p, im) {
    const i = im ? JSON.stringify(im) : "";
    if (g.length || p || i) this.sql.exec("INSERT INTO genre_over (k, g, p, i) VALUES (?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET g = excluded.g, p = excluded.p, i = excluded.i", key, g.join(","), p || "", i);
    else this.sql.exec("DELETE FROM genre_over WHERE k = ?", key);
  }
  genreOverAll() {
    const over = {}, posters = {}, idents = {};
    for (const r of this.sql.exec("SELECT k, g, p, i FROM genre_over LIMIT 20000")) {
      if (r.g) over[r.k] = r.g.split(",").map(Number);
      if (r.p) posters[r.k] = r.p;
      if (r.i) { try { idents[r.k] = JSON.parse(r.i); } catch (_) {} }
    }
    const alias = {};
    for (const r of this.sql.exec("SELECT fid, k FROM film_alias LIMIT 5000")) alias[r.fid] = r.k;
    const fw = {};
    for (const r of this.sql.exec("SELECT k, t FROM key_fw LIMIT 5000")) fw[r.k] = r.t;
    const cb = {};
    for (const r of this.sql.exec("SELECT k, v FROM combos LIMIT 2000")) { try { cb[r.k] = JSON.parse(r.v); } catch (_) {} }
    const ev = [];
    for (const r of this.sql.exec("SELECT e, v FROM show_ev WHERE d >= ? LIMIT 3000", twDay(-1))) { try { const s = JSON.parse(r.v); ev.push({ c: s.c, d: s.d, t: s.t, k: s.k, l: s.l, ...(s.i ? { i: s.i } : {}), e: r.e }); } catch (_) {} }
    return { over, posters, idents, alias, fw, cb, ev };
  }
  /** 放映日過了的標示和回報刪掉（資料流程每小時會問一次待審清單，順便清） */
  showSweep() { for (const t of ["show_ev", "show_rep"]) this.sql.exec(`DELETE FROM ${t} WHERE d < ?`, twDay(-1)); }
  async reportShows(dev, list, e, x) {
    this.showSweep();
    const n = (q, ...a) => Number(this.sql.exec(q, ...a).toArray()[0].n);
    if (n("SELECT COUNT(*) AS n FROM show_rep WHERE dev = ? AND at > ?", dev, Date.now() - 86400e3) + list.length > SHOW_DAY || n("SELECT COUNT(*) AS n FROM show_rep") + list.length > SHOW_PEND) return { error: "too many requests, try later" };
    for (const s of list) {
      const k = showKey(s), on = this.sql.exec("SELECT e FROM show_ev WHERE k = ?", k).toArray()[0];
      if (on && on.e === e) continue; // 已經是這樣標了
      this.sql.exec("INSERT INTO show_rep (k, dev, d, e, v, x, at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(k, dev) DO UPDATE SET e = excluded.e, v = excluded.v, x = excluded.x, at = excluded.at", k, dev, s.d, e, JSON.stringify(s), x, Date.now());
    }
    return { ok: true };
  }
  /** 管理員：待審的（每一場各種類幾個人報、補充說明）和已經套用的。不帶裝置代號 */
  async showList() {
    this.showSweep();
    const by = {};
    for (const r of this.sql.exec("SELECT k, e, v, x FROM show_rep ORDER BY at")) {
      const o = (by[r.k] ||= { ...JSON.parse(r.v), n: 0, e: {}, x: [] });
      o.n++; o.e[r.e] = (o.e[r.e] || 0) + 1;
      if (r.x && o.x.length < 5 && o.x.indexOf(r.x) < 0) o.x.push(r.x);
    }
    return { pend: Object.values(by), on: this.sql.exec("SELECT e, v FROM show_ev ORDER BY d LIMIT 3000").toArray().map((r) => ({ ...JSON.parse(r.v), e: r.e })) };
  }
  /** 管理員：e = 種類（套用）、空字串（拿掉標示）、null（不採用）。這幾場的回報一併清掉 */
  async setShows(list, e) {
    this.showSweep();
    for (const s of list) {
      const k = showKey(s);
      if (e) this.sql.exec("INSERT INTO show_ev (k, d, e, v) VALUES (?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET e = excluded.e, v = excluded.v", k, s.d, e, JSON.stringify(s));
      else if (e === "") this.sql.exec("DELETE FROM show_ev WHERE k = ?", k);
      this.sql.exec("DELETE FROM show_rep WHERE k = ?", k);
    }
    return { ok: true, n: list.length };
  }
  /** 管理員：片名鍵 k 的資料已經搬到 to 底下；to 是空的 = 拿掉這條轉址。不留一路轉下去的（to 自己又被轉走的話直接指到終點） */
  async setFw(k, to) {
    if (to) {
      const end = this.sql.exec("SELECT t FROM key_fw WHERE k = ?", to).toArray()[0];
      const t = end ? end.t : to;
      if (t === k) return { error: "loop" };
      this.sql.exec("INSERT INTO key_fw (k, t, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET t = excluded.t, at = excluded.at", k, t, Date.now());
      this.sql.exec("UPDATE key_fw SET t = ? WHERE t = ?", t, k); // 原本指到 k 的，一起改指到終點
    } else this.sql.exec("DELETE FROM key_fw WHERE k = ?", k);
    return { ok: true, k, to: to || "" };
  }
  /** 管理員：這個電影編號的資料改存在 k 底下；k 是空的 = 拿掉這條例外 */
  async setCombo(k, cb) {
    if (cb) this.sql.exec("INSERT INTO combos (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", k, JSON.stringify(cb), Date.now());
    else this.sql.exec("DELETE FROM combos WHERE k = ?", k);
    return { ok: true, k, cb: cb || null };
  }
  async setAlias(fid, k) {
    if (k) this.sql.exec("INSERT INTO film_alias (fid, k, at) VALUES (?, ?, ?) ON CONFLICT(fid) DO UPDATE SET k = excluded.k, at = excluded.at", fid, k, Date.now());
    else this.sql.exec("DELETE FROM film_alias WHERE fid = ?", fid);
    return { ok: true, fid, k: k || "" };
  }
  async bumpGenre(key, n) { this.sql.exec("INSERT INTO genre_pending (k, n, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET n = excluded.n, at = excluded.at", key, n, Date.now()); }
  async clearGenre(key) { this.sql.exec("DELETE FROM genre_pending WHERE k = ?", key); }
  /** 有待審類別回報的片：片名鍵 → 回報人數（最近的在前） */
  genrePending() { const out = {}; for (const r of this.sql.exec("SELECT k, n FROM genre_pending ORDER BY at DESC LIMIT 300")) out[r.k] = r.n; return out; }
  /** 給用量頁看的評分統計：有評分的片數、總票數（一台裝置一部片一票）、平均每部幾人、有短評的片數、短評總數 */
  /** 新舊網址的請求數：meta 裡一天一筆，留 14 天（日期是 UTC，跟用量頁同一個算法） */
  hostAdd(o, c) {
    const k = "host:" + new Date().toISOString().slice(0, 10), had = this.sql.exec("SELECT v FROM meta WHERE k = ?", k).toArray()[0];
    const [a, b] = had ? had.v.split(",").map(Number) : [0, 0];
    this.sql.exec("INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", k, `${a + o},${b + c}`);
    if (!had) this.sql.exec("DELETE FROM meta WHERE k >= 'host:' AND k < ?", "host:" + new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10));
  }
  /** 日期 → [舊網址, 新網址] */
  hosts() { return Object.fromEntries(this.sql.exec("SELECT k, v FROM meta WHERE k >= 'host:' AND k < 'host;'").toArray().map((r) => [r.k.slice(5), r.v.split(",").map(Number)])); }
  stats() {
    let movies = 0, votes = 0;
    for (const r of this.sql.exec("SELECT d FROM summary")) {
      const n = String(r.d).split(",").reduce((a, x) => a + (Number(x) || 0), 0);
      if (n > 0) { movies++; votes += n; }
    }
    let noteMovies = 0, notes = 0;
    for (const r of this.sql.exec("SELECT v FROM notes WHERE v != '[]'")) { try { const l = JSON.parse(r.v).length; if (l) { noteMovies++; notes += l; } } catch (_) {} }
    return { movies, votes, noteMovies, notes, hosts: this.hosts() };
  }
  /** 上面那四個數字的明細：1～10 分各幾次、最多人評分的片、最多貼文的片（只有片名鍵和數量） */
  statsMore() {
    const dist = Array(10).fill(0), votes = [], notes = [];
    for (const r of this.sql.exec("SELECT k, d FROM summary")) {
      const d = dist10(String(r.d).split(",")), n = d.reduce((a, x) => a + x, 0);
      if (n > 0) { d.forEach((x, i) => { dist[i] += x; }); votes.push({ k: r.k, n, avg: Math.round((d.reduce((a, x, i) => a + x * (i + 1), 0) / n) * 10) / 10 }); }
    }
    for (const r of this.sql.exec("SELECT k, v FROM notes WHERE v != '[]'")) { try { const n = JSON.parse(r.v).length; if (n) notes.push({ k: r.k, n }); } catch (_) {} }
    const top = (l) => l.sort((a, b) => b.n - a.n).slice(0, 30);
    return { dist, votes: top(votes), notes: top(notes) };
  }
}

/** 每個 IP 一個計數器：時間窗內超過上限就拒絕，時間到自動清掉 */
export class Limit extends DurableObject {
  async hit(max, windowMs) {
    const now = Date.now();
    let w = (await this.ctx.storage.get("w")) || null;
    if (!w || now - w.start > windowMs) {
      w = { start: now, n: 0 };
      await this.ctx.storage.setAlarm(now + windowMs + 1000);
    }
    w.n++;
    await this.ctx.storage.put("w", w);
    return w.n <= max;
  }
  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}
