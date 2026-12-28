// 國外影展紀錄（fest-abroad.json，一百多 KB）：台灣上映過、上映中、即將上映的片，各在哪些知名的國外影展放映過。電影頁資訊欄的「國外影展：…」看這一份。
// 用法：node tools/fest-abroad.mjs <meta.json> <upcoming.json> <上一份 fest-abroad.json> <上一份 fest-abroad-at.json> <輸出檔> <查詢時間的輸出檔>
//   環境變數 TMDB_TOKEN；FESTIVAL_BASE = data 分支的網址（讀歷年評分的電影編號）；ABROAD_SECS = 最多查幾秒
//  { updated, fests: [影展名稱…]（電影頁上寫名稱的先後照這個順序）, films: { IMDb 編號: [[fests 的第幾個, 放映日]…]（先放映的在前） } }
//  只看電影編號（各階段已經認定好的），不用片名找。來源是 TMDB 各國上映日裡註明影展的那幾筆：網友填的，會混進市場展、巡迴放映，
//  所以名稱、國家、月份三樣都對得上才算；只代表放映過，不是入選或得獎。
//  updated 只在內容有變時才換。查詢時間另外放一個檔（App 不讀），免得每小時都讓手機重抓。
import fs from "node:fs";

/** [名稱, 國家, 註明的寫法, 最早月份, 最晚月份]。月份放寬到包含 2020～2021 疫情改期的那幾次 */
export const FESTS = [
  ["坎城影展", "FR", /\bcannes\b|quinzaine|un certain regard|semaine de la critique/i, 5, 7],
  ["威尼斯影展", "IT", /venice|venezia|biennale/i, 8, 9],
  ["柏林影展", "DE", /berlinale|berlin (international )?film fest/i, 2, 3],
  ["多倫多影展", "CA", /toronto (international )?film fest|\btiff\b/i, 9, 9],
  ["日舞影展", "US", /sundance/i, 1, 2],
  ["釜山影展", "KR", /[bp]usan (international )?film fest|\bbiff\b/i, 9, 10],
  ["東京影展", "JP", /tokyo (international )?film fest|\btiff\b/i, 10, 11],
  ["盧卡諾影展", "CH", /locarno/i, 8, 8],
  ["鹿特丹影展", "NL", /rotterdam|\biffr\b/i, 1, 2],
  ["聖賽巴斯提安影展", "ES", /san sebasti[aá]n|donostia/i, 9, 9],
  ["特柳賴德影展", "US", /telluride film fest/i, 8, 9],
  ["紐約影展", "US", /new york film fest|\bnyff\b/i, 9, 10],
  ["倫敦影展", "GB", /london film fest|\blff\b/i, 10, 10],
  ["卡羅維瓦利影展", "CZ", /karlovy/i, 6, 8],
  ["西南偏南影展", "US", /\bsxsw\b|south by southwest/i, 3, 3],
  ["翠貝卡影展", "US", /tribeca/i, 4, 6],
  ["安錫動畫影展", "FR", /annecy/i, 6, 6],
  ["香港國際電影節", "HK", /hong kong international film fest|\bhkiff\b/i, 3, 8],
  ["上海國際電影節", "CN", /shanghai international film fest|\bsiff\b/i, 6, 8],
  ["錫切斯影展", "ES", /sitges/i, 10, 10],
  ["富川奇幻影展", "KR", /(bucheon|puchon) international fantastic|\bbifan\b|\bpifan\b/i, 6, 7],
  ["全州影展", "KR", /jeonju/i, 4, 6],
  ["雪梨影展", "AU", /sydney film fest/i, 6, 11],
  ["墨爾本影展", "AU", /melbourne international film fest|\bmiff\b/i, 7, 8],
  ["奧斯汀奇幻影展", "US", /fantastic fest/i, 9, 9],
  ["蒙特婁奇幻影展", "CA", /fantasia/i, 7, 8],
];
/** 不是影展本身的放映：市場展、各地的「坎城週」、巡迴 */
const NOT = /\bmarket\b|march[eé] du film|festival week|film week|\btour\b/i;

/** TMDB 的 release_dates → [[第幾個影展, 日期]…]；同一個影展同一年只留最早的一天 */
export function abroadOf(results) {
  const got = new Map();
  for (const r of results || []) for (const x of (r && r.release_dates) || []) {
    const note = String((x && x.note) || "").trim(), d = String((x && x.release_date) || "").slice(0, 10);
    if (!note || !/^\d{4}-\d{2}-\d{2}$/.test(d) || !(x.type >= 1 && x.type <= 3) || NOT.test(note)) continue;
    const m = Number(d.slice(5, 7));
    const i = FESTS.findIndex(([, c, re, a, b]) => c === r.iso_3166_1 && m >= a && m <= b && re.test(note));
    if (i < 0) continue;
    const k = `${i}|${d.slice(0, 4)}`;
    if (!got.has(k) || d < got.get(k)[1]) got.set(k, [i, d]);
  }
  return [...got.values()].sort((a, b) => a[1].localeCompare(b[1]) || a[0] - b[0]);
}
const TT = /^tt\d{6,10}$/;
/** 要查哪些片：{ 編號: { tm, soon（上映中、即將上映）, y（最近一次的上映年） } } */
export function abroadList(meta, up, years) {
  const out = {};
  const add = (id, tm, soon, y) => { if (!TT.test(id || "")) return; const o = (out[id] ||= { tm: 0, soon: false, y: 0 }); o.tm ||= Number(tm) || 0; o.soon ||= soon; o.y = Math.max(o.y, y || 0); };
  for (const [k, v] of Object.entries((years && years.ratings) || {})) add(v.id, v.tm, false, Number(k.split("|").pop()) || 0);
  for (const e of Object.values((meta && meta.movies) || {})) { add(e.im && e.im.id, 0, true); for (const c of e.cb || []) add(c.id, 0, true); }
  const tm = (up && up.tmdb) || {};
  for (const f of (up && up.films) || []) { const t = tm[(String(f.url || "").match(/\/(f[a-z]{3}\d{7,8})\//) || [])[1] || ""]; if (t) add(t.tt, f.tm, true); }
  for (const f of (up && up.more) || []) if (f && f.tt) add(f.tt, f.tm, true); // 照 TMDB 的台灣上映日補的片
  return out;
}
const H = 3600e3;
/** 這一輪該查了嗎：上映中、即將上映一天一次，去年以後的一週一次，更早的一個月一次。每部片錯開一點，才不會全部擠在同一輪 */
export function abroadDue(id, f, at, now) {
  if (!at) return true;
  const days = f.soon ? 0.9 : f.y >= new Date(now).getUTCFullYear() - 1 ? 7 : 30;
  return now - at * H > days * 24 * H * (1 + (Number(id.slice(-2)) || 0) / 400);
}
/** 組出新的一份；內容沒變就連 updated 都不動 */
export function abroadFile(prev, films, now) {
  const body = { fests: FESTS.map((f) => f[0]), films: Object.fromEntries(Object.keys(films).sort().filter((k) => films[k].length).map((k) => [k, films[k]])) };
  const same = prev && JSON.stringify({ fests: prev.fests, films: prev.films }) === JSON.stringify(body);
  return { updated: same ? prev.updated : now, ...body };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [metaPath, upPath, prevPath, prevAtPath, outPath, atPath] = process.argv.slice(2);
  // 沒有這個檔（第一次）= null；有檔但讀不懂就停下來，不從零重建
  const read = (p) => (fs.existsSync(p) && fs.statSync(p).size ? JSON.parse(fs.readFileSync(p, "utf8")) : null);
  const token = process.env.TMDB_TOKEN || "", now = Date.now();
  const r0 = await fetch(`${process.env.FESTIVAL_BASE || ""}/ratings-years.json?t=${now}`, { signal: AbortSignal.timeout(60000) });
  if (!r0.ok) throw new Error(`ratings-years.json：${r0.status}`);
  const meta = read(metaPath), up = read(upPath), prev = read(prevPath);
  if (!meta || !up) throw new Error("上映中或即將上映的資料讀不到，這次不做");
  const list = abroadList(meta, up, await r0.json());
  // 影展的名單改過（順序、增減）：舊的紀錄是照舊名單的位置記的，全部重查一次
  const known = prev && JSON.stringify(prev.fests) === JSON.stringify(FESTS.map((f) => f[0])) ? prev : null;
  const seen = known ? read(prevAtPath) || {} : {};
  const films = {}, at = {};
  for (const id of Object.keys(list)) { if (known && known.films[id]) films[id] = known.films[id]; if (seen[id]) { at[id] = seen[id][0]; list[id].tm ||= seen[id][1]; } }
  const get = async (p) => {
    for (let i = 0; ; i++) {
      const r = await fetch("https://api.themoviedb.org/3" + p, { headers: { accept: "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, signal: AbortSignal.timeout(20000) }).catch(() => null);
      if (r && r.ok) return r.json();
      if (r && r.status === 404) return {};
      if (i >= 2) throw new Error("TMDB " + (r ? r.status : "連不上"));
      await new Promise((f) => setTimeout(f, 1500 * (i + 1)));
    }
  };
  const todo = Object.keys(list).filter((id) => abroadDue(id, list[id], at[id], now)).sort((a, b) => Number(list[b].soon) - Number(list[a].soon) || (at[a] || 0) - (at[b] || 0));
  const end = now + (Number(process.env.ABROAD_SECS) || 120) * 1000;
  let i = 0, ok = 0, bad = 0;
  await Promise.all(Array.from({ length: 12 }, async () => {
    while (i < todo.length && Date.now() < end && !(bad >= 20 && bad > ok)) {
      const id = todo[i++], f = list[id];
      try {
        if (!f.tm) f.tm = Number((((await get(`/find/${id}?external_source=imdb_id`)).movie_results || [])[0] || {}).id) || 0;
        films[id] = f.tm ? abroadOf((await get(`/movie/${f.tm}/release_dates`)).results) : [];
        at[id] = Math.floor(now / H); ok++;
      } catch (_) { bad++; }
    }
  }));
  if (bad > 5 && bad * 5 > ok + bad) throw new Error(`查詢失敗太多（${bad}／${ok + bad}），這次不寫`);
  const out = abroadFile(prev, films, now), n = Object.keys(out.films).length, was = known ? Object.keys(known.films).length : 0;
  if (was > 200 && n * 2 < was) throw new Error(`從 ${was} 部變成 ${n} 部，不對勁，這次不寫`);
  fs.writeFileSync(outPath, JSON.stringify(out) + "\n");
  fs.writeFileSync(atPath, JSON.stringify(Object.fromEntries(Object.keys(at).sort().map((id) => [id, [at[id], list[id].tm]]))) + "\n");
  console.log(`國外影展：${Object.keys(list).length} 部片裡 ${n} 部查得到；這次該查 ${todo.length}、查了 ${ok}、失敗 ${bad}、留到下一輪 ${todo.length - i}；${Math.round(fs.statSync(outPath).size / 1024)}KB${prev && prev.updated === out.updated ? "，內容沒變" : ""}`);
}
