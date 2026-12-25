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
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
