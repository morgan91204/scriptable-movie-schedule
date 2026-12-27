// 清單上同一部片只列一筆：片名只多了放映格式、彩蛋版的算同一部；影城自己分開列的彩蛋版在影城頁照樣分開。node test/same-film.mjs
import { buildSync } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const out = path.join(os.tmpdir(), `same-film-${process.pid}.mjs`);
buildSync({ stdin: { contents: 'export * from "./core";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: out, logLevel: "error", define: { APP_VERSION: '"t"', IS_WEB: "false" } });
const c = await import(out); fs.unlinkSync(out);
let bad = 0;
const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `：${JSON.stringify(a)}，應該是 ${JSON.stringify(b)}`}`); };
const A = "復仇者聯盟:末日崛起";
for (const t of [A, `${A} 彩蛋版`, `${A}(彩蛋版)`, `${A}(INFINITY VISION彩蛋版)`, `${A}(INFINITY VISION 彩蛋版)`, `(INFINITY VISION)${A}`, `(IV)復仇者聯盟：末日崛起(彩蛋版)`, `${A} RealD 3D`, `${A}2D`, `${A}(數位版&3D版)`, `『3D』${A}(彩蛋版)`, `特別場 ${A}`, `${A}(INFINITY VISION)`]) eq(`同一部：${t}`, c.sameMovieKey(t), "復仇者聯盟末日崛起");
eq("別的片名不動", ["彩蛋", "尋找彩蛋", "(真人版)驀然回首", "洛基IV", "3D食人魚", "REAL"].map(c.stripFormatWords), ["彩蛋", "尋找彩蛋", "(真人版)驀然回首", "洛基IV", "3D食人魚", "REAL"]);
eq("續集不會併在一起", new Set(["復仇者聯盟", "復仇者聯盟4", A].map(c.sameMovieKey)).size, 3);
const mv = (title, ...v) => ({ title, runtime: 150, rating: "", versions: v.map(([label, ...times]) => ({ label, times })) });
const show = (l) => l.map((m) => [m.title, m.versions.map((v) => `${v.label} ${v.times}`)]);
eq("影城頁：格式併回去、標籤補上，彩蛋版照樣分開", show(c.foldFormatTitles([mv(A, ["INFINITY VISION 數位", "13:00"]), mv(`(INFINITY VISION)${A}`, ["特別場 數位", "10:00"]), mv(`${A}(彩蛋版)`, ["數位", "11:20"])])), [[A, ["INFINITY VISION 數位 13:00", "INFINITY VISION 特別場 數位 10:00"]], [`${A}(彩蛋版)`, ["數位 11:20"]]]);
eq("影城頁：INFINITY VISION彩蛋版併進彩蛋版", show(c.foldFormatTitles([mv(`${A} 彩蛋版`, ["2D數位 英語", "10:00"]), mv(`${A}(INFINITY VISION彩蛋版)`, ["LUXE-INFINITY VISION 英語", "14:10"])])), [[`${A} 彩蛋版`, ["2D數位 英語 10:00", "LUXE-INFINITY VISION 英語 14:10"]]]);
eq("IV 顯示成全名", ["IV TITAN 英語", "IV 4DX 3D 特別場 英語", "SCREENX 3D IV 英語", "數位‧IV", "INFINITY VISION 3D", "LIVE 日語", "VIP廳 VIP 英語"].map(c.tidyLabel), ["INFINITY VISION TITAN 英語", "INFINITY VISION 4DX 3D 特別場 英語", "SCREENX 3D INFINITY VISION 英語", "數位 INFINITY VISION", "INFINITY VISION 3D", "LIVE 日語", "VIP廳 VIP 英語"]);
eq("特別場的比對鍵不變（已經回報的才對得上）", c.showId("a", "2026-12-26", A, "IV 4DX 3D 特別場 英語", "08:45", "x").l, "IV4DX3D英語");
// 影城把場次種類、格式寫進片名的，跟原本那部同一個鍵
eq("場次種類、斜線連著的格式、全形字：同一部", [`${A} LUXE /INFINITY VISION 特別場`, "有用的人 (口述影像)", "(台詞應援場)讓子彈飛 全新4K修復版", "讓子彈飛 全新４Ｋ修復版"].map(c.sameMovieKey), [A, "有用的人", "讓子彈飛", "讓子彈飛"].map(c.sameMovieKey));
eq("片名裡有斜線的不動", ["Fate/stay night", "二十四 / 七", "口述影像"].map((t) => [c.stripFormatWords(t), c.stripEventWords(t)]), ["Fate/stay night", "二十四 / 七", "口述影像"].map((t) => [t, t]));
// 同一間影城兩個來源的片名寫得不一樣
const f = (title, runtime, ...times) => ({ title, runtime, rating: "", versions: [{ label: "一般場", times }] });
const names = ([a, b]) => [a, b].map((x) => Object.values(x).map((l) => l.map((m) => m.title)));
const five = "5秒生成完美犯罪", sec = "秒生成完美犯罪";
eq("漏字的換成完整的，其他日期一起換", names(c.twinTitles({ d1: [f(sec, 110, "10:15", "19:15")], d2: [f(sec, 110, "11:00")] }, { d1: [f(five, 107, "19:15", "10:15")] })), [[[five], [five]], [[five]]]);
eq("開演時間差一場就不換", names(c.twinTitles({ d1: [f(sec, 110, "10:15")] }, { d1: [f(five, 107, "10:15", "19:15")] })), [[[sec]], [[five]]]);
eq("片長差太多不換", names(c.twinTitles({ d1: [f(sec, 120, "10:15")] }, { d1: [f(five, 107, "10:15")] })), [[[sec]], [[five]]]);
eq("兩邊都有的不換（年會不能停！、年會不能停！2）", names(c.twinTitles({ d1: [f("年會不能停！", 117, "10:00"), f("年會不能停！2", 118, "12:00")] }, { d1: [f("年會不能停！", 117, "12:00")] })), [[["年會不能停！", "年會不能停！2"]], [["年會不能停！"]]]);
eq("有兩種配法就不換", names(c.twinTitles({ d1: [f("完美犯罪", 107, "10:15")] }, { d1: [f("完美犯罪一", 107, "10:15"), f("完美犯罪二", 107, "10:15")] })), [[["完美犯罪"]], [["完美犯罪一", "完美犯罪二"]]]);
// 影城頁：同一場用兩個片名列兩次
eq("片名只差特別場、時間一樣：一筆", show(c.mergeChain([mv("正義女聲", ["特別場 數位", "13:00"])], [mv("正義女聲(特別場)", ["8廳 數位 日語", "13:00"])])).length, 1);
eq("特別場標在標籤上", c.mergeChain([mv("正義女聲", ["數位", "13:00"])], [mv("正義女聲(特別場)", ["8廳 數位 日語", "13:00"])]).flatMap((m) => m.versions.map((v) => /^特別場/.test(v.label))), [true]);
eq("時間不同的照影城分開列", c.mergeChain([mv("正義女聲", ["數位", "15:00"])], [mv("正義女聲(特別場)", ["數位", "13:00"])]).length, 2);
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
