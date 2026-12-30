// 片名看起來不一樣、其實是同一部的片：比對 TMDB 的別名（tools/find-film.mjs）、人工查證的名單（tools/film-hint.json）。node test/find-film.mjs
import { buildSync } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { aliasFind, clash, findFilm, hintOf, nationsOf, pickAlias, pickSame, runtimeOk } from "../tools/find-film.mjs";
import { ucc } from "../tools/mac-sites.mjs";
const out = path.join(os.tmpdir(), `find-film-${process.pid}.mjs`);
buildSync({ stdin: { contents: 'export * from "./core";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: out, logLevel: "error", define: { APP_VERSION: '"t"' } });
const c = await import(out); fs.unlinkSync(out);
let bad = 0;
const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `：${JSON.stringify(a)}，應該是 ${JSON.stringify(b)}`}`); };

eq("片長：戲院給時段的可以多 15 分", [runtimeOk(127, 134, 15), runtimeOk(127, 134), runtimeOk(127, 120, 15), runtimeOk(0, 134)], [true, false, false, null]);
const cand = (year, regions, rt = null) => ({ year, regions, rt });
const yr = (x) => x && x.year;
eq("年份差一年內：哪一國的別名都算", yr(pickAlias([cand(2024, ["US"])], 2025)), 2024);
eq("兩部都像：挑年份近的；一樣近就放棄", [yr(pickAlias([cand(2024, ["US"]), cand(2025, ["US"])], 2025)), pickAlias([cand(2025, ["US"]), cand(2025, ["HK"])], 2025)], [2025, null]);
eq("年份差很多：只認台灣的別名，而且只有一部", [yr(pickAlias([cand(1997, ["TW"])], 2026)), pickAlias([cand(1997, ["HK"])], 2026), pickAlias([cand(1997, ["TW"]), cand(2001, ["TW"])], 2026)], [1997, null, null]);
eq("還沒推出的片、片長對不上的不收", [pickAlias([cand(2020, ["TW"])], 2016), pickAlias([cand(2016, ["TW"], false)], 2016)], [null, null]);

// 假的 TMDB：編號 → [顯示片名, 日期, 片長, 別名]
const DB = { 1: ["아부의 왕", "2012-06-21", 118, [["TW", "馬屁王"]]], 2: ["永恆族", "2021-11-03", 156, [["TW", "永恆"]]], 3: ["愛‧慕", "2012-09-20", 127, [["TW", "愛‧慕"]]], 4: ["另一部", "2012-01-01", 90, []] };
const row = (id) => ({ id, title: DB[id][0], original_title: DB[id][0], release_date: DB[id][1], poster_path: "/a.jpg" });
const asked = [];
const get = async (p) => { asked.push(p); const m = p.match(/^\/movie\/(\d+)/); if (!m) return { results: [row(3)] }; const d = DB[m[1]]; return { runtime: d[2], alternative_titles: { titles: d[3].map(([iso_3166_1, title]) => ({ iso_3166_1, title })) } }; };
const find = async (t, ids, o) => (await aliasFind(c, get, t, ids.map(row), o) || {}).id;
eq("《馬屁王》：TMDB 只顯示韓文，別名對得上", await find("馬屁王", [4, 1], { year: 2026 }), 1);
eq("泰國片《永恆》不會配到漫威《永恆族》", await find("永恆", [2], { year: 2026 }), undefined);
eq("《愛・慕》：兩個字的片名要片長也對得上", [await find("愛・慕", [3], { runtime: 134, slack: 15 }), await find("愛・慕", [3], { runtime: 90, slack: 15 }), await find("愛・慕", [3], {})], [3, undefined, undefined]);
asked.length = 0;
eq("搜不到時把標點換成空白再搜一次", [await find("愛・慕", [], { runtime: 127 }), decodeURIComponent(asked[0])], [3, "/search/movie?language=zh-TW&query=愛 慕"]);

eq("人工名單：短片名要片長一樣，標點不算", [hintOf(c, "城堡", 130)?.id, hintOf(c, "城堡", 100), hintOf(c, "旅鼠1：阿卡迪亞", 120)?.tv, hintOf(c, "旅鼠", 120)], ["tt0120075", null, 230810, null]);
eq("人工名單：歷年電影要台灣上映年也一樣", [hintOf(c, "師父", 0, 2016)?.tm, hintOf(c, "師父", 109), hintOf(c, "Cats 貓", 0, 2019)?.tm, hintOf(c, "遊戲人生", 0, 2026)], [377823, null, 536869, null]);
const list = JSON.parse(fs.readFileSync(new URL("../tools/film-hint.json", import.meta.url), "utf8"));
const ryOf = (t, y) => { const h = hintOf(c, t, 0, y); return h && (h.no ? "no" : h.id || h.tm); };
eq("查證過的歷年片：要那一年才算，no 的清空", [ryOf("超人再起", 2026), ryOf("超人再起", 2006), ryOf("少女", 2016), ryOf("馴悍記", 2018), ryOf("馴悍記", 2026)], [1654497, null, "tt5323642", "no", null]);
eq("人工名單每一筆都有編號、年份和怎麼查證的（no 的一定有上映年、不帶編號），短片名有片長或上映年", list.filter((h) => !h.t || !h.why || (h.no ? h.no !== 1 || !h.ry || h.id || h.tm || h.tv : !(h.tm || h.tv) || !h.y) || (h.id && !/^tt\d{7,9}$/.test(h.id)) || (c.normTitle(h.t).length <= 2 && !h.rt && !h.ry) || (h.ry && h.y > h.ry + 1)).map((h) => h.t), []);

// 同名的有好幾部：台灣上映日 → 國別 → 片長 → 只有一部是這一年的，都分不出來就留空（使用者定的，2026-12-29）
const film = (n, o = {}) => ({ n, year: 0, date: "", tw: [], nations: [], mins: 100, rt: null, ...o });
const who = (l, o) => (pickSame(l, { year: Number(String(o.release || "").slice(0, 4)), ...o }) || {}).n;
eq("官方國別換成代號：斜線、重複、舊國名、認不得的", [nationsOf("法國/德國"), nationsOf("中華民國##中華民國/新加坡"), nationsOf("西德"), nationsOf("火星"), nationsOf("")], [["FR", "DE"], ["TW", "SG"], ["DE"], [], []]);
eq("台灣上映日接近票房登記日的優先，國別不合也算", who([film("甲", { year: 2014, tw: ["2017-06-02"], nations: ["NO"] }), film("乙", { year: 2017, nations: ["TW"] })], { release: "2017-06-09", nations: ["TW"] }), "甲");
eq("上映日都不接近：看國別（《BIG》台灣片，不是 1988 的 Big）", who([film("舊", { year: 1988, nations: ["US"] }), film("新", { year: 2023, nations: ["TW"] })], { release: "2023-10-27", nations: ["TW"] }), "新");
eq("國別也一樣：只有一部是這一年的", who([film("舊", { year: 1944, nations: ["US"] }), film("新", { year: 2025, nations: ["US"] })], { release: "2025-05-01", nations: ["US"] }), "新");
eq("都分不出來就留空，不挑有名的", [who([film("a", { year: 1960, nations: ["FR"] }), film("b", { year: 1990, nations: ["FR"] })], { release: "2022-01-01", nations: ["FR"] }), who([film("a", { year: 2022 }), film("b", { year: 2022 })], { release: "2022-01-01" })], [undefined, undefined]);
eq("國別全都不合：留空", who([film("a", { year: 2018, nations: ["US"] }), film("b", { year: 2017, nations: ["TR"] })], { release: "2018-01-01", nations: ["JP"] }), undefined);
eq("有正片時不挑短片；登記日兩個月後才公開的不挑", [who([film("短", { year: 2020, mins: 12 }), film("長", { year: 2019 })], { release: "2020-03-01" }), who([film("晚", { year: 2021, date: "2021-02-01" }), film("對", { year: 2020, date: "2019-11-01" })], { release: "2020-10-01" })], ["長", "對"]);
eq("只有一部、但國別看得出是別部", [clash(film("中國片", { nations: ["CN"] }), { nations: ["US"], year: 2017 }), clash(film("Big", { nations: ["US"], year: 1988 }), { nations: ["TW"], year: 2023 }), clash(film("盜夢偵探", { nations: ["JP"], year: 2006 }), { nations: ["GB"], year: 2020 }), clash(film("港片", { nations: ["CN"] }), { nations: ["TW"], year: 2020 }), clash(film("上映日對", { nations: ["US"], tw: ["2023-01-05"] }), { nations: ["TW"], year: 2023, release: "2023-01-06" })], [true, true, false, false, false]);

// findFilm：假的 TMDB。搜尋回傳全部，指定年份時才找得到新的那部
const F = { 11: ["豬", "2017-10-01", "CN", 100], 12: ["豬", "1998-01-01", "KR", 100], 13: ["豬", "2018-02-21", "IR", 107], 21: ["沉默", "2016-05-01", "CN", 100], 31: ["孤單", "2001-01-01", "US", 90] };
const fake = (page) => async (p) => {
  const m = p.match(/^\/movie\/(\d+)\?(.*)/);
  if (m) { const f = F[m[1]]; return { runtime: f[3], origin_country: [f[2]], release_dates: { results: [] }, alternative_titles: { titles: [] } }; }
  const q = decodeURIComponent(p.match(/query=([^&]+)/)[1]), y = (p.match(/&year=(\d+)/) || [])[1];
  return { results: Object.keys(F).filter((id) => F[id][0] === q && (y ? F[id][1].startsWith(y) : page.includes(Number(id)))).map((id) => ({ id: Number(id), title: F[id][0], original_title: F[id][0], release_date: F[id][1], vote_count: 9999 })) };
};
const ff = async (t, page, o) => (await findFilm(c, fake(page), t, o) || {}).id;
eq("第一頁分不出來：指定那一年再找", await ff("豬", [11, 12], { release: "2018-11-09", country: "伊朗" }), 13);
eq("國別看得出是別部片、別處也沒有：留空", await ff("沉默", [21], { release: "2017-02-17", country: "美國" }), undefined);
eq("只有一部、沒有矛盾：照用", await ff("孤單", [31], { release: "2020-01-01", country: "美國" }), 31);
eq("比上映年晚一年以上才推出的不算", await ff("豬", [13], { release: "2015-01-01" }), undefined);

const u = ucc([{ html: "<p>現正熱映 5秒生成完美犯罪 How to Generate a Perfect Crime 12/25 ~ 12/31 1時58分 10：30 12：40 國寶 Kokuho 12/25 ~ 12/31 2時54分 13：00</p>" }], "2026-12-31");
eq("全球影城：數字開頭的片名不會少一個字", (u["2026-12-31"] || []).map((m) => m.title), ["5秒生成完美犯罪", "國寶"]);
// 海報流程只從 core 載入幾個函式：共用的程式（認片、別名比對）用到的都要在裡面，少一個整步會出錯、海報不更新
const src = (f) => fs.readFileSync(new URL(`../tools/${f}.mjs`, import.meta.url), "utf8");
const has = new Set(src("posters").match(/export \{ ([^}]+) \} from "\.\/core"/)[1].split(/,\s*/));
eq("海報流程載入的函式夠用", [...new Set(["film-id", "find-film", "posters"].flatMap((f) => [...src(f).matchAll(/\bcore\.([A-Za-z]\w*)\(/g)].map((m) => m[1])))].filter((x) => !has.has(x)), []);
// 三支流程用同一個挑法：不可以又各自拿搜尋結果來挑
eq("上映中、歷年評分、歷年海報都用 findFilm", ["meta", "ratings-years", "posters"].filter((f) => !/await findFilm\(core/.test(src(f)) || /search\/movie|byVotes/.test(src(f))), []);
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
