// 待看清單「幫我挑一部」：心情規則、片長、認片、場次、伺服器批次查詢。用法：node test/pick.mjs
import { DatabaseSync } from "node:sqlite";
import { buildSync } from "esbuild";
import fs from "node:fs";
import * as S from "../web/social.js";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const realFetch = globalThis.fetch;

// ── App 端 ──
const js = buildSync({ stdin: { contents: 'export * from "./pick"; export { streamsLocal } from "./core";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, write: false, format: "esm", platform: "neutral", logLevel: "error", define: { APP_VERSION: '"t"' } }).outputFiles[0].text;
const P = await import("data:text/javascript;base64," + Buffer.from(js).toString("base64"));
const moods = (g, age) => P.PICK_MOODS.filter((m) => P.moodFits(m.id, g, age)).map((m) => m.id).join();
for (const [n, g, age, want] of [
  ["喜劇", [35], 0, "laugh"], ["劇情喜劇不算大笑、算故事", [35, 18], 0, "story"], ["動作片", [28, 12], 0, "thrill"], ["恐怖驚悚只算被嚇", [27, 53], 15, "scare"], ["恐怖喜劇都不算", [27, 35], 12, ""],
  ["懸疑劇情", [9648, 18], 0, "solve"], ["懸疑動作可以兩種", [9648, 28], 12, "thrill,solve"], ["愛情劇情", [10749, 18], 0, "story,love"], ["犯罪劇情算故事", [80, 18], 15, "story"], ["紀錄片", [99, 18], 0, "doc"],
  ["排除的類別在第 4 個也要看到", [35, 12, 14, 27], 0, ""], ["闔家動畫", [16, 10751, 35], 0, "laugh,anime,family"], ["輔12 不算適合全家", [16, 10751], 12, "anime"], ["分級未知照列", [16, 10751], -1, "anime,family"], ["只標家庭的不算", [10751], 0, ""], ["戰爭家庭不算", [10751, 12, 10752], 0, ""], ["沒有類別", [], 0, ""],
]) eq("心情：" + n, moods(g, age), want);
const film = (o) => ({ row: { fav: { key: o.title } }, title: "片", id: "tt1", cinemas: 0, fest: "", sub: [], free: [], rt: 100, rating: "", age: -1, g: [28], y: 2026, intro: "", soon: false, other: false, ask: "", ...o });
const L = [film({ title: "甲", cinemas: 3, rt: 90 }), film({ title: "乙", sub: ["nf"], rt: 91 }), film({ title: "丙", free: ["pt"], rt: 120, g: [35] }), film({ title: "丁" }), film({ title: "戊", sub: ["nf"], rt: 0 }), film({ title: "己", cinemas: 1, rt: 151, g: [36] }), film({ title: "庚", soon: true }), film({ title: "辛", ask: "fail" }), film({ title: "壬連映", cinemas: 2, rt: 240 }), film({ title: "癸", fest: "金馬" })];
const F = (w) => { const r = P.pickFilter(L, { at: [], max: 0, mood: [], ...w }); return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v.map((x) => x.title).join("")])); };
eq("都不選：看得到的才算；還沒上映、讀不到平台的不算「查不到」", F({}), { hits: "甲乙丙戊己壬連映癸", noTime: "", noMood: "", miss: "丁" });
eq("90 分鐘內含 90、沒有片長的另外算", F({ max: 90 }), { hits: "甲", noTime: "戊", noMood: "", miss: "丁" });
eq("2 小時內含 120", F({ max: 120 }).hits, "甲乙丙癸"); eq("2 小時半內不含 151", F({ max: 150 }).hits, "甲乙丙癸");
eq("選影城：影展今天有放映的也算；不列查不到的", F({ at: ["tw"] }), { hits: "甲己壬連映癸", noTime: "", noMood: "", miss: "" });
eq("選兩個平台是任一個", F({ at: ["nf", "pt"] }).hits, "乙丙戊");
eq("選心情：連映場不列、類別對不上的另外算", F({ mood: ["thrill"] }), { hits: "甲乙戊癸", noTime: "", noMood: "己", miss: "丁" });
eq("放寬：只列放寬後有片的", P.pickRelax(L, { at: ["pt"], max: 90, mood: ["laugh"] }).map((x) => [x.key, x.n]), [["max", 1]]);
eq("條件寫成一行", [P.pickSay({ at: ["nf", "tw"], max: 120, mood: ["laugh"] }), P.pickSay({ at: [], max: 0, mood: [] })], ["影城、Netflix・2 小時內・想大笑", "不限條件"]);
eq("在哪裡看", P.pickWhere(film({ cinemas: 5, sub: ["dp", "nf"], free: ["pt"] })), ["今天 5 間影城有場次", "Netflix、Disney+ 訂閱就能看", "公視+ 免費看"]);
const wf = [film({ id: "tt1", sub: ["nf"] }), film({ id: "tt2", sub: ["dp"], free: ["pt"], cinemas: 3 }), film({ id: "tt3" })];
eq("待看清單的平台篩選：為什麼符合、各平台幾部（影城不算、選了的 0 部也列）", [wf.map((f) => P.streamWhy(f, ["nf", "pt"])), P.streamCount(wf, ["hb"]).map((x) => x.id + x.n)], [["Netflix 訂閱就能看", "公視+ 免費看", ""], ["nf1", "dp1", "hb0", "pt1"]]);
eq("平台讀不到：全部、少數、沒有", [[1, 1], [1, 0], [0, 0]].map((l) => P.streamFail({ films: l.map((x, i) => film({ id: "tt" + i, ask: x ? "fail" : "" })), twFail: false, showsFail: true })).map((x) => [x.all, x.text]), [[true, "資料暫時讀不到，請稍後再試。"], [false, "讀不到 1 部片的平台上架資料，先列讀到的。"], [false, ""]]);
eq("換一部的順序：每一部剛好一次", P.shuffled([1, 2, 3, 4, 5]).sort().join(), "1,2,3,4,5");
eq("本土平台的名稱都對得到代號", P.streamsLocal({ updated: 1, hami: { 1: [1, "s"] }, fri: { 1: [2, "s"] }, litv: { 1: ["V3", "f"] } }, 1).map((x) => (P.PICK_PLACES.find((p) => p[1] === x.name) || [])[0]), ["hm", "fr", "lt"]);
const real = Date.now, at = (t) => { Date.now = () => new Date(t).getTime(); };
at("2026-12-27T20:00:00+08:00");
const ss = [{ film: "a", date: "2026-12-27", time: "19:30" }, { film: "b", date: "2026-12-27", time: "20:30" }, { film: "c", date: "2026-12-28", time: "00:30" }, { film: "d", date: "2026-12-28", time: "10:00" }];
eq("影展：演過的不算、半夜的算今天、明天的不算", ["a", "b", "c", "d"].map((x) => P.festToday(ss, x)), [false, true, true, false]); Date.now = real;
const row = (t, o = {}, target = { kind: "none" }) => ({ fav: { key: t, title: t, at: 1, ...o }, target, line: "" });
const ix = { admin: {}, by: { 甲: [{ src: "上映中", year: 2026, fid: "tt100" }], 乙: [{ src: "歷年", year: 2010, fid: "tt200" }, { src: "歷年", year: 2020, fid: "tt201" }] } };
eq("認片：有記編號用編號、只有片名對得上一部、同名兩部放棄、黑白版連映影展不查", [row("丙", { fid: "tt300" }), row("甲"), row("乙"), row("甲 黑白版", { fid: "tt100" }), row("甲連映場", { fid: "tt100" }), row("甲", {}, { kind: "fest", film: {}, f: {} })].map((r) => P.pickId(r, ix)), ["tt300", "tt100", "", "", "", ""]);

// ── 伺服器：一批問 TMDB ──
const db = new DatabaseSync(":memory:");
const sql = { exec(q, ...a) { const st = db.prepare(q), rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows, [Symbol.iterator]: () => rows[Symbol.iterator]() }; } };
S.socialInit(sql);
let calls = [], down = false;
globalThis.fetch = async (u) => {
  calls.push(String(u)); if (down) return new Response("x", { status: 500 });
  const id = new URL(u).pathname.split("/").pop();
  if (id === "tt404") return new Response("{}", { status: 404 });
  return Response.json({ id: 27205, imdb_id: id === "tt0000002" ? "tt9999999" : id, runtime: 148, release_date: "2010-07-15", genres: [{ id: 28 }, { id: 878 }], overview: "一位小偷專門潛進別人的夢裡偷走秘密，這一次他接到相反的任務：在目標的心裡種下一個想法。", release_dates: { results: [{ iso_3166_1: "US", release_dates: [{ certification: "R" }] }, { iso_3166_1: "TW", release_dates: [{ certification: "" }, { certification: "輔12級" }] }] }, "watch/providers": { results: { US: { flatrate: [{ provider_id: 337 }] }, TW: { flatrate: [{ provider_id: 8, provider_name: "Netflix" }, { provider_id: 1796, provider_name: "Netflix with Ads" }], ads: [{ provider_id: 2800, provider_name: "PTS+" }, { provider_id: 99999, provider_name: "LINE TV" }], rent: [{ provider_id: 350, provider_name: "Apple TV" }] } } } });
};
const env = { TMDB_TOKEN: "x" }, one = await S.filmPicks(env, sql, ["tt1375666"]);
eq("只留台灣、訂閱和免費的；同一家只列一次；租借不算", one, { tt1375666: { tm: 27205, y: 2010, rt: 148, g: [28, 878], c: 12, s: ["nf"], f: ["pt"], o: 1, i: "一位小偷專門潛進別人的夢裡偷走秘密，這一次他接到相反的任務：在目標的心裡種下一個想法。" } });
eq("一部只問一次，片長、分級、平台一起拿", [calls.length, /append_to_response=watch\/providers,release_dates/.test(calls[0])], [1, true]);
await S.filmPicks(env, sql, ["tt1375666"]); eq("3 天內不重查", calls.length, 1);
eq("TMDB 沒有、或回的不是同一個編號：空的", await S.filmPicks(env, sql, ["tt404", "tt0000002"]), { tt404: {}, tt0000002: {} });
db.exec("UPDATE film_pick SET at = at - 4 * 86400000"); down = true;
eq("連不上：用舊的；沒有舊的就不回", Object.keys(await S.filmPicks(env, sql, ["tt1375666", "tt0000009"])), ["tt1375666"]);
down = false; db.exec("INSERT OR REPLACE INTO film_pick VALUES ('#pick" + new Date().toISOString().slice(0, 10) + "', '3000', " + Date.now() + ")"); calls = [];
eq("超過每天的上限：不再問，舊的照用", [Object.keys(await S.filmPicks(env, sql, ["tt1375666", "tt0000009"])), calls.length], [["tt1375666"], 0]);
db.exec("DELETE FROM film_pick"); const hub = { state: { storage: { sql, get: async () => null } }, env };
const res = await S.social(hub, "/social/film-picks", { ids: ["tt1375666", "tt1375666", "../x", 5, "tm27205", ...Array.from({ length: 60 }, (_, i) => "tt" + (5000000 + i))] }), out = await res.json();
eq("一次最多 40 部、重複和怪的不收、不用登入", [res.status, calls.length, Object.keys(out.films).length], [200, 40, 40]);
eq("沒有編號：400", (await S.social(hub, "/social/film-picks", { ids: ["x"] })).status, 400);
const srv = fs.readFileSync(new URL("../web/social.js", import.meta.url), "utf8").match(/const PICK_AT = \{([^}]*)\}/)[1];
eq("伺服器的平台代號 App 都有", [...srv.matchAll(/"(\w+)"/g)].filter((m) => !P.PICK_PLACES.some((p) => p[0] === m[1])).length, 0);
globalThis.fetch = realFetch;
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
