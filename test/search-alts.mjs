// 併進某部片的其他寫法也搜得到：「黑球相遇特別場」併進「黑球」之後，搜「黑球相遇」要找到「黑球」。node test/search-alts.mjs
import { buildSync } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const out = path.join(os.tmpdir(), `search-alts-${process.pid}.mjs`);
buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: out, logLevel: "error", define: { APP_VERSION: '"t"', IS_WEB: "false" } });
const c = await import(out); fs.unlinkSync(out);
const today = c.todayTPE(), tomorrow = new Date(Date.parse(today) + 864e5).toISOString().slice(0, 10), now = Date.now();
const film = (title) => ({ title, runtime: 160, rating: "", versions: [{ label: "一般場", times: ["16:00"] }] });
const row = (title) => ({ slug: title, title, en: "", rating: "", runtime: 160, cinemaCount: 3, comingSoon: false });
const files = {
  "tw-movies.json": { updated: now, heads: {}, list: [row("黑球"), row("特別場-跑趴男孩"), row("跑趴男孩"), ...Array.from({ length: 30 }, (_, i) => row(`片${i}`))] },
  "showtimes.json": { updated: now, cinemas: { "in89-pier2": { at: now, schedules: { [tomorrow]: [film("黑球相遇特別場"), film("黑球")] } } } },
  "at.json": { updated: now, theaters: [], days: {} },
  "meta.json": { updated: now, movies: {} },
};
const mem = {};
c.setPlatform({ cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, loadSettingsJSON: async () => null, saveSettingsJSON() {}, cachedImage: () => null, cacheImage: async () => null,
  fetchText: async (u) => {
    if (u.includes("/v2/genre-over")) return { status: 200, body: JSON.stringify({ over: {}, posters: {}, idents: {}, fw: { 黑球相遇: "黑球" } }) }; // 管理員合併過
    const f = (u.match(/\/data\/([\w.-]+\.json)/) || [])[1]; return files[f] ? { status: 200, body: JSON.stringify(files[f]) } : { status: 404, body: "" };
  } });
await c.loadOverAll();
await c.loadMovies();
let bad = 0;
const eq = async (q, want) => { const h = await c.globalSearch(q, []), got = h.now.map((m) => m.title), ok = !h.loose && JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} 搜「${q}」${ok ? "" : `：${JSON.stringify(got)}${h.loose ? "（寬鬆）" : ""}，應該是 ${JSON.stringify(want)}`}`); };
await eq("黑球", ["黑球"]);
await eq("黑球相遇", ["黑球"]); // 只有官網那份有的寫法
await eq("黑球相遇特別場", ["黑球"]);
await eq("相遇", ["黑球"]);
await eq("特別場-跑趴", ["跑趴男孩"]); // 場次通分開列的另一頁
{ // 特別場通知（tools/notify.mjs）靠這份寫法把「黑球相遇特別場」對回「黑球」
  const m = (await c.loadMovies()).find((x) => x.title === "黑球"), ok = c.otherTitles(m).some((t) => c.sameMovieKey(t) === c.sameMovieKey("黑球相遇特別場")); if (!ok) bad++;
  console.log(`${ok ? "✓" : "✗"} 特別場通知認得合併進來的寫法`);
}
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
