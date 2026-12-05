// 影人：演職員整理、人名索引（不上網，純規則）。執行：node test/people.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { creditsOf, creditFields } from "../tools/intro-text.mjs";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };

const cast = Array.from({ length: 12 }, (_, i) => ({ id: 100 + i, name: "演員" + i, original_name: "Actor " + i, profile_path: `/a${i}.jpg`, order: i }));
const cr = creditsOf({
  cast: [...cast.slice(3), ...cast.slice(0, 3)], // 順序亂的：要照 order 排
  crew: [
    { id: 1, name: "導演甲", original_name: "Dir A", job: "Director" },
    { id: 2, name: "P1", original_name: "P1", job: "Producer" }, { id: 3, name: "P2", job: "Producer" }, { id: 4, name: "P3", job: "Producer" }, { id: 5, name: "P4", job: "Producer" },
    { id: 9, name: "EP", job: "Executive Producer" },
    { id: 1, name: "導演甲", original_name: "Dir A", job: "Screenplay" }, { id: 6, name: "編劇乙", job: "Writer" }, { id: 7, name: "原著", job: "Novel" },
  ],
});
eq("演員照 order 取前 10 位", cr.cast.split("、").length, 10);
eq("演員第一位", cr.cast.split("、")[0], "演員0");
eq("監製只收 Producer、最多 3 位", cr.producer, "P1、P2、P3");
eq("編劇收 Screenplay 和 Writer", cr.writer, "導演甲、編劇乙");
eq("編號和名字一一對應", [cr.ids[0], cr.ids[1].length, cr.ids[2], cr.ids[3]], [[1], 10, [2, 3, 4], [1, 6]]);
eq("原文名跟中文名一樣的不重複記", cr.people.find((p) => p[0] === 2), [2, "P1", "", ""]);
eq("照片路徑", cr.people.find((p) => p[0] === 100), [100, "演員0", "Actor 0", "/a0.jpg"]);
eq("沒有演職員就沒有欄位", creditFields(creditsOf({})), {});
eq("同名不同人只留第一位（名字要能一一對應）", creditsOf({ cast: [{ id: 1, name: "王小明", order: 0 }, { id: 2, name: "王小明", order: 1 }] }).ids[1], [1]);

// 影展官網的演職員文字
{
  const { buildSync } = await import("esbuild");
  const { fileURLToPath } = await import("node:url");
  const built = buildSync({ stdin: { contents: 'export * from "./core";', resolveDir: fileURLToPath(new URL("../src", import.meta.url)), loader: "ts" }, bundle: true, format: "esm", write: false, logLevel: "silent" });
  const core = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
  const names = (t) => core.festCreditLines(t).map((l) => [l.label, l.people.map((p) => [p.name, p.ask])]);
  eq("導演、主演各一行", names("導演：尹佳恩\n主演：徐秀彬、KIM Jeong-sik"), [["導演", [["尹佳恩", ["尹佳恩"]]]], ["主演", [["徐秀彬", ["徐秀彬"]], ["KIM Jeong-sik", ["KIM Jeong-sik"]]]]]);
  eq("中文＋原文：兩個字都拿去找", names("導演：普拉迪・克里申 Pradip Krishen"), [["導演", [["普拉迪・克里申 Pradip Krishen", ["普拉迪・克里申", "Pradip Krishen"]]]]]);
  eq("兩組「中文 原文」連在一起是兩個人", names("導演：泰娜・穆勒 Tainá Müller 壞壞伊西斯 Ísis Broken")[0][1].map((p) => p[0]), ["泰娜・穆勒 Tainá Müller", "壞壞伊西斯 Ísis Broken"]);
  eq("逗號：中文名之間、後面沒空白的才拆", names("主演：Tyler, The Creator、札維耶．多藍,史旺亞．勞德、Iringó RÉTI,Ádám TOMPA")[0][1].map((p) => p[0]), ["Tyler, The Creator", "札維耶．多藍", "史旺亞．勞德", "Iringó RÉTI", "Ádám TOMPA"]);
  eq("名字中間的縮寫不拆", names("導演：盧卡斯．A．維尼亞雷")[0][1], [["盧卡斯．A．維尼亞雷", ["盧卡斯．A．維尼亞雷"]]]);
  eq("括號裡的別名不拿去找", names("主演：劉宸肇 (五木)")[0][1], [["劉宸肇 (五木)", ["劉宸肇"]]]);
  eq("不是「標題：名字」的文字不拆", core.festCreditLines("一段介紹文字"), []);
}
// 人名索引：兩部片共用一位演員 → 放在 people.json；只出現一次的放 people-more.json
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "people-"));
fs.writeFileSync(dir + "/intro-2024.json", JSON.stringify({ "甲片|2024": { d: "導演甲", c: "演員0、演員1", i: [[1], [100, 101], [], []] }, "乙片|2024": { c: "演員0", pr: "演員0", i: [[], [100], [100], []] }, "沒編號|2024": { d: "某人", c: "某某" } }));
fs.writeFileSync(dir + "/meta.json", JSON.stringify({ movies: { 丙片: { pe: { d: "導演甲", i: [[1], [], [], []] } } } }));
const fresh = dir + "/fresh.jsonl";
fs.writeFileSync(fresh, [[100, "演員0", "Actor 0", "/a0.jpg"], [101, "演員1", "", ""], [1, "導演甲", "Dir A", "/d.jpg"]].map((x) => JSON.stringify(x)).join("\n") + "\n");
const run = () => execFileSync("node", [new URL("../tools/people.mjs", import.meta.url).pathname, dir, dir + "/people.json", dir + "/people-more.json"], { env: { ...process.env, PEOPLE_FRESH: fresh, TMDB_TOKEN: "" } });
run();
const a = JSON.parse(fs.readFileSync(dir + "/people.json", "utf8")), b = JSON.parse(fs.readFileSync(dir + "/people-more.json", "utf8"));
eq("片的代號", a.f, ["甲片|2024", "乙片|2024", "n|丙片"]);
eq("兩部以上的人（不滿三部不帶照片）", a.p, [[1, "導演甲", "Dir A", "", 0 * 16 + 2, 2 * 16 + 2], [100, "演員0", "Actor 0", "", 0 * 16 + 1, 1 * 16 + 5]]);
eq("只有一部的人", b.p, [[101, "演員1", "", "", 0 * 16 + 1]]);
fs.writeFileSync(fresh, "");
run();
eq("內容沒變：重跑一模一樣（不會每小時重新發佈）", fs.readFileSync(dir + "/people.json", "utf8"), JSON.stringify(a) + "\n");
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad ? `\n${bad} 項不對` : "\n全部正確");
process.exit(bad ? 1 : 0);
