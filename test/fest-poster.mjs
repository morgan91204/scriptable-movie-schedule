// 影展片的 TMDB 海報定期重查：補記編號、換圖、查不到、快滿 6 個月、每一年的檔都換到。不上網。執行：node test/fest-poster.mjs
import { festFresh, findId, swapPosters, TMDB_IMG } from "../tools/fest-poster.mjs";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const D = 864e5, B = 20780, one = (id, poster_path, imgs = []) => ({ [`/movie/${id}?`]: { id, poster_path }, [`/movie/${id}/images`]: { posters: imgs.map((f) => ({ file_path: f })) } });
const net = (o, log = []) => async (p) => { log.push(p); const k = Object.keys(o).find((x) => p.startsWith(x)); return k ? o[k] : null; };
const S = (...r) => ({ "/search/": { results: r } }), go = (m, st, g, day, more) => festFresh(m, st, g, { now: day * D, gap: 0, ...more });

eq("補編號：搜尋結果就是那一張", await findId(net(S({ id: 1, poster_path: "/x.jpg" }, { id: 2, poster_path: "/a.jpg" })), "甲", "/a.jpg"), 2);
eq("主海報換過了：看那一部底下有沒有那一張；同名的別部片不算", await findId(net({ ...S({ id: 1, poster_path: "/x.jpg" }, { id: 2, poster_path: "/y.jpg" }), ...one(2, "/y.jpg", ["/a.jpg"]) }), "甲", "/a.jpg"), 2);
eq("都沒有那一張：不認", await findId(net(S({ id: 1, poster_path: "/x.jpg" })), "甲", "/a.jpg"), 0);
{
  const m = { 甲: { p: "/a.jpg", at: B * D }, 無: { p: "", at: B * D } }, st = {}, log = [];
  const r = await go(m, st, net({ ...S({ id: 2, poster_path: "/a.jpg" }), ...one(2, "/a.jpg") }, log), B + 35, { titleOf: () => "甲 原名" });
  eq("沒記編號的補上、查詢日換成今天、本來就沒有海報的不查", [m.甲, r.ok, m.無.at, st.swap, log.some((p) => p.includes(encodeURIComponent("甲 原名")))], [{ p: "/a.jpg", at: (B + 35) * D, id: 2 }, 1, B * D, {}, true]);
  log.length = 0; await go(m, st, net({}, log), B + 36); eq("同一週不再查", log, []);
}
{
  const m = { 甲: { p: "/a.jpg", at: B * D, id: 2 } }, st = {}, log = [];
  await go(m, st, net(one(2, "/b.jpg", ["/a.jpg"]), log), B + 35); eq("主海報換了、原本那張還在：不換", [m.甲.p, st.swap], ["/a.jpg", {}]);
  eq("有編號的不用片名搜尋", log.some((p) => p.includes("search")), false);
  await go(m, st, net(one(2, "/b.jpg")), B + 60); eq("原本那張不在了：換成現在的，記下要換", [m.甲.p, st.swap], ["/b.jpg", { "/a.jpg": "/b.jpg" }]);
  await go(m, st, net(one(2, "/c.jpg")), B + 90); eq("還沒清掉又換一次：兩張舊的都換到最新", st.swap, { "/a.jpg": "/c.jpg", "/b.jpg": "/c.jpg" });
}
{
  const m = { 甲: { p: "/a.jpg", at: B * D, id: 2 } }, st = {};
  let r = await go(m, st, net({}), B + 155); eq("查不到：留舊的，滿 150 天列出來", [m.甲.p, m.甲.at / D, r.gone, st.late], ["/a.jpg", B, 1, ["甲"]]);
  r = await go(m, st, async () => { throw new Error("斷線"); }, B + 175); eq("滿 175 天：拿掉", [m.甲.p, r.dropped, st.swap, st.late], ["", ["甲"], { "/a.jpg": "" }, []]);
  await go(m, st, net(one(2, "/a.jpg")), B + 206); eq("之後照編號再試，回來了就放回去、不再拿掉", [m.甲.p, st.swap, st.x], ["/a.jpg", {}, {}]);
}
{
  const m = { 甲: { p: "/a.jpg", at: B * D } }, st = {};
  await go(m, st, net(S()), B + 35); eq("認不出編號：留舊的、照樣會到期", [m.甲, st.t], [{ p: "/a.jpg", at: B * D, q: B + 35 }, { 甲: B + 35 }]);
}
{
  const f = [{ films: [{ poster: TMDB_IMG + "/a.jpg" }, { poster: TMDB_IMG + "/b.jpg" }, { poster: "https://x.tw/a.jpg" }, { poster: TMDB_IMG + "/z.jpg" }, {}] }];
  eq("影展檔：換掉、拿掉，官網的和沒變的不動", [swapPosters(f, { "/a.jpg": "/n.jpg", "/b.jpg": "" }), f[0].films.map((x) => x.poster || "")], [2, [TMDB_IMG + "/n.jpg", "", "https://x.tw/a.jpg", TMDB_IMG + "/z.jpg", ""]]);
}
{ // 49 筆、一週一批：滿 150 天前都輪到
  const m = {}, o = {}; for (let i = 1; i <= 49; i++) { m["f" + i] = { p: `/${i}.jpg`, at: B * D, id: i }; Object.assign(o, one(i, `/${i}.jpg`)); }
  const st = {}, g = net(o); let worst = 0; for (let d = B + 36; d < B + 400; d++) { await go(m, st, g, d); worst = Math.max(worst, d - Math.min(...Object.values(m).map((x) => x.at / D))); }
  eq("模擬一年：最舊的不超過 150 天", worst <= 150, true);
}
console.log(bad ? `\n${bad} 個沒過` : "\n全部通過"); process.exit(bad ? 1 : 0);
