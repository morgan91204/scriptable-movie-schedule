// 片名看起來不一樣、其實是同一部的片：比對 TMDB 的別名（tools/find-film.mjs）、人工查證的名單（tools/film-hint.json）。node test/find-film.mjs
import { buildSync } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { aliasFind, hintOf, pickAlias, runtimeOk } from "../tools/find-film.mjs";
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
eq("人工名單每一筆都有編號、年份和怎麼查證的，短片名有片長或上映年", list.filter((h) => !h.t || !(h.tm || h.tv) || !h.y || !h.why || (h.id && !/^tt\d{7,9}$/.test(h.id)) || (c.normTitle(h.t).length <= 2 && !h.rt && !h.ry) || (h.ry && h.y > h.ry + 1)).map((h) => h.t), []);

const u = ucc([{ html: "<p>現正熱映 5秒生成完美犯罪 How to Generate a Perfect Crime 12/25 ~ 12/31 1時58分 10：30 12：40 國寶 Kokuho 12/25 ~ 12/31 2時54分 13：00</p>" }], "2026-12-31");
eq("全球影城：數字開頭的片名不會少一個字", (u["2026-12-31"] || []).map((m) => m.title), ["5秒生成完美犯罪", "國寶"]);
// 海報流程只從 core 載入幾個函式：共用的程式（認片、別名比對）用到的都要在裡面，少一個整步會出錯、海報不更新
const src = (f) => fs.readFileSync(new URL(`../tools/${f}.mjs`, import.meta.url), "utf8");
const has = new Set(src("posters").match(/export \{ ([^}]+) \} from "\.\/core"/)[1].split(/,\s*/));
eq("海報流程載入的函式夠用", [...new Set(["film-id", "find-film", "posters"].flatMap((f) => [...src(f).matchAll(/\bcore\.([A-Za-z]\w*)\(/g)].map((m) => m[1])))].filter((x) => !has.has(x)), []);
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
