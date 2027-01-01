// 手機 App 自己換新版的規則（LiveCore）：架一個假的網站，照順序放新版、收回、放壞的，看 App 端每一步對不對。
// 用法：node test/live.mjs java（要 JDK）｜node test/live.mjs swift（要在 Mac 上）。兩邊跑同一份劇本
import { execFileSync, spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
const kind = process.argv[2] || "java", root = path.join(import.meta.dirname, ".."), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "live-"));
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
let cmd;
if (kind === "java") {
  execFileSync("javac", ["-encoding", "UTF-8", "-sourcepath", path.join(root, "test/live"), "-d", tmp, path.join(root, "android/app/src/main/java/com/movietimetw/app/LiveCore.java"), path.join(root, "test/live/Main.java")], { stdio: "inherit" });
  cmd = ["java", ["-Dfile.encoding=UTF-8", "-cp", tmp, "com.movietimetw.app.Main"]];
} else {
  execFileSync("swiftc", ["-o", path.join(tmp, "live"), path.join(root, "ios-app/ios/App/App/LiveCore.swift"), path.join(root, "test/live/main.swift")], { stdio: "inherit" });
  cmd = [path.join(tmp, "live"), []];
}
// 假的網站
let site = {}, hits = [], slow = 0;
const srv = http.createServer(async (q, r) => { const n = q.url.slice("/live/".length); hits.push(n); const b = site[n]; if (!b) { r.writeHead(404); return r.end(); } r.writeHead(200); if (slow) for (let i = 0; i < b.length; i += 40000) { r.write(b.subarray(i, i + 40000)); await new Promise((d) => setTimeout(d, 5)); } else r.write(b); r.end(); }).listen(0, "127.0.0.1");
await new Promise((d) => srv.on("listening", d));
const url = `http://127.0.0.1:${srv.address().port}/live/`;
const list = (v, files, need = 1) => JSON.stringify({ v, need: { ios: need, android: need }, files: Object.fromEntries(Object.entries(files).map(([p, b]) => [p, [sha(b), b.length]])) });
const release = (v, files, need) => { site["latest.json"] = Buffer.from(list(v, files, need)); for (const [p, b] of Object.entries(files)) site[sha(b) + path.extname(p)] = b; };
const B = (s) => Buffer.from(s), big = (s) => Buffer.concat([B(s), crypto.randomBytes(900000)]);
const v0 = "2026.12.25-1000", v1 = "2026.12.26-1000", v2 = "2026.12.27-1000", v3 = "2026.12.28-1000", v4 = "2026.12.29-1000";
const f0 = { "/index.html": B("首頁"), "/app.js": B("app0"), "/icon.png": B("圖") }, f1 = { ...f0, "/app.js": big("app1") }, f2 = { ...f0, "/app.js": B("app2"), "/new.jpg": B("新圖") }, f3 = { ...f0, "/app.js": B("壞的") }, f4 = { ...f0, "/app.js": B("app4") };
const dir = path.join(tmp, "data"), own = path.join(tmp, "own.json");
fs.writeFileSync(own, list(v0, f0));
// 每次 open() = 整個 App 關掉重開
let proc, lines;
const ask = async (l) => { proc.stdin.write(l + "\n"); return (await lines.next()).value.slice(1); };
const open = async () => { if (proc) proc.kill("SIGKILL"); proc = spawn(cmd[0], [...cmd[1], dir, own, url], { stdio: ["pipe", "pipe", "ignore"] }); lines = readline.createInterface({ input: proc.stdout })[Symbol.asyncIterator](); await ask("begin"); };
const app = async (p = "/app.js") => { const f = await ask("file " + p); return f === "null" ? "內建" : fs.readFileSync(f).subarray(0, 6).toString(); };
const st = () => JSON.parse(fs.readFileSync(path.join(dir, "state.json"), "utf8"));
let bad = 0;
const is = (name, got, want) => { const y = JSON.stringify(got) === JSON.stringify(want); if (!y) bad++; console.log(y ? "✓" : "✗", name, y ? "" : `得到 ${JSON.stringify(got)}，應該是 ${JSON.stringify(want)}`); };

await open();
is("一開始用內建的", [await app(), await ask("trying"), await ask("ready " + v0)], ["內建", "false", "false"]);
is("網站還沒有放過新版（404）：什麼都不做", [await ask("check force"), await ask("next")], ["", ""]);
release(v0, f0); is("放出的就是內建那一版：不下載", [await ask("check force"), await ask("next"), await ask("ask force")], ["", "", "latest"]);
release(v1, f1, 99); is("需要更新的 App：不下載", [await ask("check force"), await ask("next"), await ask("ask force")], ["", "", "app"]);
release(v1, f1); hits = []; slow = 1;
let got = (await ask("check force")).split(" ");
slow = 0;
is("下載：從 0 開始、最後完成", [got[0], got.at(-1)], ["load0", "done100"]);
is("下載：進度一直往前", got.length > 5 && got.slice(0, -1).every((x, i) => !i || +x.slice(4) > +got[i - 1].slice(4)), true);
is("只抓有變的檔", hits.length, 2);
is("這次打開不換", [await app(), await ask("next")], ["內建", v1]);
hits = []; is("間隔（10 分鐘）內不重問", [await ask("check"), hits.length], ["", 0]);
is("再問一次也不重抓，讓畫面再放一次「現在換」", [await ask("check force"), hits.length], ["done100", 1]);
is("按「檢查更新」：下載好了", [await ask("ask"), await ask("ask force")], ["wait", "next"]);
await open();
is("下次打開換上，還沒確認", [await app(), await app("/icon.png"), await ask("trying")], ["app1" + (await app()).slice(4), "內建", "true"]);
is("換版前的頁面回報不算", [await ask("ready " + v0), await ask("trying")], ["false", "true"]);
is("回報後才算數，告訴一次「已換新版」", [await ask("ready " + v1), await ask("trying"), await ask("ready " + v1)], ["true", "false", "false"]);
await open(); is("再打開還是新版，不用再確認", [(await app()).slice(0, 4), await ask("trying"), await ask("ready " + v1)], ["app1", "false", "false"]);

release(v3, f3); await ask("check force"); await open();
is("壞的那一版換上了", [await app(), await ask("trying")], ["壞的", "true"]);
await ask("fail"); is("時限到了：退回上一個能用的", [(await app()).slice(0, 4), await ask("trying")], ["app1", "false"]);
is("壞的不再裝", [await ask("check force"), await ask("next")], ["", ""]);
await open(); is("重開還是上一個能用的", (await app()).slice(0, 4), "app1");

release(v4, f4); await ask("check force");
for (let i = 1; i <= 3; i++) { await open(); is(`打開第 ${i} 次就被關掉`, await app(), "app4"); }
await open(); is("連續三次都沒撐到畫面出來：退回去", [(await app()).slice(0, 4), await ask("trying")], ["app1", "false"]);

release(v2, f2); const good = site[sha(f2["/app.js"]) + ".js"]; site[sha(f2["/app.js"]) + ".js"] = B("ap??");
is("檔案內容不對：不收", [(await ask("check force")).split(" ").pop(), await ask("next")], ["fail0", ""]);
delete site[sha(f2["/app.js"]) + ".js"]; is("檔案還沒上線（404）：不收", (await ask("check force")).split(" ").pop(), "fail0");
site[sha(f2["/app.js"]) + ".js"] = good; await ask("check force");
release(v1, f1); await ask("check force"); is("下載好、還沒換上就收回", await ask("next"), "");
release(v2, f2); await ask("check force"); await ask("begin"); is("按「現在換」：不用重開", [await app(), await app("/new.jpg"), await ask("ready " + v2)], ["app2", "新圖", "true"]);
await open(); is("用不到的檔刪掉（留現在和上一版）", fs.readdirSync(dir).length, 4);
fs.appendFileSync(path.join(dir, sha(f2["/app.js"]) + ".js"), "x"); await open();
is("手機上的檔壞了：退回內建的", [await app(), await ask("trying")], ["內建", "false"]);
await ask("check force"); await open(); is("壞掉的檔會重新下載", [await app(), await ask("ready " + v2)], ["app2", "true"]);

site["latest.json"] = B(JSON.stringify({ v: "2000.01.01-0000", need: { ios: 1, android: 1 }, files: {} })); is("按「檢查更新」：下次打開換回內建的", [await ask("ask force"), await ask("ask force")], ["back", "back"]); await open();
is("全部收回：下次打開回到內建的", [await app(), await ask("trying")], ["內建", "false"]);
release(v2, f2); await ask("check force"); await open(); await ask("ready " + v2);
fs.writeFileSync(own, list(v3, f4)); await open(); is("從商店更新了 App：以前下載的作廢", [await app(), st().base, fs.readdirSync(dir).length], ["內建", v3, 1]);
is("內建的比放出的新：不換", [await ask("check force"), await ask("next")], ["", ""]);
site["latest.json"] = B(JSON.stringify({ v: v4, need: { ios: 1, android: 1 }, files: { "/../../x.js": [sha(B("x")), 1] } })); is("路徑不對的清單：不收", [await ask("check force"), await ask("next")], ["", ""]);
site["latest.json"] = B("<html>"); is("清單不是 JSON：不收", [await ask("check force"), await ask("next"), await ask("ask force")], ["", "", "fail"]);
fs.writeFileSync(path.join(dir, "state.json"), "{壞"); await open(); is("紀錄檔壞了：用內建的", await app(), "內建");
// 測試版（wip/ 分支建的）：內建的清單有 hold，正式站放出更新的也不換
fs.rmSync(dir, { recursive: true, force: true }); fs.writeFileSync(own, JSON.stringify({ ...JSON.parse(list(v0, f0)), hold: true })); release(v4, f4); await open(); hits = [];
is("測試版：正式站有更新的也不下載、不換", [await ask("check force"), await ask("ask force"), await ask("next"), await app(), hits.length], ["", "latest", "", "內建", 0]);
proc.kill(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
