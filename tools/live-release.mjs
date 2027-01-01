// 放新版網頁程式給手機 App（.github/workflows/app-live.yml）。資料夾是 app-live 分支的內容，部署網站時放到 /live/（tools/live-site.sh）：
//   latest.json      現在要 App 用哪一版（App 照它換：下載、或收回）
//   <版本>.json      放過的每一版（留最近 KEEP 版，收回時用）
//   <指紋>.<副檔名>   檔案
// 用法：node tools/live-release.mjs go <分支資料夾> <ios-app/www>｜back <分支資料夾>（收回現在這一版，換回上一版；沒有上一版就回到 App 內建的）
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
const KEEP = 5, [op, dir, www] = process.argv.slice(2), at = (f) => path.join(dir, f);
const load = (f) => JSON.parse(fs.readFileSync(at(f), "utf8"));
const kept = () => fs.readdirSync(dir).filter((f) => /^20\d\d\.\d\d\.\d\d-\d{4}\.json$/.test(f)).sort();
const nameOf = (p, h) => h + path.extname(p);
const now = fs.existsSync(at("latest.json")) ? load("latest.json").v : "";
let to;
if (op === "go") {
  to = JSON.parse(fs.readFileSync(path.join(www, "live.json"), "utf8"));
  if (to.hold) throw new Error("這一份是測試版的清單（hold），不可以放出");
  if (to.v < now) throw new Error(`這一版（${to.v}）比已經放出的（${now}）舊`); // 一樣的可以再放（上次部署沒成功時重來）
  for (const [p, [h, n]] of Object.entries(to.files)) {
    const b = fs.readFileSync(path.join(www, p));
    if (b.length !== n || crypto.createHash("sha256").update(b).digest("hex") !== h) throw new Error(`${p} 跟清單對不上`);
    fs.writeFileSync(at(nameOf(p, h)), b);
  }
  fs.writeFileSync(at(to.v + ".json"), JSON.stringify(to));
} else if (op === "back") {
  if (!now || now.startsWith("2000")) throw new Error("現在沒有放出任何一版，不用收回");
  fs.rmSync(at(now + ".json"), { force: true });
  const last = kept().pop();
  to = last ? load(last) : { v: "2000.01.01-0000", need: { ios: 1, android: 1 }, files: {} }; // 比任何 App 都舊 = 全部回到內建的
} else throw new Error("第一個參數是 go 或 back");
fs.writeFileSync(at("latest.json"), JSON.stringify(to));
for (const f of kept().slice(0, -KEEP)) fs.rmSync(at(f));
const use = new Set(["latest.json", ".git", ...kept(), ...["latest.json", ...kept()].flatMap((f) => Object.entries(load(f).files).map(([p, [h]]) => nameOf(p, h)))]);
for (const f of fs.readdirSync(dir)) if (!use.has(f)) fs.rmSync(at(f), { recursive: true });
console.log(`${now || "（還沒放過）"} → ${to.v}`);
