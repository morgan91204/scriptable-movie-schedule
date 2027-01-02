// 「快速紀錄」要出哪些片、照什麼順序（使用者定的，2027-01-02；規則在 docs/rules/record.md「快速紀錄」）。
// 用法：TMDB_TOKEN=… node tools/deck.mjs <評分 ratings-years.json> <海報 posters.json> <上一份 deck-at.json> <輸出 deck.json> <輸出 deck-at.json> [上一份 deck.json]
// - 片子來自年度票房裡已經認定編號、有海報的片，加上人工核對的經典片（tools/deck-classics.json，只用在這裡）。
// - 每部都問 TMDB 的台灣分級：限制級不放，查不到分級的也不放。查過的記在 deck-at.json，CYCLE 天重查（TMDB 的資料不可以存超過 6 個月）。
// - 沒有認定編號、片名還帶著版本字樣、同名的兩部片：寧可不放。
// 測試：node test/deck.mjs
import fs from "node:fs";
import { pathToFileURL } from "node:url";

export const ROUND = 20, ROUNDS = 20, WAIT = 14, FLOOR = 5e4, BIG = 3e5;
const CYCLE = 120, RETRY = 30, DROP = 170; // 幾天重查一次；查不到分級的幾天後再問；一直重查不成的最多用幾天
/** 一輪 20 部的排法：賣＝台灣賣座、舊／新＝看過的人多的舊片／近五年、台＝台灣片、日＝日本動畫 */
export const SLOTS = "賣舊台新賣日舊台賣新舊台日賣新舊台賣日舊".split("");
const BAD = /(?<!劇場|電影)版|周年|週年|加長|重映|修復|特別場|[＋+]|連映|演唱會|LIVE|音樂劇|歌劇|\[|【/i; // 整理過還帶著這些字＝認不準片名，不用
const full = (t) => t.replace(/\s*:\s*/g, (m, i) => (/[\u3400-\u9fff]/.test(t[i - 1] || "") ? "：" : m)); // 中文後面的半形冒號換全形（片名鍵不受影響）
const ago = (d, today) => (Date.parse(today) - Date.parse(d)) / 864e5;
/** 恐怖、紀錄片、演唱會（不是劇情片、動畫的音樂片）每一輪都不放；人工核對的經典片不看這個（《返校》《關於我和鬼變成家人的那件事》都標了恐怖） */
export const genreOut = (g) => g.some((x) => x === 27 || x === 99) || (g.includes(10402) && !g.includes(18) && !g.includes(16));

/** 認得準的片：同一個編號的重映、IMAX 併成一部；同一個片名鍵對到兩部片的都不用 */
export function pool({ core, years, countries, ratings, posters, classics = [], drop = {} }) {
  const byId = {}, keyOf = {}, out = [];
  const claim = (key, id) => (keyOf[key] ||= new Set()).add(id);
  for (const y of Object.keys(years)) for (const x of years[y]) {
    const k = core.yearRatingKey(x.name, x.release), r = ratings[k], key = core.communityKey(x.name);
    if (!r || !r.id || r.no) continue;
    claim(key, r.id);
    if (core.isMono(x.name) || core.isAudio(x.name) || core.comboLike(x.name)) continue;
    (byId[r.id] ||= []).push({ raw: x.name, t: core.stripFormatWords(core.baseTitle(x.name)).trim(), key, rel: x.release, r, p: posters[k] || "", land: countries[x.c] || x.country || "", tk: x.k || x.tickets || 0 });
  }
  for (const c of classics) claim(core.communityKey(c.t), c.id);
  for (const [id, l] of Object.entries(byId)) {
    const good = l.filter((x) => !BAD.test(x.t) && core.communityKey(x.t) === x.key); // 顯示的片名算出來的鍵要跟票房那一筆同一個，紀錄才不會分家
    if (!good.length || new Set(good.map((x) => x.key)).size > 1) continue;
    good.sort((a, b) => a.raw.length - b.raw.length || a.rel.localeCompare(b.rel));
    const g = good[0], r = g.r, p = l.map((x) => x.p).find(Boolean);
    if (!p || !r.y || !r.tm) continue;
    out.push({ id, tm: r.tm, t: full(g.t), key: g.key, y: r.y, rel: l.map((x) => x.rel).sort()[0], v: r.v || 0, g: r.g || [], p, land: g.land, tk: l.reduce((s, x) => s + x.tk, 0) });
  }
  // 經典片：票房裡已經有的就用票房那一筆；沒有的（2016 年以前）只有人工核對過的片名和編號，其他資料等問過 TMDB 才有
  for (const c of classics) if (!out.some((f) => f.id === c.id)) out.push({ id: c.id, tm: c.tm, t: c.t, key: core.communityKey(c.t), y: c.y, rel: `${c.y}-01-01`, v: 0, g: [], p: "", land: c.tw ? "台灣" : "", tk: 0, classic: 1 });
  for (const f of out) if (classics.some((c) => c.id === f.id)) f.classic = 1;
  return out.filter((f) => keyOf[f.key].size === 1 && !drop[f.id]);
}
/** 分級可以放嗎：限制級不放；TMDB 查不到的，只有人工核對過不是限制級的才放 */
export const certOk = (c, checked) => c !== "18" && !!(c || checked);
/** 分成幾組，各自排好順序 */
export function groups(films, today) {
  const ok = films.filter((f) => (f.classic || !genreOut(f.g)) && ago(f.rel, today) >= WAIT), now = Number(today.slice(0, 4));
  const isTw = (f) => /中華民國|台灣/.test(f.land), isJp = (f) => /日本/.test(f.land) && f.g.includes(16), byTk = (a, b) => b.tk - a.tk || b.v - a.v, byV = (a, b) => b.v - a.v;
  const rest = ok.filter((f) => !isTw(f) && !isJp(f)), big = rest.filter((f) => f.v).sort(byV), old = big.filter((f) => now - f.y > 5), cl = rest.filter((f) => f.classic);
  // 人工挑的經典片都有人看過，平均插進舊片那一組：每兩部放一部
  const mixed = []; { const a = cl.slice(), b = old.filter((f) => !f.classic); while (a.length || b.length) { if (a.length) mixed.push(a.shift()); if (b.length) mixed.push(b.shift()); } }
  const tw = ok.filter((f) => isTw(f) && f.tk >= FLOOR).sort(byTk), twc = ok.filter((f) => isTw(f) && f.classic && f.tk < FLOOR); twc.forEach((f, i) => tw.splice(Math.min(tw.length, 1 + i * 3), 0, f));
  return { 新: big.filter((f) => now - f.y <= 5 && !f.classic), 舊: mixed, 台: tw, 日: ok.filter((f) => isJp(f) && f.tk >= FLOOR).sort(byTk), 賣: rest.filter((f) => f.tk >= BIG && !f.classic).sort(byTk), big: [...big, ...tw] };
}
/** 同一個系列：TMDB 的系列一樣，或片名開頭兩個字一樣 */
const head = (core, t) => core.normTitle(t).replace(/^(劇場版|電影版|電影)|\d+/g, "").slice(0, 2);
export function order({ core, films, today, rounds = ROUNDS }) {
  const L = groups(films, today), used = new Set(), out = [];
  for (let i = 0; i < rounds; i++) {
    const ser = new Set();
    for (const s of SLOTS) {
      const can = (x) => !used.has(x.id) && !ser.has(head(core, x.t)) && !(x.c && ser.has(x.c)), f = L[s].find(can) || L.big.find(can);
      if (!f) continue;
      used.add(f.id); ser.add(head(core, f.t)); if (f.c) ser.add(f.c); out.push(f);
    }
  }
  // 系列的代號只給出現兩次以上的：手機把看過的拿掉、重新湊 20 部時，照它避開同一輪出兩部
  const ids = [], sid = new Map(), n = {};
  for (const f of out) { const a = head(core, f.t), g = sid.get(a) || (f.c && sid.get(f.c)) || ids.push(a); sid.set(a, g); if (f.c) sid.set(f.c, g); f.s = g; n[g] = (n[g] || 0) + 1; }
  return out.map((f) => ({ t: f.t, y: f.y, i: f.id, p: f.p, ...(n[f.s] > 1 ? { s: f.s } : {}) }));
}
/** TMDB 的台灣分級：查不到回空的；有好幾筆時只要有一筆是限制級就算限制級（"18"） */
export function certOf(d) {
  const l = ((((d && d.release_dates) || {}).results || []).find((r) => r && r.iso_3166_1 === "TW") || {}).release_dates || [], c = l.map((x) => String((x && x.certification) || "").trim()).filter(Boolean);
  return (d && d.adult) || c.some((x) => /18|限|^R$/i.test(x)) ? "18" : c[0] || "";
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { buildSync } = await import("esbuild"), { tmdbGet } = await import("./tmdb-fresh.mjs");
  const [ratingsPath, postersPath, atPath, outPath, outAt, prevPath] = process.argv.slice(2), TOKEN = (process.env.TMDB_TOKEN || "").trim(), get = tmdbGet(TOKEN);
  if (!TOKEN) { console.log("沒有 TMDB 金鑰，略過快速紀錄的選片"); process.exit(0); }
  const read = (p, d) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return d; } };
  const here = (p) => new URL(p, import.meta.url);
  const built = buildSync({ stdin: { contents: 'export { normTitle, baseTitle, communityKey, isMono, isAudio, comboLike, stripFormatWords, yearRatingKey } from "./core";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"deck"', IS_WEB: "false" } });
  const core = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
  const ratings = read(ratingsPath, {}).ratings || {}, posters = read(postersPath, {}).posters || {}, { years, countries = [] } = read(here("../dist/boxoffice-years.json"), { years: {} }), extra = { films: [], ok: {}, drop: {}, ...read(here("deck-classics.json"), {}) };
  if (Object.keys(ratings).length < 1000 || Object.keys(posters).length < 1000) { console.log("評分或海報沒讀到，略過快速紀錄的選片"); process.exit(0); }
  const at = read(atPath, {}).f || {}, now = Date.now(), day = Math.floor(now / 864e5), tpe = (t) => new Date(t + 8 * 3600e3).toISOString().slice(0, 10), today = tpe(now);
  if (prevPath && tpe(read(prevPath, {}).updated || 0) === today) { console.log("今天排過了"); process.exit(0); }
  const all = pool({ core, years, countries, ratings, posters, classics: extra.films, drop: extra.drop });
  // 每一組前面那些才問：排得到的大約是用量的兩倍
  const L = groups(all, today), want = new Map();
  for (const k of ["賣", "舊", "台", "新", "日"]) L[k].slice(0, 260).forEach((f) => want.set(f.id, f));
  for (const f of all) if (f.classic) want.set(f.id, f);
  const due = [...want.values()].filter((f) => { const a = at[f.id]; return !a || day - a.d >= (a.c ? CYCLE : RETRY) && day !== a.t; }).slice(0, Number(process.env.DECK_MAX) || 800);
  let n = 0, bad = 0; const q = due.slice();
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let f; bad < 10 && (f = q.shift()); ) {
      try {
        const d = await get(`/movie/${f.tm || f.id}?language=zh-TW&append_to_response=release_dates`);
        n++;
        if (d && d.imdb_id && d.imdb_id !== f.id) { at[f.id] = { d: day, c: "18" }; console.log(`編號對不上，不放：${f.t}`); continue; }
        at[f.id] = { d: day, c: certOf(d), ...(d && d.belongs_to_collection ? { s: d.belongs_to_collection.id } : {}), ...(d && f.classic ? { p: d.poster_path || "", g: (d.genres || []).map((x) => x.id) } : {}) };
      } catch (_) { bad++; if (at[f.id]) at[f.id].t = day; }
    }
  }));
  const ok = all.filter((f) => { const a = at[f.id]; if (!a || !certOk(a.c, extra.ok[f.id] || extra.films.some((c) => c.id === f.id && c.ok)) || day - a.d > DROP) return false; f.c = a.s || 0; if (!f.p) f.p = a.p || ""; if (!f.g.length) f.g = a.g || []; return !!f.p; });
  const films = order({ core, films: ok, today });
  for (const id of Object.keys(at)) if (!want.has(id) && day - at[id].d > CYCLE) delete at[id];
  console.log(`快速紀錄：認得準的 ${all.length} 部，這次問了 ${n} 部（沒問成 ${bad}），可以放的 ${ok.length} 部，排出 ${films.length} 部；限制級 ${[...want.keys()].filter((id) => at[id] && at[id].c === "18").length} 部、沒有台灣分級又還沒人工核對的 ${[...want.values()].filter((f) => !ok.includes(f) && at[f.id] && !at[f.id].c).length} 部`);
  if (process.env.DECK_LIST) for (const f of [...want.values()].filter((x) => !ok.includes(x) && at[x.id] && !at[x.id].c)) console.log([f.id, f.t, f.y, (f.tk / 1e4).toFixed(1) + "萬", f.v, f.land, f.g.join(",")].join("｜"));
  if (films.length < 100) { console.log("太少了，沿用上一份"); process.exit(0); }
  fs.writeFileSync(outPath, JSON.stringify({ updated: now, films }));
  fs.writeFileSync(outAt, JSON.stringify({ f: Object.fromEntries(Object.keys(at).sort().map((k) => [k, at[k]])) }));
}
