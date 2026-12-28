// 收藏的舊片不可以被同名的新片接走：編號不同、而且查得到是另一年的那一部才分開；查不到的（當初認錯、後來更正）照舊。不上網。node test/fav-name.mjs
import { buildSync } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const out = path.join(os.tmpdir(), `fav-name-${process.pid}.mjs`);
buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: out, logLevel: "error", define: { APP_VERSION: '"t"', IS_WEB: "false" } });
const c = await import(out); fs.unlinkSync(out);
const now = Date.now(), Y = Number(c.todayTPE().slice(0, 4)), rel = `${Y}-01-05`;
const mv = (title) => ({ slug: title, title, en: "", rating: "", runtime: 100, release: rel, cinemaCount: 3, comingSoon: false });
const meta = (id) => ({ rd: rel, r: { imdb: { score: 7, url: `https://www.imdb.com/title/${id}/` } } });
const files = {
  "tw-movies.json": { updated: now, heads: {}, list: [mv("天羅地網"), mv("舊片重拍"), ...Array.from({ length: 30 }, (_, i) => mv(`片${i}`))] },
  "showtimes.json": { updated: now, cinemas: {} }, "at.json": { updated: now, theaters: [], days: {} },
  "meta.json": { updated: now, movies: { [c.normTitle("天羅地網")]: meta("tt9000001"), [c.normTitle("舊片重拍")]: meta("tt9000002") } },
};
// 片庫記得 1999 年那一部《天羅地網》
const film = { tmdb: 1, title: "天羅地網", id: "tt0155267", o: "", y: 1999, p: "/a.jpg", g: [], intro: "", director: "", cast: "", rt: 100 };
const mem = { "catalog.json": JSON.stringify({ films: { [c.communityKey("天羅地網")]: film }, miss: {} }) };
c.setPlatform({ cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, loadSettingsJSON: async () => null, saveSettingsJSON() {}, cachedImage: () => null, cacheImage: async () => null,
  fetchText: async (u) => { const f = (u.match(/\/data\/([\w.-]+\.json)/) || [])[1]; return files[f] ? { status: 200, body: JSON.stringify(files[f]) } : { status: 404, body: "" }; } });
let bad = 0;
const eq = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應為 ${JSON.stringify(want)}`}`); };
const kind = async (title, fid) => (await c.favMovieRows({ favorites: [], favMovies: [{ key: c.communityKey(title), title, at: 1, ...(fid ? { fid } : {}) }] }))[0].kind;
await c.loadFilmIndex();
eq("收藏 1999 年那一部：不接到正在上映的新片", await kind("天羅地網", "tt0155267"), "none");
eq("收藏的就是新片", await kind("天羅地網", "tt9000001"), "movie");
eq("沒記編號的照舊用片名找", await kind("天羅地網"), "movie");
eq("編號不同但哪裡都查不到（當初認錯的）：照舊當同一部", await kind("舊片重拍", "tt7777777"), "movie");
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
