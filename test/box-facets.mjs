// 篩選面板的格子：寫幾部，點下去就是幾部；順序固定、選了的不會不見（使用者同意的，2027-01-01）。node test/box-facets.mjs
import { buildSync } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const out = path.join(os.tmpdir(), `box-facets-${process.pid}.mjs`);
buildSync({ stdin: { contents: 'export * from "./core";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: out, logLevel: "error", define: { APP_VERSION: '"t"' } });
const c = await import(out); fs.unlinkSync(out);
let bad = 0, n = 0;
const ok = (name, v, more = "") => { n++; if (!v) { bad++; console.log("✗", name, JSON.stringify(more)); } };

// 60 部：40 部有票房資料（國別、發行商），20 部只有場次；類別各放 0～3 個；官方片名有幾部跟場次的寫法不同
const G = [18, 35, 16, 28, 27, 99], L = ["美國", "日本", "台灣", "中華民國", "法國##比利時", ""], F = ["車庫娛樂", "華納兄弟(遠東)股份有限公司", "牽猴子整合行銷", "采昌", ""];
const name = (i) => `第${i}號片`, day = (i) => new Date(Date.now() - (i + 3) * 864e5).toISOString().slice(0, 10), gs = (i) => G.filter((_, k) => (i * 7 + k * 3) % 5 === 0 && i % 9);
const x = (i) => ({ name: name(i), release: day(i), country: L[i % 6], issue: F[(i * 3) % 5], theaters: 9 + i, week: 1000 * (60 - i), total: 9000 * (60 - i), tickets: i % 8 ? 50 * (60 - i) : 0, rank: i + 1 });
const list = Array.from({ length: 40 }, (_, i) => x(i)), old = Array.from({ length: 30 }, (_, i) => ({ ...x(i + 100), release: `2024-03-${String(i + 1).padStart(2, "0")}`, week: null }));
const end = new Date(Date.now() - 4 * 864e5).toISOString().slice(0, 10), before = new Date(Date.now() - 11 * 864e5).toISOString().slice(0, 10), start = (e) => new Date(Date.parse(e) - 6 * 864e5).toISOString().slice(0, 10);
const box = { start: start(end), end, mode: "week", list, year: [], years: { [end.slice(0, 4)]: list, 2024: old }, weeks: [{ start: start(end), end }, { start: start(before), end: before }], weekLists: { [before]: list.slice(0, 7) }, source: "測試" };
const movies = Array.from({ length: 60 }, (_, i) => ({ slug: name(i), title: name(i), en: i % 2 ? "ODD" : "EVEN", release: day(i), runtime: 100, rating: "普", cinemaCount: 70 - i, score: 5 + (i % 40) / 10 }));
const meta = { movies: Object.fromEntries([...movies.map((m, i) => [m.title, i]), ...old.map((o, i) => [o.name, i + 100])].map(([t, i]) => [c.normTitle ? c.normTitle(t) : t, { g: gs(i) }])) };
const board = (o) => c.movieBoard(box, movies, { meta, ...o }), total = (b) => b.entries.length + b.rest.length;
const KEYS = [["genres", "genres", "selGenres", "genre"], ["countries", "countries", "selCountries", "country"], ["issuers", "issuers", "selIssuers", "issuer"]];
const b0 = board({});
ok("三組都有選項", KEYS.every(([, o]) => b0[o].length > 3), KEYS.map(([, o]) => b0[o]));
ok("「無類別」固定在最後", b0.genres[b0.genres.length - 1].id === "無類別", b0.genres);
ok("中華民國併進台灣、合拍片算第一國", b0.countries.some((z) => z.id === "台灣") && !b0.countries.some((z) => /中華民國|比利時/.test(z.id)), b0.countries);

ok("過去那一週只有 7 部", total(board({ sort: "week", week: before })) === 7);
const scopes = [["cinemas"], ["week"], ["total"], ["rating"], ["date"], ["tickets"], ["price"], ["week", { week: before }], ["total", { scope: "year", years: ["2024"] }], ["rating", { scope: "year", years: [end.slice(0, 4), "2024"] }], ["date", { scope: "year", years: ["2024"], status: "off" }]];
const sels = [{}, { genres: ["動畫"] }, { countries: ["日本"] }, { issuers: ["車庫娛樂"] }, { genres: ["動畫", "喜劇"], countries: ["美國", "台灣"] }, { countries: ["台灣"], issuers: ["牽猴子"] }, { query: "1" }, { query: "odd", genres: ["無類別"] }];
for (const [sort, more] of scopes) {
  const base = { sort, ...more }, order = board(base);
  for (const s of sels) {
    const now = board({ ...base, ...s }), tag = JSON.stringify([base, s]);
    for (const [opt, out, sel, all] of KEYS) {
      ok(`${tag} ${opt}：順序不變`, JSON.stringify(now[out].map((o) => o.id)) === JSON.stringify(order[out].map((o) => o.id)) || (more && more.week), now[out]);
      for (const id of s[opt] || []) ok(`${tag}：選了的「${id}」還在`, now[sel].includes(id) && now[out].some((o) => o.id === id), now[sel]);
      for (const o of now[out]) { const t = total(board({ ...base, ...s, [opt]: [o.id] })); ok(`${tag} ${opt}「${o.id}」寫 ${o.count} 部`, t === o.count, t); }
      { const t = total(board({ ...base, ...s, [opt]: [] })); ok(`${tag} ${opt} 全部`, t === now.facetAll[all], [t, now.facetAll[all]]); }
    }
    const un = board({ ...base, ...s, countries: [], issuers: [] }), none = [...un.entries, ...un.rest].filter((e) => { const r = list.find((y) => y.name === e.name) || old.find((y) => y.name === e.name); return !r || (!r.country && !r.issue); }).length;
    ok(`${tag}：沒有國別和發行商資料的部數`, now.noBox === none, [now.noBox, none]);
  }
}
// 票房讀不到：沒有國別、發行商可以選，之前選的不擋清單
{ const b = c.movieBoard(null, movies, { meta, countries: ["日本"] }); ok("票房讀不到：清單照列", b.entries.length === 60 && !b.countries.length && !b.selCountries.length, b.entries.length); }
ok("排序叫「放映影城」", b0.orders[0].label === "放映影城", b0.orders);
console.log(bad ? `${bad} 項沒過` : `全部通過（${n} 項）`); process.exit(bad ? 1 : 0);
