// TMDB 資料的定期重查（條款：不可以存超過 6 個月）：順序、每天的量、查不到留舊的、快滿 6 個月、管理員認定、海報、片庫。不上網。執行：node test/tmdb-fresh.mjs
import { DatabaseSync } from "node:sqlite";
import { quotaOf, pickFresh, freshRun, freshRating, stripRating, checkPoster, posterFilm, askFilm, overdue, tidy, LATE, DROP, WEEK } from "../tools/tmdb-fresh.mjs";
import { socialInit, filmFresh, filmLate, tmdbSweep } from "../web/social.js";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const zh = (s) => s.repeat(6) + "這是一段夠長的中文簡介內容。", P = (o) => ({ genres: [{ id: 18 }], release_date: "2018-01-01", vote_average: 7.04, vote_count: 9, overview: zh("新的故事"), title: "甲", original_title: "A", poster_path: "/new.jpg", imdb_id: "tt1000001", credits: { crew: [{ id: 1, name: "導演乙", job: "Director" }], cast: [{ id: 2, name: "演員丙", order: 0 }] }, translations: { translations: [] }, ...o });

// 順序、每天的量
const st = { at: { 舊乙: 100, 舊甲: 100, 中: 120, 新: 199 }, t: {}, x: {} }, at = (k) => st.at[k];
eq("舊的先、同一天照鍵排、兩週內查過的不查、一天只挑那天的量", [pickFresh(st, Object.keys(st.at), at, 249, 1), st.run.q, pickFresh({ ...st, run: { d: 200, q: 9, n: 0 } }, Object.keys(st.at), at, 200, 1)], [["舊乙", "舊甲"], 2, ["舊乙", "舊甲", "中"]]);
eq("平常＝全部除以 140 天", quotaOf(Array.from({ length: 1400 }, (_, i) => 1000 + (i % 140)), 1140 - 1), 10);
const real = [...Array(5139).fill(20780), ...Array(524).fill(20781), ...Array(718).fill(20800)];
eq("11/23 那一批：每天 50 部上下", [quotaOf(real, 20816) >= 45, quotaOf(real, 20816) <= 50], [true, true]);
{ // 模擬一整年：沒有一筆存超過 150 天，每天的量不超過算出來的
  const s = { at: {} }; real.forEach((a, i) => { s.at["f" + i] = a; });
  const keys = Object.keys(s.at), of = (k) => s.at[k]; let worst = 0, most = 0, least = 1e9;
  for (let d = 20816; d < 20816 + 365; d += 1) {
    for (let h = 0; h < 3; h++) for (const k of pickFresh(s, keys, of, d)) { s.at[k] = d; s.run.n++; }
    most = Math.max(most, s.run.n); least = Math.min(least, s.run.n);
    if (d % 5 === 0) worst = Math.max(worst, d - Math.min(...Object.values(s.at)));
  }
  eq("模擬一年：最舊的不超過 150 天、每天 45～50 部", [worst <= LATE, least >= 45 && most <= 50], [true, true]);
}
{ // 一週一批：平常只有一天會換檔案；中間 TMDB 斷三天也趕得上
  const s = { at: {} }; real.forEach((a, i) => { s.at["f" + i] = a; });
  const keys = Object.keys(s.at), of = (k) => s.at[k], days = new Set(); let worst = 0, most = 0;
  for (let d = 20816; d < 20816 + 365; d++) {
    if (d >= 20830 && d < 20833) { pickFresh(s, keys, of, d, 1, WEEK); continue; }
    for (let h = 0; h < 2; h++) for (const k of pickFresh(s, keys, of, d, 1, WEEK)) { s.at[k] = d; s.run.n++; days.add(d); }
    most = Math.max(most, s.run.n); if (d % 5 === 0) worst = Math.max(worst, d - Math.min(...Object.values(s.at)));
  }
  eq("一週一批、模擬一年（第三週斷線三天）：最舊的不超過 150 天、只有 53 天會換檔案、一批不超過 400 部", [worst <= LATE, days.size, most <= 400], [true, 53, true]);
  const w = { at: { a: 1, b: 2, c: 3 }, run: { d: 100, q: 2, n: 2 } }, f = (k) => w.at[k];
  eq("這一批查完了：滿 7 天才有下一批；沒查完的隔天接著查", [pickFresh(w, ["a", "b", "c"], f, 106, 1, WEEK), pickFresh({ ...w, run: { d: 100, q: 2, n: 1 } }, ["a", "b", "c"], f, 101, 1, WEEK), pickFresh(w, ["a", "b", "c"], f, 107, 1, WEEK)], [[], ["a"], ["a"]]);
}
// 失敗的隔 3 天、連不上不記、一天的量
{
  const s = { at: { a: 1, b: 1, c: 1 }, run: { d: 100, q: 2, n: 0 } }, keys = ["a", "b", "c"], asked = [];
  const go = (one, day = 100) => freshRun(s, keys, (k) => s.at[k] ?? 90, day, { gap: 0, parts: 1, drop() {}, one: async (k) => { asked.push(k); return one(k); } });
  s.at = { a: 60, b: 61, c: 62 };
  await go((k) => (k === "a" ? "gone" : "ok"));
  eq("一天只查那天的量", asked, ["a", "b"]);
  eq("成功的記今天、查不到的留原本日期", [s.at.a, s.at.b, s.t], [60, 100, { a: 100 }]);
  asked.length = 0; await go(() => "ok"); eq("今天的量用完就不查", asked, []);
  s.run = null; await go(() => "ok", 101); eq("沒成功的 3 天內不試", asked.includes("a"), false);
  asked.length = 0; s.run = null; await go(() => { throw new Error("斷線"); }, 103); eq("連不上：不記成查不到、日期不動", [asked[0], s.at.a, s.t.a], ["a", 60, 100]);
}
// 查不到、空白：留舊的
const rec = { id: "tt1000001", a: 20780, i: 7.1, v: 99, t: 90, tm: 5, m: 6, mn: 3, g: [27], y: 2017, o: 3 }, old = { t: zh("舊的故事"), d: "導演甲", c: "演員甲", w: "編劇甲", i: [[9], [8], [], [7]], o: "Old" };
const get = (o) => async (p) => (p.startsWith("/movie/5?") ? (o ? { id: 5, ...P(o) } : null) : p.startsWith("/find/") ? { movie_results: [] } : null);
let r = await freshRating(get({}), { k: "甲|2018", rec, intro: old, origOf: (o) => o });
eq("查到了：TMDB 的換新，IMDb、爛番茄的分數和更新日不動", [r.rec.m, r.rec.mn, r.rec.g, r.rec.y, r.rec.i, r.rec.t, r.rec.a], [7, 9, [18], 2018, 7.1, 90, 20780]);
eq("少了編劇：其他換新的、編劇留舊的，不算成功", [r.how, r.blank, r.intro.d, r.intro.w, r.intro.i], ["blank", ["編劇"], "導演乙", "編劇甲", [[1], [2], [], [7]]]);
r = await freshRating(get({ overview: "", credits: {}, genres: [] }), { k: "甲|2018", rec, intro: old, origOf: (o) => o });
eq("簡介、演職員、類別都空白：全部留舊的", [r.how, r.intro.t, r.intro.d, r.intro.c, r.rec.g], ["blank", old.t, old.d, old.c, [27]]);
const en = { translations: { translations: [{ iso_639_1: "en", iso_3166_1: "US", data: { overview: "An English overview long enough to be accepted here." } }] } };
r = await freshRating(get({ overview: "", ...en }), { k: "甲|2018", rec, intro: { t: old.t }, origOf: (o) => o });
eq("原本有中文、現在只剩英文：留中文的", [r.how, r.intro.t, r.intro.l], ["blank", old.t, undefined]);
r = await freshRating(get({ overview: "", credits: {}, genres: [] }), { k: "甲|2018", rec, intro: old, origOf: (o) => o, force: true });
eq("滿 175 天還是空白：不再留舊的", [r.how, r.intro.t, r.intro.d, r.rec.g], ["ok", undefined, undefined, undefined]);
eq("編號查不到", (await freshRating(get(null), { k: "甲|2018", rec, intro: old, origOf: (o) => o })).how, "gone");
eq("原本的 TMDB 編號不在了：照 IMDb 編號找回來", (await askFilm(async (p) => (p.startsWith("/find/tt1000001") ? { movie_results: [{ id: 6 }] } : p.startsWith("/movie/6?") ? { id: 6 } : null), 5, "tt1000001")).moved, 6);
{ const paths = []; await askFilm(async (p) => { paths.push(p); return null; }, 5, "tt1000001"); eq("不用片名搜尋", paths.some((p) => p.includes("search")), false); }
{
  const pr = (l) => ({ credits: { crew: l.map((id) => ({ id, name: "監製" + id, job: "Producer" })), cast: [] } }), o3 = { pr: "監製3、監製1、監製2", i: [[], [], [3, 1, 2], []] }, go = async (l) => (await freshRating(get(pr(l)), { k: "甲|2018", rec, intro: o3, origOf: (o) => o })).intro.pr;
  eq("TMDB 只是換了工作人員的順序：照原本列的；有人不在了才補別人", [await go([5, 4, 2, 1, 3]), await go([5, 4, 2, 3])], ["監製3、監製1、監製2", "監製3、監製2、監製5"]);
}
// 管理員
r = await freshRating(get({ release_date: "2020-01-01" }), { k: "甲|2020", rec: { ...rec, y: 2017 }, intro: old, admin: true, origOf: (o) => o });
eq("管理員認定的年份、編號不被改掉", [r.rec.y, r.rec.id], [2017, "tt1000001"]);
r = await freshRating(get({ release_date: "2025-01-01" }), { k: "甲|2018", rec, intro: old, origOf: (o) => o });
eq("比台灣上映年晚一年以上的年份不收（不然會被當成配錯重猜）", r.rec.y, 2017);
{ const x = { ...rec }; stripRating(x, true); eq("拿掉 TMDB 內容：分數、編號留著，管理員的年份也留著", [x.m, x.g, x.y, x.i, x.t, x.id, x.tm], [undefined, undefined, 2017, 7.1, 90, "tt1000001", 5]); }
// 快滿 6 個月
{
  const s = { at: { a: 0, b: 30, c: 100 } }, dropped = [], f = (k) => s.at[k];
  const o = await freshRun(s, ["a", "b", "c"], f, 180, { gap: 0, one: async () => "gone", drop: (k) => dropped.push(k) });
  eq("滿 175 天拿掉、滿 150 天列出來", [dropped, o.late, DROP < 181], [["a"], ["b"], true]);
  eq("拿掉的不再算過期、之後照編號再試", [overdue(s, ["a", "b", "c"], f, 181).late, pickFresh(s, ["a"], f, 185), pickFresh(s, ["a"], f, 211)], [["b"], [], ["a"]]);
  eq("一直連不上：到期照樣拿掉", (await freshRun({ at: { z: 0 } }, ["z"], () => 0, 176, { gap: 0, one: async () => { throw new Error("x"); }, drop() {} })).dropped, ["z"]);
  eq("不在的鍵清掉", Object.keys(tidy({ at: { a: 1, b: 2 } }, ["b"]).at), ["b"]);
}
// 海報
const pg = (list) => async () => ({ posters: list.map((x) => ({ file_path: x })) });
eq("原本那張還在：不換", await checkPoster(pg(["/new.jpg", "/old.jpg"]), { id: 5, poster_path: "/new.jpg" }, "/old.jpg"), "/old.jpg");
{ // 台灣版優先：只在「原本的不是台灣版、現在的主海報是台灣版」時換
  const P2 = { "/tw.jpg": ["zh", "TW"], "/tw2.jpg": ["zh", "TW"], "/cn.jpg": ["zh", "CN"], "/hk.jpg": ["zh", "HK"], "/ja.jpg": ["ja", "JP"], "/no.jpg": [null, null] };
  const all = async () => ({ posters: Object.entries(P2).map(([p, [l, r]]) => ({ file_path: p, iso_639_1: l, iso_3166_1: r })) }), t = (old, now) => checkPoster(all, { id: 5, poster_path: now }, old);
  eq("簡體、香港、日文、沒有字的 → 台灣版：換", await Promise.all(["/cn.jpg", "/hk.jpg", "/ja.jpg", "/no.jpg"].map((o) => t(o, "/tw.jpg"))), ["/tw.jpg", "/tw.jpg", "/tw.jpg", "/tw.jpg"]);
  eq("原本就是台灣版、或主海報不是台灣版：不換", await Promise.all([t("/tw.jpg", "/tw2.jpg"), t("/tw.jpg", "/cn.jpg"), t("/ja.jpg", "/cn.jpg")]), ["/tw.jpg", "/tw.jpg", "/ja.jpg"]);
}
eq("不在了：換成現在的；都沒有：空的（呼叫的地方留舊的）", [await checkPoster(pg(["/new.jpg"]), { id: 5, poster_path: "/new.jpg" }, "/old.jpg"), await checkPoster(pg([]), { id: 5 }, "/old.jpg")], ["/new.jpg", ""]);
const PO = { "海上花|2026": "/s.jpg", "海上花|2022": "/s.jpg", "別片|2026": "/z.jpg", "別片|2010": "/y.jpg" }, RA = { "海上花|2022": { tm: 45935, id: "tt0156587" }, "別片|2010": { tm: 1, id: "tt1" } };
eq("海上花|2026：同片名、同一張海報的那一筆", posterFilm("海上花|2026", PO, RA, () => null).tm, 45935);
eq("同名不同海報的不可以借；沒有認定就查不到", posterFilm("別片|2026", PO, RA, () => null), null);
eq("海報已經拿掉的不可以靠「都沒有海報」配到別部", posterFilm("別片|2026", {}, RA, () => null), null);
// 片庫
{
  const db = new DatabaseSync(":memory:"), sql = { exec(q, ...a) { const s = db.prepare(q); const rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows }; } };
  socialInit(sql);
  const now = 21000 * 864e5, add = (id, title, days, more = {}) => sql.exec("INSERT INTO films (tmdb, title, imdb, y, p, g, intro, dir, cast, rt, at) VALUES (?, ?, 'tt1', 2000, '/old.jpg', '[1]', ?, '導演甲', '演員甲', 100, ?)", id, title, old.t, now - days * 864e5);
  add(1, "甲", 100); add(2, "乙", 160); add(3, "丙", 176);
  const ask = async (p) => (p.startsWith("/movie/1?") ? { ...P({ runtime: 90 }), id: 1 } : p.startsWith("/movie/1/images") ? { posters: [{ file_path: "/old.jpg" }] } : null);
  eq("片庫：滿 150 天的列出來", filmLate(sql, now), ["丙", "乙"]);
  for (const d of [0, 1]) for (let i = 0; i < 6; i++) await filmFresh({}, sql, now + d * 864e5, ask, 0);
  const f = (id) => sql.exec("SELECT title, imdb, p, intro, dir, rt, qa FROM films WHERE tmdb = ?", id).toArray()[0];
  eq("片庫：查到的換新，片名、編號不動，海報還在就不換", [f(1).title, f(1).imdb, f(1).p, f(1).dir, f(1).rt, f(1).qa], ["甲", "tt1", "/old.jpg", "導演乙", 90, 21001]);
  eq("片庫：查不到的留舊的", [f(2).intro === old.t, f(2).qa], [true, 0]);
  eq("片庫：滿 175 天只留片名和編號", [f(3).title, f(3).imdb, f(3).p, f(3).intro, f(3).rt], ["丙", "tt1", "", "", 0]);
  sql.exec("INSERT INTO genre_find VALUES ('id:9', '{}', ?), ('id:8', '{}', ?)", now - 151 * 864e5, now - 10 * 864e5); tmdbSweep(sql, now);
  eq("暫存的對照：滿 150 天清掉", sql.exec("SELECT k FROM genre_find WHERE k LIKE 'id:%'").toArray().map((x) => x.k), ["id:8"]);
}
console.log(bad ? `\n${bad} 個沒過` : "\n全部通過"); process.exit(bad ? 1 : 0);
