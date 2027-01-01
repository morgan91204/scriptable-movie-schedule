// 送到 Google Play 哪些測試軌（tools/play-tracks.mjs）：main 送版不可以蓋掉內部測試上還沒合併的測試版
import { decide, testOn } from "../tools/play-tracks.mjs";
let bad = 0;
const is = (name, got, want) => { const y = JSON.stringify(got) === JSON.stringify(want); if (!y) bad++; console.log(y ? "✓" : "✗", name, y ? "" : `得到 ${JSON.stringify(got)}，應該是 ${JSON.stringify(want)}`); };
const main = "refs/heads/main", to = (o) => decide({ ref: main, both: false, test: "", ...o }).tracks;
is("main：兩個都送", to({}), "internal,alpha");
is("內部測試上有還沒合併的測試版：只送封閉測試", to({ test: "wip/tv-ui" }), "alpha");
is("查不到：只送封閉測試", to({ test: null }), "alpha");
is("指定一起換掉", to({ test: "wip/tv-ui", both: true }), "internal,alpha");
is("wip/ 只送內部測試，指定兩個也一樣", [to({ ref: "refs/heads/wip/tv-ui" }), to({ ref: "refs/heads/wip/tv-ui", both: true })], ["internal", "internal"]);
let threw = false; try { to({ ref: "refs/heads/claude/x" }); } catch (_) { threw = true; } is("其他分支不可以送", threw, true);
const runs = { 78: { branch: "wip/tv-ui", sha: "a" }, 79: { branch: "main", sha: "b" } }, on = (codes, done = false) => testOn(codes, async (n) => runs[n] || null, async () => done);
is("1.1.78 是測試版", await on([78]), "wip/tv-ui");
is("測試版合併進 main 之後就不算", await on([78], true), "");
is("1.1.79 是 main 的", await on([78, 79]), "");
is("內部測試上沒有版本", await on([]), "");
is("找不到是哪一次建的", await on([5]), null);
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
