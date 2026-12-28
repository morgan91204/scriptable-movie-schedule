// 即將上映的第二個來源（TMDB 登記的台灣院線上映日）：哪些片列、跟開眼不重複、日期的順序、沿用和拿掉。不上網。node test/upcoming-more.mjs
import { buildSync } from "esbuild";
import { twDay, twTitle, skipWhy, moreKeep, applyTw, findMore } from "../tools/upcoming-more.mjs";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應為 ${JSON.stringify(want)}`)); };
const built = buildSync({ stdin: { contents: 'export * from "./core";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"test"' } });
const core = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
const today = "2026-12-28";
const rd = (...rows) => rows.map(([c, d, type = 3]) => ({ iso_3166_1: c, release_dates: [{ release_date: d + "T00:00:00.000Z", type, note: "" }] }));

// ── 台灣院線日 ──
eq("取還沒到的台灣院線日裡最早的", twDay([...rd(["US", "2027-01-01"]), { iso_3166_1: "TW", release_dates: [{ release_date: "2027-04-09T00:00:00.000Z", type: 3 }, { release_date: "2027-04-02T00:00:00.000Z", type: 3 }] }], today), "2027-04-02");
eq("以前那一次的上映日、影展放映、今天的都不算", [twDay(rd(["TW", "2017-03-24"]), today), twDay(rd(["TW", "2027-03-01", 1]), today), twDay(rd(["TW", today]), today), twDay(rd(["US", "2027-02-05"]), today)], ["", "", "", ""]);

// ── 台灣片名 ──
const film = (o) => ({ id: 1, original_language: "en", original_title: "X", production_countries: [], translations: { translations: [] }, ...o });
const tr = (c, title) => ({ translations: [{ iso_639_1: "zh", iso_3166_1: c, data: { title } }] });
eq("TMDB 填了 zh-TW 片名", twTitle(film({ translations: tr("TW", "夜鶯") })), "夜鶯");
eq("原文是中文、出品國有台灣", twTitle(film({ original_language: "zh", original_title: "南榕", production_countries: [{ iso_3166_1: "TW" }] })), "南榕");
eq("港片名、中國片名不收", [twTitle(film({ translations: tr("HK", "港譯名") })), twTitle(film({ original_language: "cn", original_title: "九龍城寨", production_countries: [{ iso_3166_1: "HK" }] })), twTitle(film({ original_language: "zh", original_title: "流浪地球", production_countries: [{ iso_3166_1: "CN" }] }))], ["", "", ""]);
eq("簡體字的片名不收；兩邊都有的字（台、后、里）不算簡體", [twTitle(film({ translations: tr("TW", "长安三万里") })), twTitle(film({ translations: tr("TW", "台北後台") }))], ["", "台北後台"]);
eq("還沒有中文片名（只有英文）不收", twTitle(film({ translations: tr("TW", "The Closing Shift") })), "");
eq("不列的原因", [skipWhy({ id: 9 }, "南榕", core, [9]), skipWhy({ id: 1, adult: true }, "x片", core), skipWhy({ id: 1 }, "", core), skipWhy({ id: 1 }, "某團 LIVE VIEWING", core), skipWhy({ id: 1 }, "《甲》《乙》連映", core), skipWhy({ id: 1 }, "哥吉拉 黑白版", core), skipWhy({ id: 1 }, "五月天 5525 大電影：飛向未來", core)], ["排除名單", "成人片", "沒有台灣片名", "轉播", "連映", "黑白版", ""]);

// ── 跟開眼、有場次的片不重複 ──
const films = [
  { title: "南島好聲音", release: "2027-01-15", url: "https://www.atmovies.com.tw/movie/ften29120447/" },
  { title: "東京教父", release: "2027-02-01", url: "https://www.atmovies.com.tw/movie/fxjp00000001/", tm: 500 },
  { title: "MGA MAGICAL 10 YEARS ON SCREEN", release: "2027-01-09", url: "https://www.atmovies.com.tw/movie/fxjp00000002/" },
  { title: "復出之王", release: "2027-02-05", ar: "2027-03-19", url: "https://www.atmovies.com.tw/movie/fcen36593129/", tm: 600 },
];
const tmdb = { fxjp00000001: { tt: "tt7777777", tm: 500 } };
const movies = { "年輕歲月": { im: { id: "tt34895535" } }, "我們的救贖": {} };
const m = (title, release, tm, tt) => ({ title, release, tm, ...(tt ? { tt } : {}) });
const kept = moreKeep([
  m("南榕", "2027-04-02", 1), m("好聲音在南島", "2027-01-15", 2, "tt29120447"), m("東京教父 4K", "2027-02-01", 500), m("別的片", "2027-03-01", 3, "tt7777777"), m("東京教父", "2027-06-01", 4),
  m("MGA MAGICAL 10 YEARS ANNIVERSARY LIVE", "2027-01-12", 5), m("MGA MAGICAL 之後的片", "2027-05-01", 6), m("改了片名", "2027-01-01", 7, "tt34895535"), m("我們的救贖", "2027-01-08", 8), m("昨天上映", today, 9),
  m("南榕", "2027-04-02", 10), m("復出之王子", "2027-03-20", 11), m("電影版聲之形", "2027-01-15", 12), m("沒編號", "2027-01-01", 0),
], films, tmdb, movies, today, core);
eq("留下來的（照上映日排）", kept.keep.map((x) => x.title), ["電影版聲之形", "MGA MAGICAL 之後的片", "南榕"].sort((a, b) => kept.keep.find((x) => x.title === a).release.localeCompare(kept.keep.find((x) => x.title === b).release)));
eq("拿掉的原因", Object.fromEntries(kept.drop), { "好聲音在南島": "開眼已列（IMDb 編號相同）", "東京教父 4K": "開眼已列（TMDB 編號相同）", "別的片": "開眼已列（IMDb 編號相同）", "東京教父": "開眼已列（片名相同）", "MGA MAGICAL 10 YEARS ANNIVERSARY LIVE": "開眼已列（同一週、片名開頭相同）", "改了片名": "已經有場次", "我們的救贖": "已經有場次", "昨天上映": "已經過了上映日", "南榕": "重複", "復出之王子": "開眼已列（同一週、片名開頭相同）" });
eq("「電影版」這種開頭不算片名開頭相同", moreKeep([m("電影版聲之形", "2027-01-15", 12)], [{ title: "電影版 名偵探", release: "2027-01-15", url: "" }], {}, {}, today, core).keep.length, 1);

// ── 上映日：TMDB → 開眼 ──
const at = () => [{ title: "甲", release: "2027-01-22", approx: true, tm: 1, url: "u/fxen00000011/" }, { title: "乙", release: "2027-03-19", approx: false, tm: 2, url: "u/fxen00000012/" }, { title: "丙", release: "2027-05-01", approx: false, tm: 3, url: "u/fxen00000013/" }, { title: "丁", release: "2027-02-01", approx: false, tm: 4, url: "https://www.atmovies.com.tw/movie/fxen00000014/" }];
const a1 = at();
const diff = applyTw(a1, { 1: "2027-01-15", 2: "2027-03-19", 4: "2027-01-20" }, { fxen00000014: { title: "丁", release: "2027-02-01" } }, today);
eq("TMDB 有就用 TMDB 的，開眼原本的記在 ar；只知道哪一週的變成確切日期", a1.map((f) => [f.title, f.release, !!f.approx, f.ar || "", f.aa || 0]), [["甲", "2027-01-15", false, "2027-01-22", 1], ["乙", "2027-03-19", false, "", 0], ["丙", "2027-05-01", false, "", 0], ["丁", "2027-02-01", false, "", 0]]);
eq("日期不同的列出來（有特別場的片照場次那邊的日期，不動）", diff, [["甲", "2027-01-22", "2027-01-15"]]);
const again = JSON.stringify(a1); applyTw(a1, { 1: "2027-01-15", 2: "2027-03-19" }, {}, today);
eq("再跑一次結果一樣", JSON.stringify(a1), again);
applyTw(a1, {}, {}, today);
eq("TMDB 的日期沒了：用回開眼的（連「只知道哪一週」一起還原）", a1.map((f) => [f.release, !!f.approx, f.ar || ""]).slice(0, 2), [["2027-01-22", true, ""], ["2027-03-19", false, ""]]);
const a2 = at(); applyTw(a2, { 1: "2026-12-20" }, {}, today);
eq("TMDB 的日期已經過了（那天沒有場次）：照開眼的", a2[0].release, "2027-01-22");

// ── 上網查的那一段（假的 TMDB） ──
const db = {
  1: { id: 1, original_language: "zh", original_title: "南榕", production_countries: [{ iso_3166_1: "TW" }], release_date: "2027-04-02", runtime: 0, genres: [{ id: 18 }], imdb_id: "tt54156512", poster_path: "/a.jpg", overview: "這是一段夠長的中文簡介，講一個人為了言論自由付出一切的故事。", release_dates: { results: rd(["TW", "2027-04-02"]) }, credits: { cast: [], crew: [] } },
  2: { id: 2, original_language: "ja", original_title: "The Closing Shift", production_countries: [], release_date: "2027-04-01", release_dates: { results: rd(["TW", "2027-04-01"]) }, credits: {} },
  3: { id: 3, original_language: "zh", original_title: "改期的片", production_countries: [{ iso_3166_1: "TW" }], release_date: "2027-05-01", release_dates: { results: rd(["TW", "2027-06-01"]) }, credits: {} },
  4: { id: 4, original_language: "zh", original_title: "日期被刪的片", production_countries: [{ iso_3166_1: "TW" }], release_dates: { results: [] }, credits: {} },
  6: { id: 6, original_language: "zh", original_title: "更正過的片", production_countries: [{ iso_3166_1: "TW" }], release_dates: { results: rd(["TW", "2027-07-01"]) }, credits: {} },
};
let asked = [];
const fake = (found, down = []) => async (p) => {
  asked.push(p);
  if (p.startsWith("/discover/")) { if (down.includes("discover")) throw new Error("TMDB 500"); return { total_pages: 1, results: found.map((id) => ({ id })) }; }
  if (p.startsWith("/search/")) return { results: [{ id: 99, title: "南榕", release_date: "1990-01-01" }] };
  const id = Number((p.match(/^\/movie\/(\d+)/) || [])[1]);
  if (down.includes(id)) throw new Error("TMDB 500");
  if (/\/release_dates$/.test(p)) return { results: id === 50 ? rd(["TW", "2027-01-15"]) : [] };
  if (/\/translations$/.test(p)) return { translations: [] };
  if (!db[id]) throw new Error("TMDB 404");
  return db[id];
};
const prev = { more: [m("改期的片", "2027-05-01", 3), m("日期被刪的片", "2027-03-01", 4), m("讀不到的片", "2027-03-05", 5)], tw: { 3: "2027-05-01", 4: "2027-03-01", 5: "2027-03-05", 7: "2026-12-25", 8: "2026-12-01" } };
const known = { releaseFix: (t, d) => (t === "更正過的片" && d === "2027-07-01" ? "2027-07-08" : "") };
const r = await findMore({ get: fake([1, 2, 6], [5, 7, 8]), prev, films: [{ title: "開眼的片", tm: 50 }, { title: "開眼沒日期", tm: 51 }], today, core, known, wait: 0 });
eq("補進來的：新片、改期的照新日期、管理員更正的照更正、讀不到的沿用上一份", r.more.map((x) => [x.title, x.release]), [["南榕", "2027-04-02"], ["更正過的片", "2027-07-08"], ["改期的片", "2027-06-01"], ["讀不到的片", "2027-03-05"]]);
eq("more 的欄位", (({ title, release, tm, tt, y, gi, src, poster, url, runtime, approx }) => ({ title, release, tm, tt, y, gi, src, poster, url, runtime, approx }))(r.more[0]), { title: "南榕", release: "2027-04-02", tm: 1, tt: "tt54156512", y: 2027, gi: [18], src: "tmdb", poster: "https://image.tmdb.org/t/p/w342/a.jpg", url: "https://www.themoviedb.org/movie/1?language=zh-TW", runtime: 0, approx: false });
eq("台灣上映日：沒有台灣片名的也有；開眼那一份的也記；日期被刪的拿掉；剛過的多留 7 天、更早的不留", r.tw, { 1: "2027-04-02", 2: "2027-04-01", 3: "2027-06-01", 5: "2027-03-05", 6: "2027-07-08", 7: "2026-12-25", 50: "2027-01-15" });
eq("紀錄寫了新補、同名舊片、改期、拿掉", [/新補：南榕/, /有同名舊片：南榕.*1990/, /改期：改期的片 2027-05-01 → 2027-06-01/, /拿掉：日期被刪的片/].map((re) => r.log.some((l) => re.test(l))), [true, true, true, true]);
eq("TMDB 的片單讀不到：整份沿用上一份", !!(await findMore({ get: fake([], ["discover"]), prev, films: [], today, core, wait: 0 })).fail, true);
const big = { more: Array.from({ length: 10 }, (_, i) => m("片" + i, "2027-03-01", 100 + i)), tw: {} };
eq("找到的突然少一半以上：整份沿用上一份", !!(await findMore({ get: fake([1]), prev: big, films: [], today, core, wait: 0 })).fail, true);

// ── App：併進清單、本週新片、同名舊片 ──
const up = core.upcomingJoin([{ title: "東京教父", release: "2027-02-01", tm: 500, tt: "tt7777777", rating: "", runtime: 0, en: "", poster: "", url: "" }], [m("南榕", "2027-04-02", 1, "tt54156512"), m("東京教父", "2027-06-01", 4), m("別名", "2027-03-01", 500), m("又一個別名", "2027-03-02", 6, "tt7777777"), { title: "壞的" }, m("年輕歲月", "2027-01-05", 7)]);
eq("併進清單：跟開眼那一份同片名、同編號的不併，照上映日排，標上 src", up.map((u) => [u.title, u.src || ""]), [["年輕歲月", "tmdb"], ["東京教父", ""], ["南榕", "tmdb"]]);
eq("舊格式（沒有 more）照舊", core.upcomingJoin([{ title: "甲", release: "2027-02-01" }], undefined).length, 1);
const wk = core.weekFilms([], [{ title: "開眼的", release: "2026-12-31", rating: "", runtime: 0, en: "", poster: "", url: "" }, { title: "TMDB 補的", release: "2026-12-31", rating: "", runtime: 0, en: "", poster: "", url: "", src: "tmdb", tm: 9 }], today);
eq("本週新片不收 TMDB 補的", wk.map((w) => w.title), ["開眼的"]);
const board = core.soonBoard([{ title: "年輕歲月", slug: "a", comingSoon: false }], up, "");
eq("即將上映清單：有場次的片不重複列；說明寫兩個來源、用「影城」", [board.groups.flatMap((g) => g.items.map((i) => i.title)), /影城還沒排場次/.test(board.footer) && /開眼電影網和 TMDB/.test(board.footer)], [["東京教父", "南榕"], true]);

console.log(bad ? `\n${bad} 項不對` : "\n全部通過");
process.exit(bad ? 1 : 0);
