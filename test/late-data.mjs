// 慢網路第一次打開：電影資料、官網場次超過時限才到，片單要自己補齊（不可以一直缺片、沒有評分）；手機讀的瘦身檔跟完整檔看到的一樣。
// 不連網、時間加快 10 倍。node test/late-data.mjs
import { buildSync } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { splitMeta, castKeep, FLOW_ONLY } from "../tools/meta-app.mjs";
const X = 10, RD = Date, T0 = RD.now(), ST = globalThis.setTimeout;
globalThis.Date = class extends RD { constructor(...a) { a.length ? super(...a) : super(Date.now()); } static now() { return T0 + (RD.now() - T0) * X; } };
globalThis.setTimeout = (f, ms, ...a) => ST(f, (ms || 0) / X, ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = path.join(os.tmpdir(), `late-data-${process.pid}.mjs`);
buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: out, logLevel: "error", define: { APP_VERSION: '"t"', IS_WEB: "false" } });
let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(`${v ? "✓" : "✗"} ${n}${v ? "" : "：" + JSON.stringify(more)}`); };

const now = Date.now(), id = (i) => "tt" + (1000000 + i);
const meta = { updated: now, cbTodo: ["某連映"], movies: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`片${i}`, {
  seen: now, imv: 1, tma: now, tv: { id: id(i) }, im: { id: id(i), name: "F" + i, year: 2026 }, r: { imdb: { score: 7.1, votes: 9000, url: `https://www.imdb.com/title/${id(i)}/` } }, g: [18],
  pe: { id: id(i), tm: 100 + i, d: "導演" + i, c: "演員甲、演員乙", i: [[1], [2, 3], [], []] }, ...(i === 3 ? { imo: 1, ab: { t: "管理員認定的簡介", d: "認定導演", c: "認定演員", i: [[9], [8], [], []] } } : {}) }])) };
const { app, cast } = splitMeta(meta);
const A = app.movies["片3"], C = cast.f[id(3)];
ok("瘦身檔：沒有資料流程的欄位和演職員名單", FLOW_ONLY.every((k) => !(k in A)) && JSON.stringify(A.pe) === '{"tm":103}' && JSON.stringify(A.ab) === '{"t":"管理員認定的簡介"}', A);
ok("瘦身檔：其他欄位、連映待辦照樣在", A.im.id === id(3) && A.r.imdb.score === 7.1 && A.imo === 1 && app.cbTodo.length === 1 && app.updated === now);
ok("演職員檔照編號記，認定的那一份也在", C.pe.d === "導演3" && !("tm" in C.pe) && C.ab.d === "認定導演" && !("t" in C.ab), C);
ok("沒有編號、或編號對不上的照原樣留在瘦身檔", splitMeta({ updated: 1, movies: { 甲: { pe: { id: "tt1", d: "丙" } }, 乙: { im: { id: "tt2" }, pe: { id: "tt3", tm: 5, d: "丁" } } } }).app.movies.乙.pe.d === "丁");
ok("名單沒變：一天內沿用上一份", castKeep({ ...cast, updated: now + 3600e3 }, cast) === cast && castKeep({ ...cast, updated: now + 90000e3 }, cast) !== cast && castKeep({ updated: now, f: {} }, cast).f !== cast.f);

const today = new Date(now + 8 * 3600e3).toISOString().slice(0, 10), film = (title) => ({ title, runtime: 100, rating: "", versions: [{ label: "數位", times: ["18:00"] }] });
const base = {
  "tw-movies.json": { updated: now, heads: {}, list: Array.from({ length: 30 }, (_, i) => ({ slug: `片${i}`, title: `片${i}`, en: "", rating: "", runtime: 100, cinemaCount: 3, comingSoon: false })) },
  "tw-near.json": { updated: now, days: { "vscinemas-xinyi": { [today]: { date: today, dates: [today], address: "", booking: "", movies: [film("片1")] } } } },
  "showtimes.json": { updated: now, cinemas: { "showtimes-xinxin": { at: now, schedules: { [today]: [film("秀泰獨家片")] } } } },
  "official.json": { updated: now, cinemas: { "spot-hs": { schedules: { [today]: [film("光點獨家片")] } } }, ident: {} },
  "at.json": { updated: now, theaters: [], days: {} }, "meta.json": meta, "meta-app.json": app, "cast-now.json": cast,
};
let n = 0;
async function start(slow = {}, mem = {}, files = base) {
  const c = await import(out + "?" + n++), asked = [];
  c.setPlatform({ cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, loadSettingsJSON: async () => null, saveSettingsJSON() {}, cachedImage: () => null, cacheImage: async () => null, runInWebView: async () => [],
    fetchText: async (u) => { const f = (u.match(/\/data\/([\w.-]+\.json)/) || [])[1]; asked.push(f || u); const s = slow[f]; if (typeof s === "function") { const r = s(); if (r) return r; } else if (s) await sleep(s); return files[f] ? { status: 200, body: JSON.stringify(files[f]) } : { status: 404, body: "" }; } });
  return { c, mem, asked };
}
const full = (l) => l.length === 32 && l.filter((m) => m.score === 7.1).length === 30;
{ // 電影資料 9 秒、官網 12 秒才到
  const { c, mem } = await start({ "meta-app.json": 9000, "official.json": 16000, "showtimes.json": 12000 });
  const l = await c.loadMovies(), t = Date.now();
  ok("時限內沒到：先列已經有的，標讀取中", l.length === 30 && !l[0].score && c.moviesReading(), l.length);
  let j, steps = 0; while ((j = c.dataLate()) && steps++ < 9) { await j; await c.loadMovies(); }
  const l2 = await c.loadMovies();
  ok("晚到的都補齊：片數、評分", full(l2) && !c.moviesReading(), [l2.length, steps]);
  ok("到了就補，不用等到下一次重試", Date.now() - t < 20e3 && steps <= 4, [Date.now() - t, steps]);
  ok("補齊後不再要求補畫", c.dataLate() === null);
  ok("存在手機上的是新的名稱", !!mem["meta-app.json"] && !mem["meta2.json"]);
  const p = await c.moviePeople("片5"), a = await c.movieAboutOver("片3"); ok("演職員、認定的簡介照編號拿到", p && p.director === "導演5" && p.ids[1].length === 2 && a && a.intro === "管理員認定的簡介" && a.director === "認定導演", [p, a]);
  ok("TMDB 連結照舊", (await c.tmdbMovieUrl("片5")).includes("/movie/105"));
}
{ // 第一次連不上（伺服器錯誤），一分鐘後恢復
  let k = 0; const { c } = await start({ "meta-app.json": () => (k++ ? null : { status: 500, body: "" }) });
  const l = await c.loadMovies(), t = Date.now();
  ok("讀不到：清單照列、不一直寫讀取中", l.length === 32 && !l[0].score); const j = c.dataLate(); await sleep(1000); ok("等重試的時候不標", !c.moviesReading());
  await j; ok("一分鐘後再試就補上", full(await c.loadMovies()) && Date.now() - t < 90e3, Date.now() - t);
}
{ // 瘦身檔還沒發佈
  const { c, asked } = await start({}, {}, { ...base, "meta-app.json": undefined, "cast-now.json": undefined });
  ok("沒有瘦身檔：退回完整的那一份", full(await c.loadMovies()) && asked.includes("meta.json") && c.dataLate() === null);
  const p = await c.moviePeople("片5"); ok("演職員用完整檔裡的，不另外讀", p && p.director === "導演5" && !asked.includes("cast-now.json"));
}
{ // 從舊版更新上來、剛好讀不到新的
  const old = { "meta2.json": JSON.stringify({ at: now - 7200e3, data: meta }) }, { c, mem } = await start({ "meta-app.json": () => ({ status: 500, body: "" }) }, old);
  ok("更新後讀不到新的：先用以前存的", full(await c.loadMovies()) && !!mem["meta2.json"]);
  const b = await start({}, { "meta2.json": JSON.stringify({ at: now - 7200e3, data: meta }) }); await b.c.loadMovies(); ok("新的存好了才丟掉以前的", !b.mem["meta2.json"] && !!b.mem["meta-app.json"]);
}
{ // 資料流程讀完整檔
  const { c, asked } = await start(); c.setMetaFull(true); const e = await c.serverMeta("片5"); ok("資料流程拿到的有演職員", e && e.pe.d === "導演5" && !asked.includes("meta-app.json"));
}
fs.unlinkSync(out);
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
