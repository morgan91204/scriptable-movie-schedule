// 電影的「身分」：同一部片在即將上映、上映中、歷年電影三個階段只認定一次，各條資料流程共用。
// 不另外存一份表（幾條流程同時發佈會互相蓋掉），而是直接讀彼此已經發佈的結果，照可信度由高到低找：
//   1. 管理員認定（App 選片頁套用，存在評分伺服器）
//   2. 上映中資料（meta.json 的 im：TMDB 確認過的 IMDb 編號）
//   3. 即將上映（upcoming.json：開眼代號向 TMDB 驗證過的編號；more 是照 TMDB 的台灣上映日補的，本來就有編號）
//   4. 官網來源的戲院（official.json 的 ident：用英文片名＋片長向 TMDB 確認過的）
//   5. 歷年電影（ratings-years.json）
// 找得到就直接沿用，不再用片名去搜尋；找不到才由各流程自己搜尋。見 CLAUDE.md「同一部電影，只有一份資料」。
const RAW = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/";
const OVER = "https://ratings.movietimetw.com/v2/genre-over";
const get = async (url) => {
  try {
    const r = await fetch(url + (url.includes("?") ? "&" : "?") + "t=" + Math.floor(Date.now() / 600e3), { headers: { accept: "application/json" }, signal: AbortSignal.timeout(20000) });
    return r.ok ? await r.json() : null;
  } catch (_) { return null; }
};
const TT = /^tt\d{6,10}$/;
const yearOf = (s) => Number(String(s || "").slice(0, 4)) || 0;
/** 上映年對得上嗎（都知道才比；差一年以內算同一次上映） */
const yearOk = (a, b) => !a || !b || Math.abs(a - b) <= 1;
/** 這部片（哪一年推出的）有可能是這次上映的片嗎：比台灣上映年還晚一年以上才推出的不可能（是後來的同名片） */
const notFuture = (filmYear, releaseYear) => !filmYear || !releaseYear || filmYear <= releaseYear + 1;

/** 開眼電影代號（f＋三個字母＋八位數字）可能對應的 IMDb 編號。
 *  八位數字有三種情況：就是八位數的 IMDb 編號；七位數的 IMDb 編號前面多一碼；開眼自己編的號碼（台灣新片常見，跟 IMDb 無關）。
 *  所以只能當線索：兩種可能都回傳，呼叫的地方要向 TMDB 查到、而且片名或年份對得上才能採用 */
export function atCodeCandidates(code) {
  const d = (String(code || "").match(/^f[a-z]{3}(\d{7,8})$/) || [])[1];
  if (!d) return [];
  return d.length === 8 ? ["tt" + d, "tt" + d.slice(1)] : ["tt" + d];
}
export const atCodeOf = (url) => (String(url || "").match(/\/(f[a-z]{3}\d{7,8})\//) || [])[1] || "";

/** 即將上映片單（upcoming.json 的 films）裡的同一部片：{ release, en }，沒有回傳 null。
 *  有編號的照編號找；兩邊有一邊沒有編號時，片名鍵要完全相同，而且認定的那一部不是更早的同名舊片。
 *  只知道「哪一週」的（approx）不給日期；黑白版、連映場不找。照 TMDB 補的片（more）日期只供參考，不拿來用 */
export function soonFinder(core, up) {
  const tmdb = (up && up.tmdb) || {}, byId = {}, byKey = {};
  for (const f of (up && up.films) || []) {
    if (!f || !f.title || core.isMono(f.title) || core.comboLike(f.title)) continue;
    const t = tmdb[atCodeOf(f.url)], id = t && TT.test(t.tt || "") ? t.tt : "";
    const x = { id, release: !f.approx && /^\d{4}-\d\d-\d\d$/.test(f.release || "") ? f.release : "", year: yearOf(f.release), en: String(f.en || "").trim() };
    if (id) byId[id] ||= x;
    (byKey[core.communityKey(f.title)] ||= []).push(x);
  }
  return (title, im) => {
    if (core.isMono(title) || core.comboLike(title)) return null;
    const id = (im && im.id) || "";
    if (id && byId[id]) return byId[id];
    const same = (byKey[core.communityKey(title)] || []).filter((x) => !(id && x.id) && !(im && im.year && x.year && x.year - im.year > 1));
    return same.length === 1 ? same[0] : null;
  };
}

/** 讀進目前已經知道的認定。skip：這條流程自己的那一份不用讀（它手上有更新的） */
export async function loadKnown(core, skip = []) {
  const [over, meta, up, ry, off] = await Promise.all([
    get(OVER),
    skip.includes("meta") ? null : get(RAW + "meta.json"),
    skip.includes("upcoming") ? null : get(RAW + "upcoming.json"),
    skip.includes("years") ? null : get(RAW + "ratings-years.json"),
    skip.includes("official") ? null : get(RAW + "official.json"),
  ]);
  // 官網來源的戲院（誠品、光點…）認出來的：片名鍵 → 編號。官網會給英文片名和片長，認得出別的來源認不出的片
  const offBy = {};
  for (const r of Object.values((off && off.ident) || {})) if (r && r.t && TT.test(r.id || "")) offBy[core.communityKey(r.t)] = { id: r.id, name: String(r.n || ""), year: Number(r.y) || 0, rel: yearOf(r.rel) };
  const idents = (over && over.idents) || {};
  const movies = (meta && meta.movies) || {};
  const upFilms = (up && up.films) || [], upTmdb = (up && up.tmdb) || {};
  const ratings = (ry && ry.ratings) || {};
  // 即將上映：片名鍵 → [{ 上映年, 編號 }]
  const upBy = {};
  for (const f of upFilms) {
    const t = upTmdb[atCodeOf(f.url)];
    if (t && TT.test(t.tt || "")) (upBy[core.communityKey(f.title)] ||= []).push({ year: yearOf(f.release), id: t.tt, name: t.en || f.en || "" });
  }
  // 開眼還沒列、照 TMDB 的台灣上映日補進來的片（tools/upcoming-more.mjs）：編號直接記在那一筆上
  const upMore = ((up && up.more) || []).filter((f) => f && f.title && TT.test(f.tt || ""));
  for (const f of upMore) (upBy[core.communityKey(f.title)] ||= []).push({ year: yearOf(f.release), id: f.tt, name: f.en || "" });
  const sources = { admin: Object.keys(idents).length, meta: Object.values(movies).filter((e) => e.im && e.im.id).length, upcoming: Object.keys(upBy).length, years: Object.keys(ratings).length };
  /** 這部片（片名＋台灣上映年）已經認定是 IMDb 的哪一部了嗎。only：只看哪幾個來源 */
  function identOf(title, year, only) {
    const use = (s) => !only || only.includes(s);
    const ck = core.communityKey(title);
    if (use("admin")) {
      // 同一個片名、不同上映年各有一筆認定時，另外那幾筆存在「片名鍵|上映年」：這次上映年對得上（差一年以內）就用那一筆
      const sub = year ? Object.keys(idents).filter((k) => k.startsWith(ck + "|") && /^(?:19|20)\d\d$/.test(k.slice(ck.length + 1)) && Math.abs(Number(k.slice(ck.length + 1)) - year) <= 1).sort((p, q) => Math.abs(Number(p.slice(ck.length + 1)) - year) - Math.abs(Number(q.slice(ck.length + 1)) - year))[0] : "";
      const o = idents[sub || ck];
      if (o && TT.test(o.id || "") && yearOk(Number(o.ry) || 0, year) && notFuture(Number(o.year) || 0, year)) return { id: o.id, name: String(o.name || ""), year: Number(o.year) || 0, src: "admin", ...(o.nt === 1 ? { nt: 1 } : o.tr === 1 ? { tr: 1 } : {}) };
    }
    if (use("meta")) {
      const e = movies[core.normTitle(title)] || movies[ck];
      if (e && e.im && TT.test(e.im.id || "") && yearOk(yearOf(e.rd), year) && notFuture(Number(e.im.year) || 0, year)) return { id: e.im.id, name: String(e.im.name || ""), year: Number(e.im.year) || 0, src: "meta" };
    }
    if (use("upcoming")) {
      const u = (upBy[ck] || []).find((x) => yearOk(x.year, year));
      if (u) return { id: u.id, name: u.name, year: 0, src: "upcoming" };
    }
    if (use("official")) {
      const o = offBy[ck];
      if (o && yearOk(o.rel, year) && notFuture(o.year, year)) return { id: o.id, name: o.name, year: o.year, src: "official" };
    }
    if (use("years") && year) {
      const r = ratings[`${core.normTitle(title)}|${year}`] || ratings[`${ck}|${year}`];
      if (r && TT.test(r.id || "")) return { id: r.id, name: "", year: Number(r.y) || 0, src: "years" };
    }
    return null;
  }
  // 反過來查：這個 IMDb 編號在各階段的資料裡是哪一筆（官網來源的戲院先用英文片名＋片長認出是哪一部，再回頭找它在 App 裡叫什麼）
  const mono = (t) => /黑白版/.test(t || ""); // 黑白版記的是原版的編號：反過來查時不算，才不會把原版認成黑白版
  const num = (tt) => String(tt || "").replace(/\D/g, "").replace(/^0+/, "");
  const metaById = {}, upById = {}, yearsById = {};
  for (const [k, e] of Object.entries(movies)) if (!mono(k) && e.im && TT.test(e.im.id || "")) metaById[num(e.im.id)] = { key: k, rd: e.rd || "" };
  for (const [ck, arr] of Object.entries(upBy)) if (!mono(ck)) for (const u of arr) upById[num(u.id)] = { key: ck, year: u.year };
  for (const f of upMore) if (!mono(f.title)) upById[num(f.tt)] = { title: f.title, release: f.release || "" };
  for (const f of upFilms) { const t = upTmdb[atCodeOf(f.url)]; if (!mono(f.title) && t && TT.test(t.tt || "")) upById[num(t.tt)] = { title: f.title, release: f.release || "" }; }
  for (const [k, r] of Object.entries(ratings)) if (!mono(k) && TT.test(r.id || "")) (yearsById[num(r.id)] ||= []).push(k);
  /** { meta: {key, rd}?, upcoming: {title, release}?, years: ["片名鍵|年", …]? } */
  const byImdb = (tt) => ({ meta: metaById[num(tt)] || null, upcoming: upById[num(tt)] || null, years: yearsById[num(tt)] || [] });
  /** 來源把上映日給錯、管理員更正過的片：來源的日期對得上（rd0）就回傳更正後的日期，沒有回傳空字串 */
  function releaseFix(title, date) {
    const ck = core.communityKey(title), d = String(date || "").slice(0, 10);
    if (!d) return "";
    for (const k of Object.keys(idents)) {
      if (k !== ck && !(k.startsWith(ck + "|") && /^(?:19|20)\d\d$/.test(k.slice(ck.length + 1)))) continue;
      const o = idents[k];
      if (o && o.rd0 === d && /^\d{4}-\d\d-\d\d$/.test(o.rd || "")) return o.rd;
    }
    return "";
  }
  let soon; // 用到才建
  return { overOk: !!over /* false = 這次讀不到管理員的認定，不可以當成都拿掉了 */, identOf, byImdb, sources, releaseFix, ratings, soonOf: (title, im) => (soon ||= soonFinder(core, up))(title, im), hasUpcoming: !!(up && up.films && up.films.length) };
}
