// 只在場次通沒有的戲院排幾天的老片：不管場次來自開眼還是官網那一份，都不可以寫「即將上映」。node test/only-at.mjs
import { buildSync } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const out = path.join(os.tmpdir(), `only-at-${process.pid}.mjs`);
buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: out, logLevel: "error", define: { APP_VERSION: '"t"', IS_WEB: "false" } });
const c = await import(out); fs.unlinkSync(out);
const today = c.todayTPE(), day = (n) => new Date(Date.parse(today) + n * 864e5).toISOString().slice(0, 10), now = Date.now();
const film = (title) => ({ title, runtime: 0, rating: "", versions: [{ label: "一般場", times: ["18:00"] }] });
const files = {
  "tw-movies.json": { updated: now, heads: {}, list: Array.from({ length: 30 }, (_, i) => ({ slug: `片${i}`, title: `片${i}`, en: "", rating: "", runtime: 100, cinemaCount: 3, comingSoon: false })) },
  "showtimes.json": { updated: now, cinemas: {
    "at-t03312": { at: now, schedules: { [day(25)]: [film("阿拉斯加之死")], [day(20)]: [film("預售新片")], [day(3)]: [film("搶先新片")] } }, // 開眼沒有這間的場次
    "c-shin": { at: now, schedules: { [day(25)]: [film("秀泰先開賣")] } } } },
  "at.json": { updated: now, theaters: [], days: {} },
  "meta.json": { updated: now, movies: { 阿拉斯加之死: { im: { id: "tt0758758", name: "Into the Wild", year: 2007 } }, 預售新片: { rd: day(20) }, 搶先新片: { rd: day(10) } } },
};
const mem = {};
c.setPlatform({ cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, loadSettingsJSON: async () => null, saveSettingsJSON() {}, cachedImage: () => null, cacheImage: async () => null,
  fetchText: async (u) => { const f = (u.match(/\/data\/([\w.-]+\.json)/) || [])[1]; return files[f] ? { status: 200, body: JSON.stringify(files[f]) } : { status: 404, body: "" }; } });
const list = await c.loadMovies();
let bad = 0;
const eq = (n, t, want) => { const m = list.find((x) => x.title === t), got = m ? (m.comingSoon ? "即將上映" : m.pre ? "搶先場" : "特定幾天放映") : "沒有這部"; const ok = got === want; if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `：${got}，應該是 ${want}`}`); };
eq("只有官網那份有場次的戲院排的老片", "阿拉斯加之死", "特定幾天放映");
eq("首場就在上映日的預售照舊", "預售新片", "即將上映");
eq("上映日前先排的是搶先場", "搶先新片", "搶先場");
eq("連鎖影城先開賣的照舊", "秀泰先開賣", "即將上映");
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
