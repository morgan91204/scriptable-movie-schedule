// 「哪裡可以線上看」：伺服器整理 TMDB 的平台資料（一天內不重查、連不上用舊的），資料流程讀 Hami、friDay 和認片，App 併成一份。不上網，用記憶體裡的 SQLite。執行：node test/streams.mjs
import { DatabaseSync } from "node:sqlite";
import * as S from "../web/social.js";
import { hamiItems, friList, friFilm, same, pair, filmsBy, friSlices } from "../tools/streams.mjs";
import { buildSync } from "esbuild";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const db = new DatabaseSync(":memory:");
const sql = { exec(q, ...a) { const st = db.prepare(q), rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows, [Symbol.iterator]: () => rows[Symbol.iterator]() }; } };
S.socialInit(sql);
const calls = []; let down = false;
const pv = (provider_name, display_priority, logo_path = "/a.png") => ({ provider_name, display_priority, logo_path });
globalThis.fetch = async (u) => {
  calls.push(String(u)); if (down) return new Response("x", { status: 500 });
  const p = new URL(u).pathname;
  if (p.endsWith("/find/tt1375666")) return Response.json({ movie_results: [{ id: 27205 }] });
  if (p.includes("/find/")) return Response.json({ movie_results: [] });
  if (p.endsWith("/movie/27205/watch/providers")) return Response.json({ results: { TW: { flatrate: [pv("Catchplay", 16), pv("Netflix", 0)], ads: [pv("LINE TV", 20, "javascript:x")], rent: [pv("Apple TV Store", 9), pv("Catchplay", 16)], buy: [pv("Apple TV Store", 9)] }, US: { flatrate: [pv("Hulu", 1)] } } });
  if (p.endsWith("/movie/5/watch/providers")) return Response.json({ results: { US: {} } });
  return new Response("{}", { status: 404 });
};
const env = { TMDB_TOKEN: "x" };
const want = [["Netflix", "/a.png", "sub"], ["Apple TV Store", "/a.png", "rent", "buy"], ["Catchplay", "/a.png", "sub", "rent"], ["LINE TV", "", "free"]];
eq("IMDb 編號 → TMDB 編號", await S.tmidOf(env, sql, "tt1375666"), 27205);
eq("只留台灣的、照順序、同一家併成一筆、怪的圖示路徑不收", await S.filmStreams(env, sql, 27205), { tm: 27205, list: want });
let n = calls.length; await S.tmidOf(env, sql, "tt1375666"); await S.filmStreams(env, sql, 27205);
eq("一天內不重查", calls.length, n);
eq("台灣沒有上架：空的", await S.filmStreams(env, sql, 5), { tm: 5, list: [] });
eq("TMDB 沒有這部片：空的", await S.filmStreams(env, sql, 99), { tm: 99, list: [] });
eq("TMDB 沒有這個編號", await S.tmidOf(env, sql, "tt0000001"), 0);
n = calls.length; await S.tmidOf(env, sql, "tt0000001"); eq("沒有的編號 7 天內不重問", calls.length, n);
db.exec("UPDATE genre_find SET at = at - 2 * 86400000 WHERE k = 'wp:27205'"); down = true;
eq("TMDB 連不上：用舊的那一份", (await S.filmStreams(env, sql, 27205)).list, want);
eq("連不上又沒有舊的：丟錯", await S.filmStreams(env, sql, 7).then(() => "", (e) => e.message), "tmdb 500");
db.exec("UPDATE genre_find SET v = '3000' WHERE k LIKE '#20%'"); down = false;
eq("超過每天的上限：不再問", await S.filmStreams(env, sql, 8).then(() => "", (e) => e.message), "busy");

// ── 資料流程：Hami、friDay ──
const url = (id, t, sec, price) => `<url><loc>https://hamivideo.hinet.net/product/${id}.do?cs=2</loc><video:video><video:title><![CDATA[${t}]]></video:title><video:duration>${sec}</video:duration>${price === "" ? "" : `<video:price currency="TWD">${price}</video:price>`}</video:video></url>`;
const H = hamiItems("<urlset>" + url(1, "甲片", 6000, 0) + url(2, "甲片", 6010, 80) + url(3, "乙片", 3000, 60) + url(4, "丙片", 6000, "") + url(5, "丁片 黑白版", 6000, 0) + url(6, "戊片", 6000, 0) + "</urlset>");
eq("Hami：價格 0 是訂閱、有價格是單次付費、沒寫價格的不收", H.map((x) => [x.id, x.t, x.m, x.how]), [["1", "甲片", 100, "s"], ["2", "甲片", 100, "r"], ["3", "乙片", 50, "r"], ["5", "丁片 黑白版", 100, "s"], ["6", "戊片", 100, "s"]]);
eq("friDay 分類頁：片號、片名不重複，知道有幾頁", friList('<a href="/movie/detail/7"><img></a><a style="x" href="/movie/detail/7" title="A &amp; B">A</a><a href="?tagId=0&amp;page=3">3</a><a href="?page=2">2</a>'), { list: [["7", "A & B"]], last: 3 });
const fp = (li) => `"duration":"PT119M", "copyrightYear": "2025" <p class="item-title">適用方案</p> <ul class="x"> ${li.map((x) => `<li class="item-option">${x}</li>`).join(" ")} </ul>`;
eq("friDay 單片頁：年份、片長、方案", friFilm(fp(["影劇", "單次付費", "數位珍藏"])), { y: 2025, m: 119, how: "srb", odd: [] });
eq("沒看過的方案名稱另外記", friFilm(fp(["用券"])), { y: 2025, m: 119, how: "", odd: ["用券"] });
eq("不是電影頁", friFilm("<html>檢查中</html>"), null);
const f = { y: 2023, tw: 2025, rt: 100 };
eq("Hami 沒有年份：片長差 5 分鐘內才算", [same(f, { m: 104 }), same(f, { m: 106 }), same(f, { m: 0 }), same({ ...f, rt: 0 }, { m: 100 })], [true, false, false, false]);
eq("friDay：年份差一年內；寫台灣上映年的要片長對得上；片長差太多不算", [same(f, { y: 2024, m: 0 }), same(f, { y: 2025, m: 101 }), same(f, { y: 2025, m: 0 }), same(f, { y: 2023, m: 130 }), same(f, { y: 2018, m: 100 })], [true, true, false, false, false]);
const by = filmsBy({ "甲片|2024": { tm: 11, y: 2023 }, "乙片|2020": { tm: 12, y: 2020 }, "丁片黑白版|2024": { tm: 13, y: 2023 }, "戊片|2018": { tm: 14, y: 2018 }, "戊片|2024": { tm: 15, y: 2024 }, "己片|2020": {} });
for (const l of Object.values(by)) for (const x of l) x.rt = 100;
eq("同一部兩筆併起來；片長不合、同名兩部分不開、黑白版都不收", pair(H, by, (t) => t.replace(/\s/g, "")), { 11: [1, "sr"] });
eq("今年、去年一天讀一次，更早的一週一次", [friSlices(2027)[0], friSlices(2027).find((x) => x[0] === "2025"), new Set(friSlices(2027).map((x) => x[0] + x[1])).size === friSlices(2027).length], [["2027", "korea", 1], ["2025", "korea", 7], true]);
// ── App：本土平台 ──
const js = buildSync({ stdin: { contents: 'export { streamsLocal } from "./core";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, write: false, format: "esm", platform: "neutral", logLevel: "error", define: { APP_VERSION: '"t"', IS_WEB: "false", RETIRED: "false" } }).outputFiles[0].text;
const { streamsLocal } = await import("data:text/javascript;base64," + Buffer.from(js).toString("base64"));
eq("App：兩家都有的排進同一份、連到那部片", streamsLocal({ updated: 1, hami: { 11: [1, "sr"] }, fri: { 11: [7, "b"], 12: [8, ""] } }, 11).map((x) => [x.name, x.how, x.url]), [["Hami Video", ["sub", "rent"], "https://hamivideo.hinet.net/product/1.do?cs=2"], ["friDay 影音", ["buy"], "https://video.friday.tw/movie/detail/7"]]);
eq("沒有的就沒有", streamsLocal({ updated: 1, hami: {}, fri: { 12: [8, ""] } }, 12), []);
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
