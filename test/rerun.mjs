// 重映的標示：有證據才寫「重映」、照編號接歷次上映、上映中的舊片不寫舊日期。node test/rerun.mjs
import { buildSync } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const out = path.join(os.tmpdir(), `rerun-${process.pid}.mjs`);
buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: out, logLevel: "error", define: { APP_VERSION: '"t"', IS_WEB: "false" } });
const c = await import(out); fs.unlinkSync(out);
let bad = 0;
const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `：${JSON.stringify(a)}，應該是 ${JSON.stringify(b)}`}`); };
Date.now = () => Date.parse("2026-12-25T12:00:00+08:00");

// 名稱｜官方日期｜國別｜IMDb 編號｜原片年
const F = [
  ["下女的誘惑", "2016-06-24", "韓國", "tt4016934", 2016], ["下女的誘惑 經典重映", "2024-03-15", "韓國", "tt4016934", 2016], ["下女的誘惑 導演加長版", "2026-09-26", "韓國", "tt4016934", 2016],
  ["燕尾蝶：數位經典版", "2021-07-14", "日本", "tt0117797", 1996], ["燕尾蝶　4K全新修復版", "2026-11-23", "日本", "tt0117797", 1996],
  ["航海王：奪寶爭霸戰", "2018-08-21", "日本", "tt9430698", 2019], ["航海王劇場版：奪寶爭霸戰", "2026-08-14", "日本", "tt9430698", 2019],
  // 編號認錯的（同一個編號、不同的片）
  ["墮落天使", "2016-12-02", "美國", "tt1564777", 2016], ["墮落天使  4K數位修復版", "2021-02-19", "香港", "tt1564777", 2016],
  ["熔爐", "2016-11-11", "韓國", "tt2070649", 2011], ["熔爐（經典劇場）", "2019-11-08", "英國", "tt2070649", 2011],
  ["攻殼機動隊", "2017-03-30", "美國", "tt1219827", 2017], ["攻殼機動隊(1995) 4K 數位修復版", "2026-08-28", "日本", "tt1219827", 2017],
  ["光", "2017-07-14", "日本", "tt6165792", 2017], ["光", "2025-10-03", "德國", "tt6165792", 2017],
  ["馴悍記", "2018-11-04", "俄羅斯", "tt9030400", 2018], ["馴悍記（莎翁經典劇集）", "2020-04-08", "英國", "tt9030400", 2018],
  ["當男人戀愛時", "2021-04-01", "中華民國", "tt14428606", 2021], ["當男人戀愛時", "2023-05-26", "韓國", "tt14428606", 2021],
  ["紅髮歌姬", "2022-08-13", "日本", "tt16183464", 2022], ["紅髮歌姬", "2022-08-19", "日本", "tt16183464", 2022], ["紅髮歌姬", "2026-07-17", "日本", "tt16183464", 2022],
  ["哥吉拉-0.0", "2023-11-03", "日本", "tt23289160", 2023], ["哥吉拉-0.0 黑白版", "2025-01-12", "日本", "tt23289160", 2023],
  ["驀然回首", "2024-07-22", "日本", "tt31711040", 2024], ["驀然回首", "2026-09-11", "日本", "tt39094466", 2026],
  ["航海王劇場版：發條島的冒險", "2026-10-03", "日本", "tt0832449", 2001], ["勸世三姊妹：大銀幕特別版", "2022-05-14", "中華民國", "tt1", 2022], ["惡童當街 經典重映", "2024-05-01", "日本", "", 0],
];
const box = F.map(([name, release, country], i) => ({ rank: i + 1, name, release, country, theaters: 10, week: null, total: 1000 }));
const years = {}; for (const x of box) (years[x.release.slice(0, 4)] ||= []).push(x);
const countries = [...new Set(F.map((f) => f[2]))];
const yFile = { end: "2026-12-20", countries, years: Object.fromEntries(Object.entries(years).map(([y, l]) => [y, l.map((x) => ({ ...x, c: countries.indexOf(x.country) }))])) };
const ratings = Object.fromEntries(F.filter((f) => f[3]).map((f) => [c.yearRatingKey(f[0], f[1]), { id: f[3], y: f[4] }]));
const im = (id, year) => ({ id, name: "", year });
const meta = { updated: Date.now(), movies: {
  神隱少女: { rd: "2022-09-08", im: im("tt0245429", 2001), rr: { id: "tt0245429", r: 1, d: "2026-11-27" } },
  老片查不到: { rd: "2010-09-08", im: im("tt2", 2001), rr: { id: "tt2" } }, 換過認定: { rd: "2026-12-11", im: im("tt3", 2025), rr: { id: "tt9", r: 1 } },
  盧丹的惡魔: { rd: "2026-11-27", im: im("tt0066993", 1971) }, 新片: { rd: "2026-12-11", im: im("tt4", 2025) } } };
const mem = {};
c.setPlatform({ cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, loadSettingsJSON: async () => null, saveSettingsJSON() {}, cachedImage: () => null, cacheImage: async () => null,
  fetchText: async (u) => { const d = /ratings-years\.json/.test(u) ? { updated: 1, total: 1, missed: 0, ratings } : /boxoffice-years\.json/.test(u) ? yFile : /boxoffice\.json/.test(u) ? { start: "2026-12-14", end: "2026-12-20", mode: "week", source: "s", list: [], years: {} } : /\/meta\.json/.test(u) ? meta : null; return d ? { status: 200, body: JSON.stringify(d) } : { status: 404, body: "" }; } });
await c.rerunDataReady();
const b = await c.loadBoxOfficeFull();
const X = (name, y) => Object.values(b.years).flat().find((x) => x.name === name && x.release.startsWith(String(y)));
const runs = (n, y) => c.boxRuns(X(n, y), b).length, tag = (n, y) => c.boxRunTag(X(n, y), b), type = (n, y) => Object.fromEntries(c.boxInfoRows(X(n, y), null))["上映類型"] || "";

eq("片名不同、編號和國別相同：接得起來", [runs("下女的誘惑", 2016), runs("下女的誘惑 導演加長版", 2026), runs("燕尾蝶：數位經典版", 2021), runs("航海王劇場版：奪寶爭霸戰", 2026)], [3, 3, 2, 2]);
eq("編號認錯的六組不接", [["墮落天使", 2016], ["熔爐", 2016], ["攻殼機動隊", 2017], ["光", 2025], ["馴悍記", 2018], ["當男人戀愛時", 2023]].map((a) => runs(...a)), [1, 1, 1, 1, 1, 1]);
eq("黑白版、同名不同編號的不接", [runs("哥吉拉-0.0", 2023), runs("驀然回首", 2026)], [1, 1]);
eq("差幾天的是同一次上映", [tag("紅髮歌姬", "2022-08-13"), tag("紅髮歌姬", "2022-08-19"), tag("紅髮歌姬", 2026), c.boxRunRows(X("紅髮歌姬", 2026)).pop().note], ["首輪", "首輪", "重映", "2 次上映"]);
eq("清單的標示", [tag("航海王劇場版：發條島的冒險", 2026), tag("勸世三姊妹：大銀幕特別版", 2022), tag("惡童當街 經典重映", 2024), tag("下女的誘惑", 2016), tag("燕尾蝶：數位經典版", 2021)], ["2001 年的片", "", "重映", "首輪", "1996 年的片"]);
eq("票房資訊的上映類型", [type("下女的誘惑 導演加長版", 2026), type("航海王劇場版：發條島的冒險", 2026), type("惡童當街 經典重映", 2024), type("勸世三姊妹：大銀幕特別版", 2022)], ["重映（2016 年上映過）", "2001 年的片", "重映", ""]);
await c.serverMeta("神隱少女");
eq("上映中的重映片：寫這一次的日期", c.oldFilm("神隱少女", "2022-09-08"), { tag: "重映", text: "重映（2001 年的片）", d: "2026-11-27" });
eq("來源沒有上映日：用資料流程查的", c.oldFilm("神隱少女", "").d, "2026-11-27");
eq("查不到這次的日期：不寫", c.oldFilm("老片查不到", "2010-09-08"), { tag: "2001 年的片", text: "2001 年的片", d: "" });
eq("老片第一次上映：不寫重映", c.oldFilm("盧丹的惡魔", "2026-11-27"), { tag: "1971 年的片", text: "1971 年的片", d: "2026-11-27" });
eq("新片、換過認定的、黑白版、還沒上映的不標", [c.oldFilm("新片", "2026-12-11"), c.oldFilm("換過認定", "2026-12-11"), c.oldFilm("神隱少女 黑白版", "2022-09-08"), c.oldFilm("神隱少女", "2027-01-08")], [null, null, null, null]);

// 資料流程：以前上映過沒有、這一次哪天上映
const src = fs.readFileSync(new URL("../tools/meta.mjs", import.meta.url), "utf8"), from = src.indexOf("export function twRuns"), fn = src.slice(from, src.indexOf("\n}\n", from) + 2).replace("export ", "");
const twRuns = new Function(`const DAY = 86400e3; ${fn}; return twRuns;`)();
const D = (d, type = 3, note = "") => ({ release_date: d + "T00:00:00.000Z", type, note });
eq("有更早的院線日＝重映；DVD、影展場不算", [twRuns([D("2001-12-28"), D("2026-11-27")], [], "2026-12-25"), twRuns([D("2002-07-19", 5), D("2015-11-01", 2, "Golden Horse Film Festival"), D("2026-12-11")], [], "2026-12-25")], [{ r: 1, d: "2026-11-27" }, { d: "2026-12-11" }]);
eq("官方票房有先前紀錄；都沒有資料", [twRuns([], ["2021-07-14", "2026-11-23"], "2026-12-25"), twRuns(null, [], "2026-12-25")], [{ r: 1, d: "2026-11-23" }, {}]);
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
