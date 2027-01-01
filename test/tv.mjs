// 影集的地基（規則在 docs/rules/tv.md）：鍵、片名、海報、預告怎麼挑；伺服器的影集資料用到才查；影集不算進看過、徽章、年度前十、特典；
// 舊版 App 看不到影集、同步不洗掉影集收藏；爛番茄的配對。兩個伺服器都是真的程式，資料庫在記憶體裡，不上網。執行：node test/tv.mjs
import { DatabaseSync } from "node:sqlite";
import { register } from "node:module";
import crypto from "node:crypto";
const stub = "data:text/javascript," + encodeURIComponent("export class DurableObject { constructor(c, e) { this.ctx = c; this.env = e; } } export class WorkerEntrypoint { constructor(c, e) { this.ctx = c; this.env = e; } }");
register("data:text/javascript," + encodeURIComponent(`export const resolve = (s, c, n) => s === "cloudflare:workers" ? { url: ${JSON.stringify(stub)}, shortCircuit: true } : n(s, c);`));
const { Movie, Index, AccountRpc } = await import("../worker/index.js");
const { PushHub } = await import("../web/push.js");
const { social } = await import("../web/social.js");
const T = await import("../web/tv.js");
const C = await import("../tools/tv-core.mjs");
const L = await import("../tools/tv.mjs");
const R = await import("../tools/tv-ratings.mjs");
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };

// ── 鍵、片名、海報、預告 ──
eq("影集的鍵只有一種寫法", ["tv:95717", "tv:0", "tv:01", "TV:5", "tv:5 ", "tv95717", "tv:1234567890", "tt1234567"].map(C.isTv), [true, false, false, false, false, false, false, false]);
eq("鍵和編號互換", [C.tvKey(5), C.tvId("tv:5"), C.tvId("甲")], ["tv:5", 5, 0]);
eq("中文片名：簡體、日文、韓文、英文不算", ["想見你", "《絕命毒師》", "这个杀手不太冷", "ブラッククローバー", "오징어 게임", "The Pitt"].map(C.zhName), ["想見你", "絕命毒師", "", "", "", ""]);
eq("常用字以外的字當作簡體", [L.trad("雲初令"), L.trad("这个杀手"), L.trad("ABC 想見你")], [true, false, true]);
const P = (file_path, iso_639_1, iso_3166_1) => ({ file_path, iso_639_1, iso_3166_1 });
const posters = [P("/en.jpg", "en", "US"), P("/cn.jpg", "zh", "CN"), P("/no.jpg", null, null), P("/ko.jpg", "ko", "KR"), P("/tw.jpg", "zh", "TW")];
eq("海報：台灣版 → 原文版 → 沒有字的 → 英文版", [C.pickPoster(posters, "ko"), C.pickPoster(posters.slice(0, 4), "ko"), C.pickPoster(posters.slice(0, 3), "ko"), C.pickPoster(posters.slice(0, 2), "ko")], ["/tw.jpg", "/ko.jpg", "/no.jpg", "/en.jpg"]);
eq("標成中國的不用；人工排除的那一張不用；怪路徑不收", [C.pickPoster([P("/cn.jpg", "zh", "CN")], "zh"), C.pickPoster(posters, "ko", ["/tw.jpg"]), C.pickPoster([P("javascript:x", null)], "en")], ["", "/ko.jpg", ""]);
const V = (key, iso_639_1, iso_3166_1, type, name = "", site = "YouTube") => ({ key: key.padEnd(11, "x"), iso_639_1, iso_3166_1, type, name, site });
const k = (v) => v && v.k.replace(/x+$/, "");
eq("預告：台灣版優先，正式預告先於前導，花絮不收", k(C.pickTrailer([V("en", "en", "US", "Trailer"), V("f", "zh", "TW", "Featurette"), V("ts", "zh", "TW", "Teaser"), V("tw", "zh", "TW", "Trailer")], "ko")), "tw");
eq("同樣是台灣版：片名沒寫季數的優先", k(C.pickTrailer([V("s2", "zh", "TW", "Trailer", "第二季 正式預告"), V("all", "zh", "TW", "Trailer", "正式預告")], "zh")), "all");
eq("沒有台灣版：英文 → 原文；只收 YouTube", [k(C.pickTrailer([V("ko", "ko", "KR", "Trailer"), V("en", "en", "US", "Teaser")], "ko")), k(C.pickTrailer([V("ko", "ko", "KR", "Trailer")], "ko")), C.pickTrailer([V("v", "en", "US", "Trailer", "", "Vimeo")], "en")], ["en", "ko", null]);
eq("不收新聞、兒童、肥皂劇、成人", [[10763], [10762], [10766], [18]].map((genre_ids) => C.notOurs({ genre_ids })).concat(C.notOurs({ adult: true, genre_ids: [18] })), [true, true, true, false, true]);
eq("舊版 App 的回應拿掉影集", C.noTv({ list: [{ k: "甲" }, { k: "tv:5" }, { m: "tv:6", t: 1 }], one: { k: "tv:5" }, ks: ["tv:7", "乙"], n: 3 }), { list: [{ k: "甲" }], one: { k: "tv:5" }, ks: ["乙"], n: 3 });

// ── 清單：哪些不列 ──
const D = (o) => ({ id: 1, name: "片名", original_language: "en", origin_country: ["US"], images: { posters: [P("/en.jpg", "en", "US")] }, translations: { translations: [] }, ...o });
const skip = { hide: [9], poster: ["/bad.jpg"] }, tr = (tw, cn) => ({ translations: [{ iso_639_1: "zh", iso_3166_1: "TW", data: { name: tw } }, { iso_639_1: "zh", iso_3166_1: "CN", data: { name: cn } }] });
eq("一般的外語影集可以列", L.why(D({}), skip), "");
eq("片名跟中國譯名一樣、又沒有台灣版海報：不列", L.why(D({ name: "絕命毒師", translations: tr("絕命毒師", "绝命毒师") }), skip) !== "", true);
eq("片名跟中國譯名不一樣：列", L.why(D({ name: "絕命毒師", translations: tr("絕命毒師", "风骚律师") }), skip), "");
eq("一樣但有台灣版海報：列", L.why(D({ name: "絕命毒師", translations: tr("絕命毒師", "绝命毒师"), images: { posters: [P("/tw.jpg", "zh", "TW")] } }), skip), "");
eq("中國出品：要有台灣版海報或台灣的平台", [L.why(D({ origin_country: ["CN"], original_language: "zh" }), skip) !== "", L.why(D({ origin_country: ["CN"], original_language: "zh", "watch/providers": { results: { TW: { flatrate: [{ provider_name: "Netflix" }] } } } }), skip)], [true, ""]);
eq("台劇不用過這一關；人工排除的不列；只剩被排除的海報不列", [L.why(D({ original_language: "zh", origin_country: ["TW"], name: "想見你", translations: tr("想見你", "想见你") }), skip), L.why(D({ id: 9 }), skip), L.why(D({ images: { posters: [P("/bad.jpg", null)] } }), skip)], ["", "人工排除", "沒有能用的海報"]);

// ── 兩個伺服器 ──
const sqlOf = () => { const db = new DatabaseSync(":memory:"); return { exec(q, ...a) { const s = db.prepare(q); const rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows, one: () => rows[0], [Symbol.iterator]: () => rows[Symbol.iterator]() }; } }; };
const memKv = () => { const m = new Map(); return { get: async (k) => m.get(k), put: async (k, v) => void m.set(k, v), delete: async (k) => void m.delete(k), getAlarm: async () => null, setAlarm: async () => {} }; };
const renv = {}, space = (Cls) => { const live = {}; return { live, idFromName: (n) => n, get: (n) => (live[n] ||= new Cls({ storage: { ...memKv(), sql: sqlOf(), transactionSync: (f) => f() }, blockConcurrencyWhile: (f) => f() }, renv)) }; };
renv.MOVIE = space(Movie); renv.INDEX = space(Index);
const RATE = new AccountRpc({}, renv);
const sql = sqlOf(), kv = new Map();
const storage = {
  sql, get: async (k) => structuredClone(kv.get(k)), put: async (k, v) => void kv.set(k, structuredClone(v)), delete: async (k) => (Array.isArray(k) ? k : [k]).forEach((x) => kv.delete(x)),
  getAlarm: async () => null, setAlarm: async () => {}, deleteAlarm: async () => {}, list: async ({ prefix = "" }) => new Map([...kv].filter(([k]) => k.startsWith(prefix))),
};
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex"), tok = (n) => sha("t" + n);
const hub = new PushHub({ storage, waitUntil() {}, blockConcurrencyWhile: (f) => f() }, { RATE, TMDB_TOKEN: "x" });
const call = async (w, op, b = {}) => { const r = await social(hub, "/social/" + op, { ...(w ? { token: tok(w) } : {}), ...b }); return { st: r.status, ...(await r.json()) }; };
const web = async (w, path, b = {}) => { const r = await hub.fetch(new Request("https://x" + path, { method: "POST", body: JSON.stringify({ token: tok(w), ...b }) })); return { st: r.status, ...(await r.json()) }; };
for (const n of ["小美", "阿哲"]) kv.set("t:" + sha(tok(n)), { uid: sha(n), at: 1 });
await call("小美", "profile-set", { name: "小美", pub: true }); await call("阿哲", "profile-set", { name: "阿哲", pub: true });

// TMDB 的替身
const asked = []; let down = false;
const show = (id, o = {}) => ({ id, name: "想見你", original_name: "想見你", original_language: "zh", origin_country: ["TW"], first_air_date: "2019-11-17", status: "Ended", genres: [{ id: 18 }, { id: 9648 }], overview: "黃雨萱始終無法忘記過世的男友王詮勝，直到她收到一台隨身聽，醒來發現自己回到了一九九八年。", vote_average: 8.44, vote_count: 210,
  seasons: [{ season_number: 0, episode_count: 2, air_date: "2020-01-01" }, { season_number: 1, episode_count: 13, air_date: "2019-11-17", name: "第 1 季" }], created_by: [{ id: 7, name: "簡奇峯" }], credits: { cast: [{ id: 1, name: "柯佳嬿", order: 0 }, { id: 2, name: "許光漢", order: 1 }], crew: [{ id: 3, name: "黃天仁", job: "Director" }] },
  external_ids: { imdb_id: "tt11262762" }, videos: { results: [V("tw", "zh", "TW", "Trailer", "正式預告")] }, images: { posters: [P("/tw.jpg", "zh", "TW")] }, translations: { translations: [{ iso_639_1: "en", iso_3166_1: "US", data: { name: "Someday or One Day" } }] }, "watch/providers": { results: { TW: { flatrate: [{ provider_name: "Netflix", display_priority: 0, logo_path: "/n.png" }] } } }, ...o });
globalThis.fetch = async (u) => {
  const url = new URL(u), p = url.pathname.replace("/3", ""); asked.push(p);
  if (down) return new Response("x", { status: 500 });
  if (p === "/tv/95717") return Response.json(show(95717));
  if (p === "/tv/95717/watch/providers") return Response.json({ results: { TW: { flatrate: [{ provider_name: "LINE TV", display_priority: 1, logo_path: "/l.png" }] } } });
  if (p === "/tv/8") return Response.json(show(8, { genres: [{ id: 10763 }] }));
  if (p === "/search/tv") return Response.json({ results: [{ id: 95717, name: "想見你", original_name: "想見你", first_air_date: "2019-11-17", origin_country: ["TW"], poster_path: "/tw.jpg", genre_ids: [18] }, { id: 8, name: "新聞", genre_ids: [10763] }, { id: 9, name: "这个", original_name: "这个", genre_ids: [18] }, { id: 10, name: "大人", adult: true, genre_ids: [18] }] });
  return new Response("{}", { status: 404 });
};
const s1 = (await call("", "tv-show", { id: 95717 })).show;
eq("影集頁的資料", [s1.t, s1.d, s1.st, s1.g, s1.c, s1.s, s1.im, s1.e, s1.p, k(s1.tr), s1.pv, s1.ca, s1.cb, s1.v], ["想見你", "2019-11-17", 2, [18, 9648], "台灣", [[1, 13, 2019]], "tt11262762", "Someday or One Day", "/tw.jpg", "tw", [["Netflix", "/n.png", "sub"]], [[1, "柯佳嬿"], [2, "許光漢"]], [[7, "簡奇峯"]], 8.4]);
let n = asked.length; await call("", "tv-show", { id: 95717 });
eq("查過的不重查", asked.length, n);
sql.exec("UPDATE tv_cache SET at = at - 2 * 86400000 WHERE k = 'p:95717'");
eq("平台一天後重查，其他的不重查", [(await call("", "tv-show", { id: 95717 })).show.pv, asked.slice(n)], [[["LINE TV", "/l.png", "sub"]], ["/tv/95717/watch/providers"]]);
sql.exec("UPDATE tv_cache SET at = at - 40 * 86400000 WHERE k = 's:95717'"); down = true;
eq("過期了但 TMDB 連不上：用舊的", (await call("", "tv-show", { id: 95717 })).show.t, "想見你");
eq("連不上又沒有舊的：回錯誤", (await call("", "tv-show", { id: 77 })).st, 502); down = false;
eq("不收的類別、沒有這一部：空的", [(await call("", "tv-show", { id: 8 })).show, (await call("", "tv-show", { id: 12345 })).show], [null, null]);
eq("編號不對不查", [(await call("", "tv-show", { id: "95717" })).st, (await call("", "tv-show", { id: 0 })).st, (await call("", "tv-find", { q: " " })).st, (await call("", "tv-find", { q: "字".repeat(61) })).st], [400, 400, 400, 400]);
eq("搜尋：不收的類別、成人、簡體片名不列", (await call("", "tv-find", { q: "想見你" })).list, [{ id: 95717, t: "想見你", y: 2019, c: "台灣", p: "/tw.jpg", a: 0 }]);
n = asked.length;
eq("同名影集：片名完全相同才算（全形、空白、標點不算），搜尋過的不重問", [(await call("", "tv-twin", { t: "想見你" })).show.id, (await call("", "tv-twin", { t: "想見 你！" })).show.id, asked.length - n], [95717, 95717, 0]);
eq("同名影集：只是片名裡有那幾個字的不算；查過的不重問", [(await call("", "tv-twin", { t: "想見" })).show, (await call("", "tv-twin", { t: "想見" })).show, asked.length - n], [null, null, 1]);
eq("同名影集：用自己的額度，不佔搜尋的", sql.exec("SELECT k, v FROM tv_cache WHERE k LIKE '#%' ORDER BY k").toArray().map((r) => [r.k.slice(0, 2), Number(r.v) > 0]), [["#2", true], ["#w", true]]);
sql.exec("UPDATE tv_cache SET v = '2000' WHERE k LIKE '#w%'"); n = asked.length;
eq("同名影集：額度用完就當沒有，不報錯、不問、不存", [await call("", "tv-twin", { t: "別的片" }).then((r) => [r.st, r.show]), asked.length - n, sql.exec("SELECT COUNT(*) AS c FROM tv_cache WHERE k = 'w:別的片'").toArray()[0].c, (await call("", "tv-find", { q: "搜尋照常" })).st], [[200, null], 0, 0, 200]);
eq("同名影集：片名不對不查", [(await call("", "tv-twin", { t: " " })).st, (await call("", "tv-twin", { t: "字".repeat(61) })).st], [400, 400]);
eq("清單要的片名海報：存過的直接給", (await call("", "tv-brief", { ids: [95717, 8, "x"] })).shows, { 95717: { id: 95717, t: "想見你", y: 2019, c: "台灣", p: "/tw.jpg", a: 0 } });
eq("評分流程拿得到的只有編號、英文片名、首播日", T.tvDue(sql), [{ id: 95717, im: "tt11262762", e: "Someday or One Day", d: "2019-11-17", st: 2 }]);
sql.exec("UPDATE tv_cache SET at = at - 151 * 86400000 WHERE k = 's:95717'"); T.tvSweep(sql);
eq("150 天沒更新的刪掉（TMDB 的資料不留超過半年）", sql.exec("SELECT COUNT(*) AS c FROM tv_cache WHERE k = 's:95717'").toArray()[0].c, 0);
sql.exec("UPDATE tv_cache SET v = '3000' WHERE k LIKE '#%'");
eq("超過每天的上限：不再問（不佔電影的額度）", [(await call("", "tv-show", { id: 95717 })).st, sql.exec("SELECT COUNT(*) AS c FROM genre_find WHERE k LIKE '#%'").toArray()[0].c], [429, 0]);

// ── 紀錄：影集不算進電影的數字 ──
const TV = "tv:95717", long = "這部真的很好看，看完之後想了很久很久";
eq("鍵寫法不對的不收", [(await call("小美", "vote", { m: "tv:abc", title: "x", s: 8 })).st, (await call("小美", "vote", { m: "TV:5", title: "x", s: 8 })).st], [400, 400]);
await call("小美", "vote", { m: "甲片", title: "甲片", s: 7 }); await call("小美", "note-add", { m: "甲片", title: "甲片", x: long + "一" });
await call("小美", "vote", { m: TV, title: "想見你", s: 9, tv: 1 }); await call("小美", "note-add", { m: TV, title: "想見你", x: long + "二", tv: 1 });
const e1 = await call("小美", "entry", { m: TV, title: "想見你", seen: "2026-12-20", loc: "s|Netflix", sn: 1, vi: 0, tv: 1 });
eq("看完哪一季記得起來", [e1.entry.sn, e1.entry.vs[0].sn, e1.entry.fid], [1, 1, undefined]);
eq("再記一次：各記各的季", (await call("小美", "entry", { m: TV, title: "想見你", seen: "2026-12-25", sn: 2, vi: "new", tv: 1 })).entry.vs.map((v) => [v.seen, v.sn]), [["2026-12-25", 2], ["2026-12-20", 1]]);
eq("電影不能記季；季數不對不收", [(await call("小美", "entry", { m: "甲片", title: "甲片", sn: 1 })).st, (await call("小美", "entry", { m: TV, title: "想見你", sn: -1, tv: 1 })).st], [400, 400]);
const me = await call("小美", "me");
eq("看過、今年只算電影；貼文連影集一起算", [me.counts.films, me.counts.notes], [1, 2]);
eq("別人看個人頁：看過只列電影", await call("阿哲", "profile", { name: "小美", tv: 1 }).then((r) => [r.list.map((x) => x.k), r.counts.films]), [["甲片"], 1]);
eq("影集的紀錄另外一份", [(await call("阿哲", "list", { name: "小美", kind: "tv", tv: 1 })).entries.map((x) => x.k), (await call("阿哲", "list", { name: "小美", kind: "films", tv: 1 })).entries.map((x) => x.k)], [[TV], ["甲片"]]);
eq("自己的紀錄（split）：電影、影集都在，新的在前", (await call("小美", "mine", { tv: 1, split: 1 })).list.map((x) => x.k).sort(), ["tv:95717", "甲片"]);
eq("自己的全部紀錄：新版有影集，舊版沒有", [(await call("小美", "mine", { tv: 1 })).list.map((x) => x.k).sort(), (await call("小美", "mine")).list.map((x) => x.k), (await call("小美", "mine")).total], [["tv:95717", "甲片"], ["甲片"], 1]);
await call("阿哲", "follow", { name: "小美", on: true });
eq("動態：新版有影集，舊版沒有", [(await call("阿哲", "feed", { tv: 1 })).list.map((x) => x.k).sort(), (await call("阿哲", "feed")).list.map((x) => x.k)], [["tv:95717", "甲片"], ["甲片"]]);
eq("今年看過只列電影", (await call("小美", "year-list", { year: 2026, tv: 1 })).list.map((x) => x.k), []);
await call("小美", "entry", { m: "甲片", title: "甲片", seen: "2026-12-01" });
eq("今年看過：有日期的電影", (await call("小美", "year-list", { year: 2026, tv: 1 })).list.map((x) => x.k), ["甲片"]);
eq("年度前十、16 格不收影集", [(await call("小美", "year-top", { year: 2026, list: [TV, "甲片"], tv: 1 })).list, (await call("小美", "year-top", { year: 2026, list: [TV], tv: 1 })).st], [["甲片"], 400]);
eq("影集不能記特典", (await call("小美", "gift-add", { m: TV, title: "想見你", kind: "poster", size: "a3", hall: "", d: "", tv: 1 })).st, 400);
const ls = await call("小美", "list-save", { t: "又哭又笑", films: [{ k: "甲片", t: "甲片" }, { k: TV, t: "想見你" }, { k: TV, t: "想見你" }], tv: 1 });
eq("片單可以收影集，同一部只留一筆", ls.list.films, [{ k: "甲片", t: "甲片" }, { k: TV, t: "想見你" }]);
eq("舊版 App 打開那份片單：看不到影集", (await web("阿哲", "/social/list-get", { code: ls.list.code })).list.films.map((f) => f.k), ["甲片"]);
eq("新版看得到", (await web("阿哲", "/social/list-get", { code: ls.list.code, tv: 1 })).list.films.map((f) => f.k), ["甲片", TV]);
const dev = "u_" + sha("小美").slice(0, 40), bf = await renv.INDEX.get("all").badgeFilms(dev, [], 1);
eq("徽章、每月主題只算電影的貼文", [bf.films.map((f) => f.k), bf.posts.map((f) => f.k)], [["甲片"], ["甲片"]]);
eq("貼文清單：新版有影集，舊版沒有", [(await renv.INDEX.get("all").postsBy(dev, {})).rows.map((r) => r.k).sort(), (await renv.INDEX.get("all").postsBy(dev, { film: 1 })).rows.map((r) => r.k)], [["tv:95717", "甲片"], ["甲片"]]);

// ── 同步：舊版 App 不會送影集的收藏，不可以洗掉 ──
const p1 = await web("小美", "/sync/put", { data: { ads: 1, favShows: [{ id: 95717, t: "想見你", at: 5 }], watchShows: [{ id: 1, t: "甲", at: 6 }] }, at: 0 });
const p2 = await web("小美", "/sync/put", { data: { ads: 2 }, at: p1.at });
eq("舊版送來的沒有影集那兩項：沿用原有的", [p2.ok, kv.get("u:" + sha("小美")).data.ads, kv.get("u:" + sha("小美")).data.favShows.length, kv.get("u:" + sha("小美")).data.watchShows.length], [true, 2, 1, 1]);
const p3 = await web("小美", "/sync/put", { data: { ads: 4, favShows: [{ id: 2, t: "乙", p: "https://x/a.jpg", at: 1, junk: "x".repeat(50) }, { id: 2, t: "乙" }, { id: "x", t: "丙" }, { id: 3 }, { id: 4, t: "tv:4" }, ...Array.from({ length: 300 }, (_, i) => ({ id: 100 + i, t: "片" + i, p: "/a.jpg", y: 2020, a: 1, at: 2 }))], watchShows: "x" }, at: p2.at });
eq("同步上來的影集收藏：只留格式對的、不重複、最多 200 部", (({ favShows: f, watchShows: w }) => [f.length, f[0], f[1], w])(kv.get("u:" + sha("小美")).data), [200, { id: 2, t: "乙", at: 1 }, { id: 100, t: "片0", p: "/a.jpg", y: 2020, a: 1, at: 2 }, []]);
await web("小美", "/sync/put", { data: { ads: 3, favShows: [], watchShows: [{ id: 1, t: "甲", at: 6 }] }, at: p3.at });
eq("新版清空收藏：照新的", kv.get("u:" + sha("小美")).data.favShows, []);

// ── 刪除帳號 ──
for (let i = 0; i < 5 && (await call("小美", "wipe")).left; i++);
eq("刪除帳號：影集的紀錄、分數、貼文一起清掉", [sql.exec("SELECT COUNT(*) AS c FROM entries WHERE uid = ?", sha("小美")).toArray()[0].c, (await RATE.stats(TV, dev)).n, (await renv.INDEX.get("all").postsBy(dev, {})).rows.length], [0, 0, 0]);

// ── 爛番茄 ──
const page = (name, start, c, a, type = "TVSeries") => `<script type="application/ld+json">${JSON.stringify({ "@type": type, name, partOfSeries: { startDate: start } })}</script><script id="media-scorecard-json" type="application/json">${JSON.stringify({ criticsScore: c, audienceScore: a })}</script>`;
eq("讀影集頁", R.rtParse(page("The Pitt", "2025-01-09", { scorePercent: "96%", averageRating: "8.60", reviewCount: 152 }, { scorePercent: "87%", bandedRatingCount: "2,500+ Ratings" })), { name: "The Pitt", d: "2025-01-09", s: { t: 96, ta: 8.6, tn: 152, p: 87, pn: "2,500+" } });
eq("不是整部影集的頁不收", [R.rtParse(page("X", "2025-01-09", {}, {}, "Movie")), R.rtParse("<html>檢查中</html>")], [null, null]);
eq("網址的猜法", [R.slugOf("Can This Love Be Translated?"), R.slugOf("Grey's Anatomy"), R.slugOf("Law & Order")], ["can_this_love_be_translated", "greys_anatomy", "law_and_order"]);
const pages = { the_pitt: page("The Pitt", "2025-01-09", { scorePercent: "96%" }, {}), signal: page("Signal", "2016-01-22", { scorePercent: "50%" }, {}), wd_page: page("別的名字", "1999-01-01", {}, { scorePercent: "70%" }) }, read = [];
const io = (over = {}) => ({ gap: 0, wd: async () => ({ tt3: ["wd_page"] }), imdb: async () => ({ status: 200, i: 8.1, v: 99 }), page: async (u) => { read.push(u); return pages[u] ? { status: 200, html: pages[u] } : { status: 404 }; }, ...over });
const shows = [{ id: 1, im: "tt1", e: "The Pitt", d: "2025-01-10", st: 1 }, { id: 2, im: "", e: "Signal", d: "2026-09-01", st: 0 }, { id: 3, im: "tt3", e: "Whatever", d: "2020-01-01", st: 2 }, { id: 4, im: "", e: "Nothing Here", d: "2026-01-01", st: 0 }];
const r1 = await R.round({}, shows, 20819, 60, io());
eq("片名完全相同、首播日差幾天才收；同名但年份不對的不收；維基數據對到的直接用", r1.out, { 1: { u: "the_pitt", t: 96, a: 20819, i: 8.1, v: 99 }, 2: { a: 20819 }, 3: { u: "wd_page", p: 70, a: 20819, i: 8.1, v: 99 }, 4: { a: 20819 } });
read.length = 0;
const r2 = await R.round(r1.out, shows, 20819 + 8, 60, io());
eq("播出中的 7 天重查、已完結 90 天、找不到 30 天", [r2.due, read], [1, ["the_pitt"]]);
read.length = 0;
const r3 = await R.round({}, shows, 20819, 60, io({ page: async (u) => { read.push(u); return { status: 403 }; } }));
eq("被擋：那一輪就停，不重試、不記成找不到", [r3.log.stop, read.length, r3.out], ["403", 1, {}]);
eq("連線出錯：下一輪再試，不記成找不到", (await R.round({}, shows.slice(0, 1), 20819, 60, io({ page: async () => ({ status: 500 }) }))).out, {});
eq("一輪最多讀幾頁", (await R.round({}, shows, 20819, 1, io())).due, 1);
eq("半年沒人看、也不在頁籤上的拿掉", Object.keys((await R.round({ 99: { a: 20819 - 181 }, 98: { a: 20819 - 100 } }, [], 20819, 60, io())).out), ["98"]);
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
