// 貼文、片單記的片名沒有版本字樣（「東京教父」），伺服器資料照場次的片名記（「東京教父:4K數位修復版」）：要找到同一部、同一張海報；同名的別部片不可以配到。node test/base-poster.mjs
import { buildSync } from "esbuild";
const b = buildSync({ stdin: { contents: 'export * from "./src/core"; export { setPlatform } from "./src/platform";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"t"' } });
const c = await import("data:text/javascript;base64," + Buffer.from(b.outputFiles[0].text).toString("base64"));
const now = Date.now(), at = (id, year, p) => ({ seen: now, im: { id, name: id, year }, p, xa: now, r: {} });
const files = {
  "meta.json": { updated: now, movies: {
    "東京教父4k數位修復版": at("tt0388473", 2003, "https://image.tmdb.org/t/p/w500/tokyo.jpg"),
    "兩部同名4k修復版": at("tt1", 1990, "https://image.tmdb.org/t/p/w500/a.jpg"), "兩部同名數位修復版": at("tt2", 2010, "https://image.tmdb.org/t/p/w500/b.jpg"),
    "哥吉拉00": at("tt3", 2026, "https://image.tmdb.org/t/p/w500/g.jpg"),
  } },
  "posters.json": { posters: { "老片4k數位修復版|2020": "/old.jpg", "撞片4k修復版|2020": "/x.jpg", "撞片數位修復版|2020": "/y.jpg" } },
  "ratings-years.json": { ratings: { "禮物|2018": { a: 1, no: 1 }, "禮物|2015": { a: 1 } } },
};
const mem = {}, asked = [];
c.setPlatform({ fetchText: async (u) => { asked.push(u); const f = Object.keys(files).find((k) => u.includes("/data/" + k)); return f ? { status: 200, body: JSON.stringify(files[f]) } : { status: 404, body: "" }; }, runInWebView: async () => null, loadSettingsJSON: async () => null, saveSettingsJSON() {}, cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, cachedImage: () => null, cacheImage: async () => null });
let bad = 0; const eq = (n, a, b) => { const ok = a === b; if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `：${a}，應該是 ${b}`}`); };
const T = "https://image.tmdb.org/t/p/";
eq("縮圖：東京教父", await c.posterLight("東京教父"), T + "w500/tokyo.jpg");
eq("電影頁：同一張", await c.moviePoster("東京教父:4K數位修復版"), T + "w500/tokyo.jpg");
eq("年份是別的年代：不配", await c.serverMeta("東京教父", "2015-01-01"), null);
eq("對到兩部不同的片：放棄", await c.serverMeta("兩部同名"), null);
eq("黑白版不配原版", await c.serverMeta("哥吉拉-0.0 黑白版"), null);
eq("海報對照表：沒有版本字樣的片名", await c.posterLight("老片", "2020-05-01"), T + "w342/old.jpg");
eq("海報對照表：不同年不配", await c.serverPoster("老片", "2012-05-01"), "");
eq("海報對照表：同一年兩張不同的放棄", await c.serverPoster("撞片", "2020-05-01"), "");
// 查證過 TMDB 上沒有的歷年片（no）：海報空著，不用片名上網猜到同名的別部片
asked.length = 0;
eq("查證過沒有的片：清單空著", await c.posterLight("禮物", "2018-03-01"), "");
eq("查證過沒有的片：電影頁也空著", (await c.moviePoster("禮物", undefined, undefined, "2018-03-01")) || "", "");
eq("查證過沒有的片：沒有拿片名上網搜", asked.filter((u) => /%E7%A6%AE%E7%89%A9|禮物/.test(u)).length, 0);
await c.posterLight("禮物", "2015-03-01");
eq("同名、別的年份：照常上網找", asked.some((u) => /%E7%A6%AE%E7%89%A9|禮物/.test(u)), true);
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
