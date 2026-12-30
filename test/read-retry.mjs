// 讀場次圖失敗：呼叫失敗的不算讀過、下一輪再試，那張圖自己的問題最多 3 次，環境的問題不扣次數；連續 3 輪失敗通知管理員一次。
// 員林影城（tools/fbsched.mjs）和中山73（tools/zs73.mjs）都真的跑，圖、讀圖服務、官網、伺服器都是本機假的，不上網。執行：node test/read-retry.mjs
import fs from "node:fs"; import os from "node:os"; import http from "node:http"; import path from "node:path";
import { spawn } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import sharp from "sharp";
import { READ_MAX, failOf } from "../tools/readfail.mjs";
import { PushHub, handleMac, readFailPlan } from "../web/push.js";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const root = new URL("..", import.meta.url).pathname, dir = fs.mkdtempSync(path.join(os.tmpdir(), "rr-"));

// ── 伺服器那一端 ──
const kv = new Map(), db = new DatabaseSync(":memory:"), pushed = [];
const sql = { exec(q, ...a) { const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
const hub = new PushHub({ storage: { sql, get: async (k) => structuredClone(kv.get(k)), put: async (k, v) => void kv.set(k, structuredClone(v)) }, waitUntil() {} }, { PUSH_ANY_HOUR: "1" });
hub.adminPush = async (n) => { pushed.push(n); return 1; };
const env = { MAC_KEY: "test-key-0123456789", PUSH: { idFromName: () => 1, get: () => ({ fetch: (r) => hub.mac(new URL(r.url).pathname, r) }) } };
const toHub = (body, key = "Bearer " + env.MAC_KEY) => handleMac(new Request("https://x/api/mac/readfail", { method: "POST", headers: { authorization: key }, body }), env, "/api/mac/readfail");

// ── 假的圖、官網、讀圖服務 ──
const pic = await sharp({ create: { width: 40, height: 40, channels: 3, background: "#ff0000" } }).jpeg().toBuffer();
const T = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10), ym = T.slice(0, 7);
let id = "501", replies = [], calls = 0;
const srv = http.createServer((q, s) => {
  let b = ""; q.on("data", (x) => (b += x)).on("end", async () => {
    if (/gone\.jpg/.test(q.url)) { s.statusCode = 404; return s.end("x"); }
    if (/\.jpg$/.test(q.url)) return s.end(pic);
    if (q.url === "/news.php") return s.end(`<a href="news_show.php?id=${id}"><p>中山73 影視藝文空間 ${ym.slice(0, 4)}年${ym.slice(5)}月份節目資訊`);
    if (q.url.startsWith("/news_show.php")) return s.end('<img src="archive/images/editor/news/a.jpg"><img src="archive/images/editor/news/b.jpg">');
    if (q.url.endsWith("/readfail")) { const r = await toHub(b, q.headers.authorization); s.statusCode = r.status; return s.end(await r.text()); }
    calls++;
    const r = replies.shift() ?? { status: 500 };
    s.setHeader("content-type", "application/json");
    if (r.status) { s.statusCode = r.status; s.setHeader("x-should-retry", "false"); return s.end(JSON.stringify({ type: "error", error: { type: "x", message: r.msg || "不可以出現在通知裡" } })); }
    s.end(JSON.stringify({ id: "m", type: "message", role: "assistant", model: "x", stop_reason: r.cut ? "max_tokens" : "end_turn", usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: "text", text: r.cut ? "{" : JSON.stringify(r) }] }));
  });
});
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${srv.address().port}`;
let lastLog = "";
const run = (args, more = {}) => new Promise((done) => {
  const p = spawn(process.execPath, args, { cwd: root, env: { ...process.env, ANTHROPIC_API_KEY: "x", ANTHROPIC_BASE_URL: base, MAC_API: base, MAC_KEY: env.MAC_KEY, ZS73_SITE: base + "/", FB_IDS: "{}", NO_PROXY: "127.0.0.1", no_proxy: "127.0.0.1", ...more } });
  lastLog = ""; p.stdout.on("data", (x) => (lastLog += x)); p.stderr.on("data", (x) => (lastLog += x)); p.on("close", done);
});
const json = (f) => JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8"));
fs.mkdirSync(dir + "/mac"); fs.writeFileSync(dir + "/at.json", "{}");
const feed = (...names) => fs.writeFileSync(dir + "/mac/yl-0.html", `<pre id="fb">${JSON.stringify(names.map((x) => ({ src: `${base}/${x}.jpg`, alt: "" })))}</pre>`);
/** 員林影城跑一輪 */
const fb = async (reply, more) => { replies = reply; calls = 0; await run(["tools/fbsched.mjs", dir + "/mac", dir + "/fb.json", dir + "/at.json", dir + "/fb.json"], more); const d = json("fb.json").yl; return { seen: Object.keys(d.seen), n: Object.fromEntries(Object.entries(d.fails).map(([k, v]) => [k, v.n])), run: d.fail.run || 0, calls, day: (d.days[T] || []).length, last: (d.hist.at(-1) || {}).r }; };
/** 中山73 跑一輪 */
const zs = async (reply, more) => { replies = reply; calls = 0; await run(["tools/zs73.mjs", dir + "/zs.json", dir + "/zs.json"], more); const d = json("zs.json"); return { tried: Object.keys(d.tried), n: Object.fromEntries(Object.entries(d.fails).map(([k, v]) => [k, v.n])), run: d.fail.run || 0, calls, shows: d.months[ym] && String(d.months[ym].image).startsWith(base) ? d.months[ym].shows.length : 0 }; };

const BAD = { cut: true }, DOWN = { status: 503 }, AD = { is_schedule: false, shows: [], films: [] };
const OK1 = { is_schedule: true, shows: [{ date: T, time: "10:30", title: "甲片" }] };
const OKZ = { is_schedule: true, films: [{ title: "甲片", runtime: 100, rating: "普遍級" }], shows: Array.from({ length: 8 }, (_, i) => ({ date: `${ym.slice(5)}-0${i + 1}`, time: "19:30", title: "甲片", note: "" })) };

// 員林影城
feed("a");
eq("員林：失敗一次，不算讀過、記一次", await fb([BAD]), { seen: [], n: { "a.jpg": 1 }, run: 1, calls: 1, day: 0, last: "讀圖失敗：讀出來的內容不完整" });
eq("員林：下一輪成功，照常收下、次數清掉", await fb([OK1]), { seen: ["a.jpg"], n: {}, run: 0, calls: 1, day: 1, last: `讀到 ${T.slice(5).replace("-", "/")}，1 場` });
eq("員林：成功的不再讀", (await fb([OK1])).calls, 0);
feed("ad");
eq("員林：不是場次表，算讀過", (({ seen, n, run }) => [seen.includes("ad.jpg"), n, run])(await fb([AD])), [true, {}, 0]);
eq("員林：不是場次表的不重讀", (await fb([OK1])).calls, 0);
feed("b");
const b3 = [await fb([BAD]), await fb([BAD]), await fb([BAD])];
eq("員林：連續失敗，前兩輪不算讀過、第三輪放棄", b3.map((x) => x.seen.includes("b.jpg")), [false, false, true]);
eq("員林：到上限後不再讀", (await fb([OK1])).calls, 0);
eq("員林：連續 3 輪通知一次、只寫原因", pushed.map((x) => [x.title, x.body, x.tag]), [["員林影城的場次圖讀不到", "連續 3 次失敗：讀出來的內容不完整。這段時間的新場次可能會缺", "admin-readfail"]]);
feed("c", "c2");
const env5 = []; for (let i = 0; i < 5; i++) env5.push(await fb([DOWN]));
eq("員林：環境的問題 5 輪都不扣次數、一輪只試一張就停", env5.map((x) => [x.n["c.jpg"], x.n["c2.jpg"] ?? null, x.calls, x.seen.includes("c.jpg")]), Array(5).fill([0, null, 1, false]));
eq("員林：還沒恢復，不重複通知", pushed.length, 1);
const back = await fb([OK1, AD]);
eq("員林：修好之後兩張自動補讀", [back.seen.includes("c.jpg"), back.seen.includes("c2.jpg"), back.run], [true, true, 0]);
feed("d"); for (let i = 0; i < 3; i++) await fb([DOWN]);
eq("員林：恢復過，再壞會再通知；內文沒有對方回的原文", [pushed.length, pushed.some((x) => /不可以/.test(x.body))], [2, false]);
feed("gone", "e");
eq("員林：下載不到（404）扣一次，後面的照讀", (({ n, calls, seen }) => [n["gone.jpg"], calls, seen.includes("e.jpg")])(await fb([AD])), [1, 1, true]);
feed("f"); await fb([], { ANTHROPIC_API_KEY: "" });
eq("員林：沒有金鑰也算這一輪失敗、不算讀過", [json("fb.json").yl.fail.why, !!json("fb.json").yl.seen["f.jpg"]], ["沒有設定金鑰", false]);

// 中山73
pushed.length = 0; kv.clear(); fs.writeFileSync(dir + "/zs.json", '{"months":{},"tried":{}}');
eq("中山73：第一張不是場次表、第二張失敗，不算讀過", await zs([AD, BAD]), { tried: [], n: { 501: 1 }, run: 1, calls: 2, shows: 0 });
eq("中山73：下一輪只讀還沒讀的那張，成功", await zs([OKZ]), { tried: ["501"], n: {}, run: 0, calls: 1, shows: 8 });
eq("中山73：成功的不再讀", (await zs([OKZ])).calls, 0);
id = "502"; fs.writeFileSync(dir + "/zs.json", '{"months":{},"tried":{}}');
eq("中山73：兩張都不是場次表，算讀過、不重讀", [await zs([AD, AD]), await zs([OKZ])].map((x) => [x.tried, x.calls]), [[["502"], 2], [["502"], 0]]);
id = "503";
const z3 = []; for (let i = 0; i < 4; i++) z3.push(await zs([BAD]));
eq("中山73：連續失敗，第三輪放棄、第四輪不讀", z3.map((x) => [x.tried.includes("503"), x.calls]), [[false, 1], [false, 1], [true, 1], [true, 0]]);
eq("中山73：通知一次", pushed.map((x) => x.title), ["中山73的場次圖讀不到"]);
id = "504";
const z5 = []; for (let i = 0; i < 4; i++) z5.push(await zs([DOWN]));
eq("中山73：環境的問題不扣次數", z5.map((x) => [x.tried.includes("504"), x.n[504]]), Array(4).fill([false, 0]));
eq("中山73：修好後自動補讀", (await zs([OKZ])).shows, 8);

// 原因分類、通知規則、套件
const E = (o, m = "x") => failOf(Object.assign(new Error(m), o)), kind = (f) => [f.env, f.why];
eq("原因：套件、金鑰、額度、模型、忙線、連線都是環境", [E({ code: "ERR_MODULE_NOT_FOUND" }), E({ status: 401 }), E({ status: 400 }, "Your credit balance is too low"), E({ status: 404 }), E({ status: 429 }), E({ status: 529 }), E({}, "fetch failed"), E({ http: 503 })].map((f) => f.env), Array(8).fill(true));
eq("原因：圖不被接受、下載不到、回應不完整是那張圖的", [kind(E({ status: 400 }, "Could not process image")), kind(E({ http: 403 })), kind(E({}, "stop_reason max_tokens"))], [[false, "讀圖服務不接受這張圖"], [false, "圖下載不到（403）"], [false, "讀出來的內容不完整"]]);
const it = { code: "yl", name: "員林影城", run: 3, why: "x" };
eq("夜間不發也不記，早上補", [readFailPlan(it, {}, 1, true), !!readFailPlan({ ...it, run: 9 }, {}, 1, false).note], [{ note: null, sent: {} }, true]);
eq("伺服器：金鑰、格式不對不收", [(await toHub("{}", "Bearer no")).status, (await toHub("{}")).status, (await toHub(JSON.stringify({ ...it, why: 1 }))).status], [401, 400, 400]);
const yml = fs.readFileSync(root + ".github/workflows/meta.yml", "utf8");
eq("讀圖套件跟著 npm ci 裝，不用 --no-save（會被別的 --no-save 清掉）", [!!JSON.parse(fs.readFileSync(root + "package.json", "utf8")).devDependencies["@anthropic-ai/sdk"], /npm i --no-save[^\n]*anthropic/.test(yml), READ_MAX], [true, false, 3]);
srv.close(); fs.rmSync(dir, { recursive: true });
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
