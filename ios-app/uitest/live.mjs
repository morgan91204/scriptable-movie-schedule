// 模擬器：App 自己換新版（LivePlugin.swift）。放一份「下載好的新版」進去，下次打開要換上；再放一份壞的，要自己退回來。用法：node ios-app/uitest/live.mjs <模擬器代號>
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
const id = process.argv[2], PKG = "com.movietimetw.app", sim = (...a) => execFileSync("xcrun", ["simctl", ...a], { encoding: "utf8" }).trim();
const www = path.join(import.meta.dirname, "../www"), v = JSON.parse(fs.readFileSync(path.join(www, "live.json"), "utf8")).v;
const dir = path.join(sim("get_app_container", id, PKG, "data"), "Library/Application Support/live"), file = path.join(dir, "state.json");
const state = () => { try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (_) { return {}; } };
const until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await new Promise((r) => setTimeout(r, 500)); } return false; };
let bad = 0;
const ok = (name, y) => { if (!y) bad++; console.log(y ? "✓" : "✗", name, y ? "" : JSON.stringify(state())); };
const stop = () => { try { sim("terminate", id, PKG); } catch (_) {} };
const give = (ver, js, keep) => {
  stop();
  const name = crypto.createHash("sha256").update(js).digest("hex") + ".js";
  fs.writeFileSync(path.join(dir, name), js);
  fs.writeFileSync(file, JSON.stringify({ ...state(), ...keep, ok: true, next: { v: ver, files: { "/app.js": name } } }));
  sim("launch", id, PKG);
};
// 從乾淨的狀態開始，並記成「剛剛才檢查過」：測試期間不去問正式網站，不然站長放出過新版時，App 會真的下載、換上那一版
stop(); fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(file, JSON.stringify({ base: v, ok: true, told: true, tries: 0, at: Date.now() / 1000, bad: [], seen: "" }));
sim("launch", id, PKG);
ok("平常用內建的", await until(() => state().base === v && state().seen === v, 90000));
give("2099.01.01-0000", fs.readFileSync(path.join(www, "app.js"), "utf8").replaceAll(v, "2099.01.01-0000"));
ok("下載好的，下次打開換上、回報能用", await until(() => state().seen === "2099.01.01-0000" && state().ok, 60000));
const was = state().cur;
give("2099.01.02-0000", "throw new Error('壞的')");
ok("打不開的 20 秒後自己退回上一版", await until(() => { const s = state(); return (s.bad || []).includes("2099.01.02-0000") && s.cur && was && s.cur.v === was.v && s.ok; }, 90000));
process.exit(bad ? 1 : 0);
