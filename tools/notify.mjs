// 通知用的精簡資料：收藏電影通知（web/push.js）每小時要判斷「開放場次了、上映了、快下檔了、影展開始了」，
// 這裡把判斷需要的東西整理成一個小檔（data 分支的 notify.json），Worker 不用自己去讀影城網站。
//   movies：片名鍵 → { s: 1 = 今天有場次（已上映）／0 = 還沒上映但已經排了場次, c: 今天放映的影城數, p: 看過最多的影城數, t: 片名 }
//   fests：影展代碼 → { name, start, end }
//     另外：r 上映日期、g 評分（i IMDb、t 番茄、p 爆米花）、f 這幾天有場次的特殊廳（IMAX、杜比…）、j 這幾天（今天和明天）有場次的影城編號
//   up：還沒有場次、只知道上映日期的片（片名鍵 → { t, r }），給「上映前提醒」和「每週新片」用
//   movies、up 的 id、y：電影編號、出品年（認得出來才有）；同名的兩部各有一筆，後出品的那一部代號是「片名鍵〔出品年〕」（見 tools/notify-id.mjs）
//   ppl：收藏影人的新片通知用。TMDB 電影編號 → { t 片名, k 片名鍵, r 上映日, i IMDb 編號, a 1 = 只知道哪一週, s 1 = 已上映／0 = 有場次還沒上映／沒有 = 還沒有場次, p 人物編號 }
//     只放還沒上映、或上映 14 天內的新片（老片重映不放）；人只算導演、監製、編劇、演員表前 10 位
//   fests 的 n：這個影展目前有幾部片（片單公布了沒）
//   cs／cc：影城代碼與所在縣市；每部片的 i 是「今天有場次的影城」在 cs 裡的編號（給「只算某些縣市／收藏影城」用）
//   每部片的 ev：特別場，種類 → 日期 → 影城編號（{"海報場":{"2027-01-02":[3]}}）；evAt = 這一輪連鎖影城的場次都有讀到（沒有就不判斷特別場，見 tools/notify-ev.mjs）
// 用法：node tools/notify.mjs <上一份 notify.json> <這次的 festival.json> <輸出檔> [這次的 tw-near.json] [這次的 official.json] [這次的 upcoming.json] [這次的 meta.json] [showtimes.json] [tw-far.json]
import fs from "node:fs";
import { buildSync } from "esbuild";
import { DOMParser } from "linkedom";
import { atCodeOf, loadKnown } from "./film-id.mjs";
import { eventDays, eventKinds, evReady } from "./notify-ev.mjs";
import { idFinder, carry, slots } from "./notify-id.mjs";
import { MIN_CINEMAS, seedCinemas } from "./tw-cinemas.mjs";

const [prevPath, festPath, outPath = "notify.json", nearPath = "", officialPath = "", upcomingPath = "", metaPath = "", showPath = "", farPath = ""] = process.argv.slice(2);
const mem = {};
seedCinemas(mem); // 場次通連不上時用上一份影城清單
const built = buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"server"' } });
const core = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
core.setPlatform({
  fetchText: async (url, headers) => { const r = await fetch(url, { headers, signal: AbortSignal.timeout(30000) }); return { status: r.status, body: await r.text() }; },
  runInWebView: async (body) => new Function("DOMParser", body)(DOMParser),
  loadSettingsJSON: async () => null,
  saveSettingsJSON() {},
  cacheGet: (k) => mem[k] ?? null,
  cacheSet: (k, v) => { mem[k] = v; },
  cachedImage: () => null,
  cacheImage: async () => null,
});
// 上映日期要用伺服器查好的那一份（meta.json），「還沒上映／已上映」才分得對，所以這裡不關掉它

const read = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return null; } };
const prev = read(prevPath) || { movies: {} };
const list = await core.loadMovies();
if (list.length < 20) { console.log(`片單太短（${list.length}），這次不更新通知資料`); process.exit(0); }
const cinemas = await core.loadCinemas().catch(() => []);
if (cinemas.filter((c) => c.source === "tw").length < MIN_CINEMAS) { console.log("影城清單讀不到：這次不更新通知資料（沒有各影城明細的不可以蓋掉上一份）"); process.exit(0); }
const upFile = read(upcomingPath), metaFile = read(metaPath), off = read(officialPath), todayISO = core.todayTPE();
const known = await loadKnown(core, ["meta", "upcoming", "official"]).catch(() => null);
const idOf = idFinder(core, { meta: metaFile, up: upFile, off, known });
const relOf = (r) => (/^\d{4}-\d{2}-\d{2}/.test(r || "") ? r.slice(0, 10) : "");
const listed = (l) => l.map((x) => { const k = core.communityKey(x.title || ""), r = relOf(x.release); return { x, k, r, ...carry(prev, k, r, idOf(x.title || "", r)) }; }).filter((e) => e.k);
const nowList = listed(list), upList = listed((((upFile || {}).films) || []).filter((f) => relOf(f.release) === f.release && f.release > todayISO));
const keys = slots([...nowList, ...upList]); // 上映中和即將上映一起分，同一部在兩邊是同一個代號
nowList.forEach((e, i) => { e.k = keys[i]; }); upList.forEach((e, i) => { e.k = keys[nowList.length + i]; });
/** 上一輪的同一部：代號可能因為多了同名的另一部而換掉，有編號就照編號找 */
const before = (k, id) => { const l = prev.movies || {}; return id && l[k] && l[k].id && l[k].id !== id ? Object.values(l).find((o) => o.id === id) : l[k]; };
const movies = {};
for (const { x: m, k, r: rel, id, y } of nowList) {
  const old = before(k, id);
  const c = m.comingSoon || m.noShowToday ? 0 : m.cinemaCount || 0;
  const cur = movies[k];
  // 同一把鍵有兩筆（片名帶不同裝飾字）：合在一起看
  movies[k] = { t: (cur && cur.t) || m.title, s: (cur && cur.s) || (m.comingSoon || m.pre || (m.only && m.noShowToday && !(old && old.s === 1)) ? 0 : 1) /* 搶先場還不算上映：上映日到了才發「上映了」；只在特定戲院排幾天的片，第一次放映那天才算（今天沒場次就發，會寫錯間數） */, c: Math.max(cur ? cur.c : 0, c), p: Math.max(cur ? cur.p : 0, old ? old.p || 0 : 0, c) };
  const r = (cur && cur.r) || rel;
  if (r) movies[k].r = r;
  if (cur && cur.id) { movies[k].id = cur.id; if (cur.y) movies[k].y = cur.y; } else if (id) { movies[k].id = id; if (y) movies[k].y = y; }
  const g = { ...((cur && cur.g) || {}) };
  if (m.score && !m.scoreFew) g.i = m.score;
  if (typeof m.tomato === "number") g.t = m.tomato;
  if (typeof m.popcorn === "number") g.p = m.popcorn;
  if (Object.keys(g).length) movies[k].g = g;
}
// 今天沒場次但還在上映的片（noShowToday）c 會是 0：不能因此判成「快下檔」，所以 c 是 0 的沿用上一次的數字
for (const k of Object.keys(movies)) if (movies[k].s === 1 && movies[k].c === 0) movies[k].c = Math.max((before(k, movies[k].id) || {}).c || 0, 4);
// 各影城今天的片單（場次通的 66 間連鎖，加上讀官網的幾間）→ 每部片今天在哪些影城放映
let evAt = 0;
const cs = [], cc = [], cn = []; // cn = 影城名稱（「收藏影城每週新片」的通知文字要用）
try {
  const today = core.todayTPE();
  const cityOf = {}, nameOf = {};
  for (const c of cinemas) { cityOf[c.id] = c.city; nameOf[c.id] = c.name; }
  const idxOf = (cinemaId) => { let idx = cs.indexOf(cinemaId); if (idx < 0) { idx = cs.push(cinemaId) - 1; cc.push(cityOf[cinemaId] || ""); cn.push(nameOf[cinemaId] || ""); } return idx; };
  /** 一間影城某一天的片單：isToday 的記進 i（今天有場次，只算已上映的片）；每一天都記進 j（這幾天有場次）和 f（特殊廳） */
  // 同名的兩部同時在演時，影城的片單分不出是哪一部的先照編號問；問不出來的兩邊都不算
  const pick = (x) => {
    const k = core.communityKey(x.title), two = Object.keys(movies).filter((o) => o.startsWith(k + "〔"));
    if (!two.length) return movies[k];
    const got = idOf(x.title, x.release || ""), hit = got.id && [k, ...two].find((o) => movies[o] && movies[o].id === got.id);
    return hit && x.release ? movies[hit] : movies[k] ? null : two.length === 1 ? movies[two[0]] : null;
  };
  const add = (cinemaId, list, isToday, withFormats) => {
    for (const x of core.splitMono(list)) {
      const m = pick(x);
      if (!m) continue;
      const idx = idxOf(cinemaId);
      if (isToday && m.s === 1) { (m.i ||= []); if (m.i.indexOf(idx) < 0) m.i.push(idx); }
      (m.j ||= []);
      if (m.j.indexOf(idx) < 0) m.j.push(idx);
      if (withFormats) for (const v of x.versions || []) for (const f of core.formatsOf(String(v.label || ""))) { (m.f ||= []); if (m.f.indexOf(f) < 0) m.f.push(f); }
    }
  };
  const near = read(nearPath);
  for (const [id, days] of Object.entries((near && near.days) || {})) for (const [date, day] of Object.entries(days)) if (date >= today) add(id, (day && day.movies) || [], date === today, true);
  // 讀官網的幾間（誠品、光點…）：廳名不是特殊廳的名稱，不算特殊廳
  for (const [id, d] of Object.entries((off && off.cinemas) || {})) for (const [date, list] of Object.entries(d.schedules || {})) if (date >= today && date <= core.addDays(today, 1)) add(id, list || [], date === today, false);
  // 特別場：後天以後和連鎖官網的場次也看（特典、應援場多半提早排）。管理員審核過的回報（showMark）一起算
  const src = { near, far: read(farPath), show: read(showPath), off };
  if (evReady(src)) {
    await core.loadOverAll().catch(() => null);
    const hm = new Date(Date.now() + 8 * 3600e3).toISOString().slice(11, 16);
    // 片名鍵對不到的（「燕尾蝶 跨年元旦特別場」）照清單併列的鍵再找一次，管理員合併過的寫法（「黑球相遇特別場」）也算；同一把鍵有兩部的不猜
    const bySame = {};
    for (const { x, k } of nowList) for (const t of [x.title, ...core.otherTitles(x)]) { const s = core.sameMovieKey(t); bySame[s] = s in bySame && bySame[s] !== k ? "" : k; }
    const twin = (t) => Object.keys(movies).some((o) => o.startsWith(core.communityKey(core.stripEventWords(t)) + "〔"));
    const pickEv = (x) => (movies[core.communityKey(x.title)] || twin(x.title) ? pick(x) : movies[bySame[core.sameMovieKey(x.title)]]) || null;
    for (const [id, d, l] of eventDays(core, src, today)) {
      if (!cityOf[id]) continue; // 清單上沒有的影城：App 裡找不到，不通知
      for (const x of core.splitMono(l)) {
        const kinds = eventKinds(core, id, d, x, d === today ? hm : ""), m = kinds.length ? pickEv(x) : null;
        if (!m) continue;
        const idx = idxOf(id);
        for (const k of kinds) { const at = ((m.ev ||= {})[k] ||= {}), a = (at[d] ||= []); if (a.indexOf(idx) < 0) a.push(idx); }
      }
    }
    evAt = Date.now();
  } else console.log("連鎖影城的場次少了一份：這一輪不判斷特別場");
} catch (e) { evAt = 0; console.log("各影城的明細這次沒有（只能算全台）：" + String(e.message || e)); }
const fests = {};
for (const f of ((read(festPath) || {}).festivals) || []) fests[f.id] = { name: f.name, start: f.start, end: f.end, n: Array.isArray(f.films) ? f.films.length : 0 };
// 還沒有場次的片（開眼的近期上映片單）：只留片名和上映日期
const up = {};
for (const { x: f, k, id, y } of upList) {
  if (movies[k] || up[k]) continue;
  up[k] = { t: f.title, r: f.release, ...(f.approx ? { a: 1 } : {}), ...(id ? { id } : {}), ...(y ? { y } : {}) };
}
// 收藏影人的新片：照同一個認定查到的人物編號（meta.json 的 pe、upcoming.json 的 pi），不用名字
let ppl = {};
if (upFile && Array.isArray(upFile.films) && metaFile && metaFile.movies) {
  const from = core.addDays(todayISO, -14);
  /** 老片重映：片名寫明是重映、修復，推出三年以上，或這個編號兩年以前就在台灣上映過（前一年的不算：影展、試映也會先有票房紀錄，例《完美家庭風暴》） */
  const rerun = (t, y, r, tt) => core.rerunByName(t) || (y > 0 && Number(r.slice(0, 4)) - y > 3) || (!!known && !!tt && known.byImdb(tt).years.some((k) => { const n = Number(String(k).split("|").pop()); return n > 0 && n <= Number(r.slice(0, 4)) - 2; }));
  const addP = (tm, ids, t, r, y, tt, more) => {
    if (!(tm > 0) || ppl[tm] || !Array.isArray(ids) || !/^\d{4}-\d{2}-\d{2}$/.test(r || "") || r < from || core.comboIs(t) || core.isMono(t) || rerun(t, y, r, tt)) return;
    const p = [...new Set([...(ids[0] || []), ...(ids[1] || []).slice(0, 10), ...(ids[2] || []), ...(ids[3] || [])])].filter((n) => n > 0);
    if (p.length) ppl[tm] = { t, k: core.communityKey(t), r, ...(tt ? { i: tt } : {}), ...more, p };
  };
  for (const m of list) {
    const e = metaFile.movies[core.normTitle(m.title)] || metaFile.movies[core.communityKey(m.title)], n = nowList.filter((x) => x.x === m).map((x) => movies[x.k])[0];
    if (e && e.pe && e.im && e.pe.id === e.im.id && n) addP(e.pe.tm, e.pe.i, m.title, n.r, Number(e.im.year) || 0, e.im.id, { s: n.s });
  }
  for (const f of upFile.films) { const x = (upFile.tmdb || {})[atCodeOf(f.url)] || {}; if (f.release > todayISO) addP(f.tm, f.pi, f.title, f.release, x.y || 0, x.tt || "", f.approx ? { a: 1 } : {}); }
} else ppl = prev.ppl || {}; // 這次少了一份資料：沿用上一次的，免得片子不見又出現、被當成新的
fs.writeFileSync(outPath, JSON.stringify({ updated: Date.now(), ...(evAt ? { evAt } : {}), cs, cc, cn, movies, up, fests, ppl }) + "\n");
console.log(`影人新片 ${Object.keys(ppl).length} 部；通知資料：${Object.keys(movies).length} 部片（已上映 ${Object.values(movies).filter((m) => m.s).length}）、${Object.keys(fests).length} 個影展、有電影編號的 ${[...Object.values(movies), ...Object.values(up)].filter((m) => m.id).length} 部、${cs.length} 間影城有明細、有特別場的 ${Object.values(movies).filter((m) => m.ev).length} 部；檔案 ${Math.round(fs.statSync(outPath).size / 1024)}KB`);
