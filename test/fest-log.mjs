// 影展紀錄：怎麼累積、同名的片怎麼分、收藏的片影展結束後開哪一頁。不上網。node test/fest-log.mjs
import { buildSync } from "esbuild";
import fs from "node:fs";
import { buildFestLog } from "../tools/fest-log.mjs";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應為 ${JSON.stringify(want)}`)); };
const Y = new Date(Date.now() + 8 * 3600e3).getUTCFullYear(), day = (n) => new Date(Date.now() + 8 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const fest = (id, name, start, end, films) => ({ id: `${id}-${start.slice(0, 4)}`, name, start, end, films: films.map(([title, mins], i) => ({ id: `${id}${i}`, title, mins })), sessions: [{ film: `${id}0`, date: start, time: "19:00", venue: "", room: "", ticket: "" }] });
const tmp = fs.mkdtempSync("/tmp/festlog-test-") + "/core.mjs";
buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: tmp, logLevel: "error" });
const core = await import(tmp);

// ── 累積 ──
const old = fest("aa", "舊影展", `${Y - 2}-03-01`, `${Y - 2}-03-05`, [["老朋友", 90]]);
const past = fest("bb", "夏天影展", day(-30), day(-20), [["大霧", 134], ["老朋友", 91], ["同名", 103], ["重映老片", 120], ["只有影展", 80]]);
const live = fest("cc", "現在影展", day(-1), day(5), [["大霧2", 100], ["大霧", 134]]);
const box = { [Y]: [{ name: "同名", release: `${Y}-01-02`, total: 5 }], [Y - 1]: [{ name: "大霧", release: `${Y - 1}-12-27`, total: 9e7 }, { name: "大霧2", release: `${Y - 1}-12-20`, total: 1 }], [Y - 8]: [{ name: "同名", release: `${Y - 8}-06-01`, total: 3 }, { name: "重映老片", release: `${Y - 8}-06-15`, total: 2 }] };
const id = (k, y) => ({ 同名: { [Y]: "tt1", [Y - 8]: "tt2" } })[k]?.[y] || "";
const one = buildFestLog(null, [[old]], box, id, core.communityKey, 1);
const log = buildFestLog(one, [[past, live]], box, id, core.communityKey, 2);
eq("往年的影展留著、新的在前", log.fests.map((f) => f[1]), ["現在影展", "夏天影展", "舊影展"]);
eq("同一部片累積兩個影展", log.films["老朋友"].map(([i]) => log.fests[i][1]), ["夏天影展", "舊影展"]);
eq("同名兩部不同的片：認靠近影展的那一年", log.yr, { 同名: Y });
eq("內容沒變：跟上一份一模一樣（手機不用重抓）", buildFestLog(log, [[past, live]], box, id, core.communityKey, 3), log);

// ── App 這一端 ──
const files = { "fest-log.json": log, "festival.json": { updated: Date.now(), years: [Y], festivals: [past, live] }, "festival-index.json": { updated: Date.now(), years: [Y], n: 2, titles: [...past.films, ...live.films].map((x) => x.title) },
  "boxoffice.json": { updated: Date.now(), end: day(0), list: [], year: [], years: {}, weeks: [] }, "boxoffice-years.json": { end: day(0), years: box, countries: [], issuers: [] } };
log.updated = Date.now();
const mem = {};
core.setPlatform({ cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, loadSettingsJSON: async () => null, saveSettingsJSON() {}, fetchText: async (u) => { const f = files[decodeURIComponent(u.split("?")[0].split("/").pop())]; return f ? { status: 200, body: JSON.stringify(f) } : { status: 404, body: "" }; } });
await core.loadFestLog();
const names = (...a) => core.festHits(...a).map((h) => h.name);
eq("片長對得上", names("大霧", `${Y - 1}-12-27`, 134), ["現在影展", "夏天影展"]);
eq("片長差太多：不是同一部", names("大霧", `${Y - 1}-12-27`, 95), []);
eq("沒有片長：上映年差兩年內才算", [names("大霧", `${Y - 1}-12-27`).length, names("重映老片", `${Y - 8}-06-15`).length], [2, 0]);
eq("重映的老片：片長對得上就算", names("重映老片", `${Y - 8}-06-15`, 122), ["夏天影展"]);
eq("同名的老片：片長像也不算", [names("同名", `${Y - 8}-06-01`, 100), names("同名", `${Y}-01-02`, 103)], [[], ["夏天影展"]]);
const fav = (title, f) => ({ key: core.communityKey(title), title, at: 0, ...(f ? { fest: { id: f.id, film: f.films.find((x) => x.title === title).id, name: f.name } } : {}) });
const kind = async (f, keep) => { const r = (await core.favMovieRows({ favMovies: [f] }, keep))[0]; return r.kind + (r.target.x ? ":" + r.target.x.release.slice(0, 4) : ""); };
eq("從影展收藏、影展結束：開院線", await kind(fav("同名", past)), `box:${Y}`);
eq("從院線收藏、影展結束：開院線", await kind(fav("同名")), `box:${Y}`);
eq("影展進行中：開影展", [await kind(fav("大霧2", live)), await kind(fav("大霧2"))], ["fest", "fest"]);
eq("沒有院線資料：開影展", await kind(fav("只有影展", past)), "fest");
eq("認不出是不是同一部（很久以前上映的）：維持影展", await kind(fav("重映老片", past)), "fest");
eq("分享連結指定影展：開影展", await kind(fav("同名", past), true), "fest");
eq("分享連結沒指定影展：開院線", await kind(fav("同名"), true), `box:${Y}`);
console.log(bad ? `${bad} 項不對` : "全部通過");
process.exit(bad ? 1 : 0);
