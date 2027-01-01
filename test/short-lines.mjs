// 現正上映每部片的小字、電影頁評分格和面板的字、影展「全部」那一列（使用者定的，2027-01-01）。node test/short-lines.mjs
import { buildSync } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const out = path.join(os.tmpdir(), `short-lines-${process.pid}.mjs`);
buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: out, logLevel: "error", define: { APP_VERSION: '"t"' } });
const c = await import(out); fs.unlinkSync(out);
let bad = 0;
const eq = (n, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want), ok = g === w; if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}：${g}${ok ? "" : `（應該是 ${w}）`}`); };

// 上映日：過去的只寫日期，還沒到的要留「上映」
eq("已經上映的只寫日期", c.dayShort("2020-07-28"), "2020/7/28");
eq("還沒上映的留「上映」", c.dayShort("2999-01-08"), "2999/1/8 上映");
eq("沒有日期", c.dayShort(""), "");

// 清單：照影城數不寫票房和英文片名；票房排序右邊寫過的不再寫
const x = { name: "甲片", release: "2020-12-04", country: "台灣", issue: "某公司", theaters: 88, week: 6760000, total: 59930000, tickets: 200000, rank: 1 };
const box = { start: "2020-12-21", end: "2020-12-27", mode: "week", list: [x], year: [], years: { 2020: [x] }, weeks: [], source: "測試" };
const mv = (o) => ({ slug: o.title, title: o.title, en: "ENGLISH NAME", release: "2020-12-04", runtime: 124, rating: "限", cinemaCount: 81, ...o });
const near = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10); // 一個月前上映的新片（太舊的日期本來就不寫，見 oldFilm）
const movies = [mv({ title: "甲片" }), mv({ title: "丙片", release: near }), mv({ title: "乙片", release: "2999-01-08", pre: true, cinemaCount: 2 })];
const lines = (o, name = "甲片") => { const b = c.movieBoard(box, movies, o), e = [...b.entries, ...b.rest].find((y) => y.name === name); return e && e.lines.filter(Boolean).join("｜"); };
eq("照影城數", lines({ sort: "cinemas" }, "丙片"), `${c.dayShort(near)}｜124 分鐘｜限`);
eq("照影城數：舊片不寫以前的上映日", lines({ sort: "cinemas" }), "124 分鐘｜限");
eq("照影城數：搶先場", lines({ sort: "cinemas" }, "乙片"), "2999/1/8 上映｜搶先場｜124 分鐘｜限");
eq("照評分多寫影城數", lines({ sort: "rating" }, "丙片"), `${c.dayShort(near)}｜124 分鐘｜限｜81 間影城`);
eq("照上映日不重複日期", lines({ sort: "date" }, "丙片"), "124 分鐘｜限｜81 間影城");
eq("週次票房", lines({ sort: "week" }), "台灣｜2020/12/4｜累計 5,993 萬");
eq("累計票房", lines({ sort: "total" }), "台灣｜2020/12/4");
eq("累計票數", lines({ sort: "tickets" }), "台灣｜2020/12/4｜累計 5,993 萬");
eq("沒有票房的那一段", lines({ sort: "week" }, "乙片"), "2999/1/8 上映｜搶先場｜124 分鐘｜限｜2 間影城");
eq("歷年電影照舊", lines({ scope: "year", sort: "total", years: ["2020"] }), "台灣｜2020/12/04 上映｜88 間戲院");

// 評分格的人數、面板的說明
eq("人數", [143618, 1119, 1234567, 10000].map(c.votesShort), ["14.4 萬", "1,119", "123.5 萬", "1 萬"]);
eq("爆米花人數", ["5,000+ Verified Ratings", "250,000+ Verified Ratings", "Fewer than 50 Ratings", ""].map(c.popcornShort), ["5,000+", "25 萬+", "不到 50", ""]);
const r = { imdb: { score: 6.1, votes: 12, url: "u" }, tmdb: { score: 7.4, votes: 1119, url: "u" }, tomato: { score: 77, certified: true, url: "u", avg: 7.1, count: 372 }, popcorn: { score: 87, url: "u" } };
eq("IMDb 人數少", c.rateNotes(r, "imdb"), ["12 人評・評分人數少"]);
eq("TMDB", c.rateNotes(r, "tmdb"), ["1,119 人評"]);
eq("番茄", c.rateNotes(r, "tomato"), ["77% 的影評給好評・認證新鮮", "影評平均 7.1／10・372 則"]);
eq("番茄沒有平均", c.rateNotes({ tomato: { score: 60, certified: false, url: "u", count: 9 } }, "tomato"), ["60% 的影評給好評", "9 則影評"]);
eq("爆米花沒有人數、平均", c.rateNotes(r, "popcorn"), ["87% 的觀眾喜歡"]);
eq("沒有評分", c.rateNotes({}, "tomato"), []);

// 影展「全部」
const s = (film, date, time, room = "") => ({ film, date, time, venue: "光點華山", room });
const f = { id: "t", name: "測試影展", start: "2020-11-06", end: "2020-11-12", site: "", source: "", films: ["a", "b", "c"].map((id) => ({ id, title: id, mins: 110, rating: "普遍級", url: "" })), sessions: [s("b", "2020-11-07", "10:00"), s("a", "2020-11-08", "09:00"), s("c", "2020-11-06", "21:00"), s("c", "2020-11-06", "13:00"), s("b", "2020-11-06", "20:00")] };
const all = c.festivalDay(f, "");
eq("照第一場的時間排、一部一列", all.map((y) => y.film.id), ["c", "b", "a"]);
eq("同一天兩場", c.festivalAllLine(all[0].film, all[0].sessions), "110 分鐘｜普｜11/6 共 2 場");
eq("好幾天", c.festivalAllLine(all[1].film, all[1].sessions), "110 分鐘｜普｜共 2 場｜11/6、11/7");
eq("一場", c.festivalAllLine(all[2].film, all[2].sessions), "110 分鐘｜普｜11/8 光點華山");
eq("某一天照舊", c.festivalDay(f, "2020-11-06").map((y) => [y.film.id, y.sessions.length]), [["c", 2], ["b", 1]]);
if (bad) { console.error(`${bad} 項不對`); process.exit(1); }
