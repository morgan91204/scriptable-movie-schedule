// 國外影展：哪些註明算、多久查一次、內容沒變不換、App 端照編號查。不上網。node test/fest-abroad.mjs
import { buildSync } from "esbuild";
import fs from "node:fs";
import { FESTS, abroadOf, abroadList, abroadDue, abroadFile } from "../tools/fest-abroad.mjs";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應為 ${JSON.stringify(want)}`)); };
const at = (n) => FESTS.findIndex((f) => f[0] === n);
const of = (...rows) => abroadOf(rows.map(([c, d, note, type = 1]) => ({ iso_3166_1: c, release_dates: [{ release_date: d + "T00:00:00.000Z", note, type }] }))).map(([i, d]) => `${FESTS[i][0]} ${d}`);

// ── 哪些算 ──
eq("名稱、國家、月份都對：算，先放映的在前", of(["CA", "2024-09-07", "Toronto International Film Festival"], ["FR", "2024-05-21", "Cannes Film Festival"]), ["坎城影展 2024-05-21", "多倫多影展 2024-09-07"]);
eq("TIFF 在加拿大是多倫多、在日本是東京", of(["CA", "2024-09-07", "TIFF"], ["JP", "2024-10-30", "TIFF"]), ["多倫多影展 2024-09-07", "東京影展 2024-10-30"]);
eq("別的國家、別的活動不算", of(["RO", "2025-10-20", "Les Films de Cannes à Iași"], ["AR", "2024-05-24", "Cannes Film Festival Week"], ["FR", "2022-05-20", "Cannes Marché du Film"], ["FR", "2022-05-20", "Cannes Film Market"], ["CA", "2023-06-10", "Toronto Japanese Film Festival"], ["CA", "2023-09-10", "Toronto, Ontario"], ["US", "2022-10-14", "Telluride Horror Show"], ["KR", "2022-07-08", "Busan International Kids and Youth Film Festival"]), []);
eq("月份對不上、沒寫註明、電視播出不算", of(["IT", "2023-07-01", "Venice International Film Festival"], ["FR", "2023-05-20", ""], ["FR", "2009-05-20", "ARTE (Cannes 2009)", 6]), []);
eq("同一年留最早的一天，不同年各留一筆（修復版重放）", of(["FR", "1984-05-19", "Cannes Film Festival"], ["FR", "2024-05-24", "Cannes Film Festival (4K)"], ["FR", "2024-05-22", "Cannes Classics"]), ["坎城影展 1984-05-19", "坎城影展 2024-05-22"]);

// ── 查哪些、多久查一次 ──
const list = abroadList({ movies: { a: { im: { id: "tt0000001" } }, b: {}, c: { im: { id: "tt0000009" }, cb: [{ id: "tt0000002" }] } } }, { films: [{ url: "https://x/movie/fxen00000003/", tm: 33 }], tmdb: { fxen00000003: { tt: "tt0000003" } } }, { ratings: { "a|2020": { id: "tt0000001", tm: 11 }, "d|2018": { id: "tt0000004", tm: 44 }, "e|2018": { tm: 55 } } });
eq("上映中、連映的各片、即將上映、歷年都查，沒有編號的不查", Object.keys(list).sort(), ["tt0000001", "tt0000002", "tt0000003", "tt0000004", "tt0000009"]);
eq("同一個編號併成一筆", list.tt0000001, { tm: 11, soon: true, y: 2020 });
const now = Date.UTC(2026, 11, 25), ago = (d) => now / 3600e3 - d * 24;
eq("上映中一天一次、去年以後一週、更早一個月", [[true, 0, 0.5], [true, 0, 1.2], [false, 2025, 5], [false, 2025, 9], [false, 2018, 9], [false, 2018, 40]].map(([soon, y, d]) => abroadDue("tt0000001", { soon, y }, ago(d), now)), [false, true, false, true, false, true]);
eq("沒查過的馬上查", abroadDue("tt1", { soon: false, y: 2018 }, 0, now), true);
const one = abroadFile(null, { tt0000002: [[0, "2024-05-21"]], tt0000001: [] }, 1);
eq("沒有紀錄的不寫進去", Object.keys(one.films), ["tt0000002"]);
eq("內容沒變：連時間都不換", abroadFile(one, { tt0000002: [[0, "2024-05-21"]] }, 2), one);

// ── App 這一端 ──
const tmp = fs.mkdtempSync("/tmp/abroad-test-") + "/core.mjs";
buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: tmp, logLevel: "error" });
const core = await import(tmp);
const yr = (name, y, id) => [core.yearRatingKey ? core.yearRatingKey(name, `${y}-01-01`) : `${core.communityKey(name)}|${y}`, { id, tm: 1, y, a: 1 }];
const box = { 2024: [["大霧", "tt0000011"], ["同名", "tt0000012"], ["大霧 黑白版", "tt0000011"]], 2010: [["同名", "tt0000013"]] };
const files = {
  "fest-abroad.json": { updated: Date.now(), fests: FESTS.map((f) => f[0]), films: { tt0000011: [[at("多倫多影展"), "2023-09-08"], [at("坎城影展"), "2024-05-21"], [at("釜山影展"), "2024-10-03"], [at("柏林影展"), "2099-02-12"]], tt0000012: [[at("東京影展"), "2023-10-28"]], tt0000013: [[at("香港國際電影節"), "2009-04-01"]] } },
  "ratings-years.json": { total: 4, miss: {}, ratings: Object.fromEntries(Object.entries(box).flatMap(([y, l]) => l.map(([n, id]) => yr(n, y, id)))) },
  "boxoffice.json": { updated: Date.now(), end: "2026-12-20", list: [], year: [], years: {}, weeks: [] },
  "boxoffice-years.json": { end: "2026-12-20", years: Object.fromEntries(Object.entries(box).map(([y, l]) => [y, l.map(([name]) => ({ name, release: `${y}-01-01`, total: 1 }))])), countries: [], issuers: [] },
};
const mem = {};
core.setPlatform({ cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, loadSettingsJSON: async () => null, saveSettingsJSON() {}, fetchText: async (u) => { const f = files[decodeURIComponent(u.split("?")[0].split("/").pop())]; return f ? { status: 200, body: JSON.stringify(f) } : { status: 404, body: "" }; } });
eq("還沒讀：空的、不會出錯", core.abroadHits("大霧", "2024-01-01"), []);
await core.loadAbroad();
const hit = (...a) => core.abroadHits(...a).map((h) => `${h.name} ${h.day}`);
eq("照編號查到，還沒到的日期不列", hit("大霧", "2024-01-01"), ["多倫多影展 2023-09-08", "坎城影展 2024-05-21", "釜山影展 2024-10-03"]);
eq("電影頁那一行：坎城在前、最多兩個名稱", core.abroadLine(core.abroadHits("大霧", "2024-01-01")), "坎城、多倫多等 3 個");
eq("名稱去掉「國際電影節」", core.abroadLine(core.abroadHits("同名", "2010-01-01")), "香港");
eq("同名兩部各看各的", [hit("同名", "2024-01-01"), hit("同名", "2010-01-01")], [["東京影展 2023-10-28"], ["香港國際電影節 2009-04-01"]]);
eq("同名、不知道是哪一年：不給", hit("同名"), []);
eq("黑白版、連映場、沒有的片不給", [hit("大霧 黑白版", "2024-01-01"), hit("大霧 連映", "2024-01-01"), hit("沒有這部", "2024-01-01")], [[], [], []]);
console.log(bad ? `${bad} 項不對` : "全部通過");
process.exit(bad ? 1 : 0);
