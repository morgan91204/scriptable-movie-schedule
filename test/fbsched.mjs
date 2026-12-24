// Facebook 場次圖：跟開眼比（時間＋片名）、連續天數、留圖、對不上的通知。圖、讀圖服務、伺服器都是本機假的，不上網。執行：npm i --no-save @anthropic-ai/sdk@1.19.0（流程用的同一版），再 node test/fbsched.mjs
import fs from "node:fs";
import os from "node:os";
import http from "node:http";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { spawn } from "node:child_process";
import sharp from "sharp";
import { compareDay, sameTitle, streakOf, mayReplace } from "../tools/fbcmp.mjs";
import { PushHub, fbDiffPlan, handleMac } from "../web/push.js";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };

eq("片名：標點、版本不算差異", [sameTitle("沙丘:第三部", "沙丘：第三部"), sameTitle("冰雪奇緣(國語版)", "冰雪奇緣"), sameTitle("高寮大劫", "復仇者聯盟：末日崛起"), sameTitle("沙丘:第二部", "沙丘:第三部")], [true, true, false, false]);
eq("都一樣（同時間兩部片、開眼分兩個版本）", compareDay([["10:30", "高寮大劫"], ["10:30", "沙丘:第三部"]], [["10:30", "沙丘：第三部"], ["10:30", "沙丘：第三部"], ["10:30", "高寮大劫"]]), { fb: 2, at: 2, same: 2, onlyFb: [], onlyAt: [] });
eq("時間一樣、片名配錯：抓得到", compareDay([["10:30", "高寮大劫"]], [["10:30", "沙丘:第三部"]]), { fb: 1, at: 1, same: 0, onlyFb: ["10:30 高寮大劫"], onlyAt: ["10:30 沙丘:第三部"] });
eq("片名互相包含時不會配錯", compareDay([["10:30", "沙丘"], ["10:30", "沙丘外傳"]], [["10:30", "沙丘外傳"], ["10:30", "沙丘"]]).same, 2);
const im = (t) => ({ "復仇者聯盟5": "tt1", "復仇者聯盟：末日崛起": "tt1", "同名片": "tt2", "同名片重映": "tt3" })[t] || "";
eq("照編號認片：寫法不同算同一部、編號不同不算、沒編號的比片名", [["復仇者聯盟：末日崛起", "復仇者聯盟5"], ["同名片", "同名片重映"], ["高寮大劫", "高寮大劫(數位)"]].map(([a, b]) => compareDay([["10:30", a]], [["10:30", b]], im).same), [1, 0, 1]);
eq("舊規則記的天數不算", streakOf({ "2026-12-24": { ok: true } }, "2026-12-25"), 0);
const D = (o) => Object.fromEntries(Object.entries(o).map(([k, ok]) => ["2026-12-" + k, { ok, v: 2 }]));
eq("連續天數：到昨天為止、斷掉重算、沒紀錄的日子不中斷", [streakOf(D({ 20: false, 21: true, 23: true, 24: true, 25: false }), "2026-12-25"), streakOf(D({ 24: false }), "2026-12-25"), streakOf({}, "2026-12-25")], [3, 0, 0]);
const L = [{ key: "new", from: "feed" }, { key: "old", from: "feed" }, { key: "s", from: "捷徑" }];
eq("舊圖不蓋新圖、新圖可以蓋舊圖", [mayReplace(L, "new", "old"), mayReplace(L, "old", "new"), mayReplace(L, "gone", "old"), mayReplace(L, "new", "s")], [false, true, true, true]);

const now = Date.parse("2026-12-25T04:00:00Z"), item = (day, x = {}) => ({ code: "yl", name: "員林影城", day, fb: 18, at: 15, same: 7, onlyFb: ["10:30 甲"], onlyAt: ["12:40 甲"], ...x });
const p1 = fbDiffPlan([item("2026-12-25"), item("2026-12-26")], {}, now, false);
eq("通知一則，寫哪天、幾場", p1.note.body, "12/25：場次圖 18 場、開眼 15 場，相同 7 場。趁舊圖還沒刪，看一下粉絲專頁置頂的場次圖");
eq("同樣的差異隔天不再吵、不同的差異會通知、7 天後再提醒", [fbDiffPlan([item("2026-12-26")], p1.seen, now + 864e5, false).note, !!fbDiffPlan([item("2026-12-26", { onlyFb: ["11:00 乙"] })], p1.seen, now, false).note, !!fbDiffPlan([item("2027-01-02")], p1.seen, now + 8 * 864e5, false).note], [null, true, true]);
eq("夜間不發也不記", fbDiffPlan([item("2026-12-25")], {}, now, true), { note: null, seen: {} });

// 伺服器那一端：金鑰、格式、只發一次
const db = new DatabaseSync(":memory:"), kv = new Map();
const sql = { exec(q, ...a) { const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
const hub = new PushHub({ storage: { sql, get: async (k) => structuredClone(kv.get(k)), put: async (k, v) => void kv.set(k, structuredClone(v)) }, waitUntil() {} }, { PUSH_ANY_HOUR: "1" });
const pushed = []; hub.adminPush = async (n) => { pushed.push(n.title); return 1; };
const env = { MAC_KEY: "test-key-0123456789", PUSH: { idFromName: () => 1, get: () => ({ fetch: (r) => hub.mac(new URL(r.url).pathname, r) }) } };
const post = (body, key = env.MAC_KEY) => handleMac(new Request("https://x/api/mac/fbdiff", { method: "POST", headers: { authorization: "Bearer " + key }, body: typeof body === "string" ? body : JSON.stringify(body) }), env, "/api/mac/fbdiff").then((r) => r.status);
eq("伺服器：沒金鑰、格式不對擋掉", [await post({ items: [] }, "nope"), await post("x"), await post({ items: [item("昨天")] }), await post({ items: [item("2026-12-25", { onlyFb: [1] })] })], [401, 400, 400, 400]);
eq("伺服器：同一件事回報兩次只發一次", [await post({ items: [item("2026-12-25")] }), await post({ items: [item("2026-12-25")] }), pushed], [200, 200, ["員林影城的場次圖跟開眼對不上"]]);

// 整支程式跑一遍
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fbs-")), tw = (n) => new Date(Date.now() + 8 * 3600e3 + n * 864e5).toISOString().slice(0, 10), T = tw(0), T1 = tw(1);
const jpg = async (c) => sharp({ create: { width: 40, height: 40, channels: 3, background: c } }).jpeg().toBuffer();
const pics = { "/new.jpg": await jpg("#ff0000"), "/old.jpg": await jpg("#00ff00"), "/ad.jpg": await jpg("#0000ff") };
const shows = (l) => l.flatMap(([date, time, title]) => [{ date, time, title }]);
const reads = [{ is_schedule: true, shows: shows([[T, "10:30", "甲片"], [T, "12:00", "乙片"], [T1, "10:30", "甲片"]]) }, { is_schedule: true, shows: shows([[T, "09:00", "舊片"], [T1, "09:00", "舊片"]]) }, { is_schedule: false, shows: [] }];
let nth = 0; const diffs = [];
const srv = http.createServer((q, s) => {
  if (pics[q.url]) return s.end(pics[q.url]);
  let b = ""; q.on("data", (x) => (b += x)).on("end", () => {
    s.setHeader("content-type", "application/json");
    if (q.url.endsWith("/fbdiff")) { diffs.push(JSON.parse(b).items); return s.end('{"ok":true}'); }
    s.end(JSON.stringify({ id: "m", type: "message", role: "assistant", model: "x", stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: "text", text: JSON.stringify(reads[nth++]) }] }));
  });
});
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${srv.address().port}`;
fs.mkdirSync(dir + "/mac");
fs.writeFileSync(dir + "/mac/yl-0.html", `<pre id="fb">${JSON.stringify(["new", "old", "ad"].map((x) => ({ src: `${base}/${x}.jpg`, alt: "" })))}</pre>`);
const at = (t2) => JSON.stringify({ days: { t04703: { [T]: { movies: [{ title: "甲片", versions: [{ times: ["10:30"] }] }, { title: t2, versions: [{ times: ["12:00"] }] }] } } } });
const run = async (prev, atText, out) => { fs.writeFileSync(dir + "/at.json", atText); await new Promise((r) => spawn(process.execPath, ["tools/fbsched.mjs", dir + "/mac", prev, dir + "/at.json", out], { stdio: ["ignore", process.env.V ? "inherit" : "ignore", "inherit"], env: { ...process.env, ANTHROPIC_API_KEY: "x", ANTHROPIC_BASE_URL: base, MAC_API: base, MAC_KEY: "k", FB_KEEP: dir + "/keep", FB_IDS: JSON.stringify({ "乙片": "tt9", "乙5": "tt9" }), NO_PROXY: "127.0.0.1", no_proxy: "127.0.0.1" } }).on("exit", r)); return JSON.parse(fs.readFileSync(out, "utf8")).yl; };
const a = await run(dir + "/none.json", at("乙5"), dir + "/1.json");
eq("新圖在前：後面的舊圖不蓋掉", [a.days[T], a.days[T1]], [[["10:30", "甲片"], ["12:00", "乙片"]], [["10:30", "甲片"]]]);
eq("對得上：當天記通過、不通知", [a.daily[T].ok, diffs.length], [true, 0]);
const kept = fs.readdirSync(dir + "/keep").sort();
eq("兩張場次表都留圖＋讀出的內容，廣告圖不留", kept, [`yl-${T}-new.jpg`, `yl-${T}-new.json`, `yl-${T}-old.jpg`, `yl-${T}-old.json`]);
eq("留的是原圖", fs.readFileSync(`${dir}/keep/yl-${T}-new.jpg`).equals(pics["/new.jpg"]), true);
const b = await run(dir + "/1.json", at("丙片"), dir + "/2.json");
eq("片名不同：當天改記沒過、送出通知、同一張圖不再讀", [b.daily[T].ok, diffs.length, diffs[0][0].onlyFb, nth], [false, 1, ["12:00 乙片"], 3]);
const c = await run(dir + "/2.json", at("乙片"), dir + "/3.json");
eq("當天對不上過，之後對上也不算通過", c.daily[T].ok, false);
srv.close(); fs.rmSync(dir, { recursive: true });
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
