// 特別場回報審核頁的判斷：怎麼分組、預設選哪一種、按鈕寫什麼、現在寫什麼。不上網。node test/show-review.mjs
import { buildSync } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
let bad = 0;
const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `\n    得到 ${JSON.stringify(a)}\n    應該 ${JSON.stringify(b)}`}`); };
const o = path.join(os.tmpdir(), `show-review-${process.pid}.mjs`);
buildSync({ stdin: { contents: 'export * from "./show-review";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: o, logLevel: "error", define: { APP_VERSION: '"t"', IS_WEB: "false" } });
const r = await import(o); fs.unlinkSync(o);
const s = (t, e, more = {}) => ({ c: "a", d: "2027-01-03", t, k: "沙丘", l: "數位", n: 1, e, x: [], ...more });
const g = r.pendGroups([s("19:00", { poster: 2, gift: 1 }), s("14:00", { poster: 1 }), s("16:00", { gift: 1 }), s("14:00", { poster: 1 }, { c: "b" }), s("10:00", { poster: 1 }, { k: "孤味" }), s("14:00", { poster: 1 }, { d: "2027-01-02" })]);
eq("同影城、同天、同片、同一種才放一組，日期近的在前", g.map((x) => [x.list[0].c, x.list[0].d.slice(8), x.list[0].k, x.list.map((y) => y.t)]), [["a", "02", "沙丘", ["14:00"]], ["a", "03", "孤味", ["10:00"]], ["a", "03", "沙丘", ["14:00", "19:00"]], ["b", "03", "沙丘", ["14:00"]], ["a", "03", "沙丘", ["16:00"]]]);
const v = r.kindVotes([s("14:00", { poster: 1 }), s("19:00", { poster: 2, gift: 1 })]);
eq("人數不把各場加起來", v, [{ id: "poster", n: 2 }, { id: "gift", n: 1 }]);
eq("最多人說的先選好；一樣多就不選", [r.kindPick(v), r.kindPick([{ id: "a", n: 1 }, { id: "b", n: 1 }]), r.kindPick([])], ["poster", "", ""]);
eq("按鈕", [r.showAction("poster", ["一般場", "一般場"], 2), r.showAction("poster", ["一般場"], 1), r.showAction("no", ["特別場"], 2), r.showAction("t:親子場", [null], 1)].map((x) => [x.label, x.ok]), [["標成海報場（2 場）", true], ["標成海報場", true], ["改回一般場（1 場）", true], ["標成親子場", true]]);
eq("不能按的說明原因", [r.showAction("poster", [], 2), r.showAction("", ["一般場"], 1), r.showAction("poster", ["海報場"], 1), r.showAction("no", ["一般場"], 1)].map((x) => [x.label, x.ok]), [["至少留一場", false], ["先選要標成什麼", false], ["沒有要改的", false], ["沒有要改的", false]]);
eq("有一場還沒標、或讀不到：可以按", [r.showAction("poster", ["海報場", "一般場"], 2).ok, r.showAction("poster", [undefined], 1).ok], [true, true]);
console.log(bad ? `${bad} 項沒過` : "全部通過"); process.exit(bad ? 1 : 0);
