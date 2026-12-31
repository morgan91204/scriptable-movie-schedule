// 用手機登入電腦：真的開兩個瀏覽器（電腦、手機），伺服器用記憶體裡的那一份。先 ./build.sh。執行：node test/qr-login-page.mjs [截圖資料夾]
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs"; import crypto from "node:crypto";
import { launch, demo, open, settle } from "../tools/promo-shots.mjs";
import { PushHub, handleSync } from "../web/push.js";
const out = process.argv[2] || ""; if (out) fs.mkdirSync(out, { recursive: true });
let bad = 0; const eq = (n, g, w) => { const ok = JSON.stringify(g) === JSON.stringify(w); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + n + (ok ? "" : `\n    得到 ${JSON.stringify(g)}\n    應該 ${JSON.stringify(w)}`)); };
const db = new DatabaseSync(":memory:"), kv = new Map(), sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const storage = {
  sql: { exec(q, ...a) { const s = db.prepare(q); const rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows }; } },
  get: async (k) => (Array.isArray(k) ? new Map(k.filter((x) => kv.has(x)).map((x) => [x, structuredClone(kv.get(x))])) : structuredClone(kv.get(k))),
  put: async (k, v) => void (typeof k === "object" ? Object.entries(k).forEach(([a, b]) => kv.set(a, b)) : kv.set(k, structuredClone(v))),
  delete: async (k) => (Array.isArray(k) ? k : [k]).forEach((x) => kv.delete(x)), getAlarm: async () => null, setAlarm: async () => {}, deleteAlarm: async () => {},
  list: async ({ prefix = "" }) => new Map([...kv].filter(([k]) => k.startsWith(prefix))),
};
const hub = new PushHub({ storage, waitUntil() {}, blockConcurrencyWhile: (f) => f() }, { ADMIN_EMAILS: "boss@example.com" }), env = { PUSH: { idFromName: () => "hub", get: () => hub } };
const PHONE = "0".repeat(64), sess = () => [...kv].filter(([k]) => k.startsWith("t:")).length; // 示範帳號的登入憑證（promo-shots 的 open）
kv.set("t:" + sha(PHONE), { uid: "me", at: 1 });
const site = "https://movietimetw.com", ROOT = new URL("../web/site", import.meta.url).pathname;
const b = await launch(), d = await demo(), IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1", WIN = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
let down = false; // 模擬斷線
const start = async (ua, o) => {
  const bb = { newContext: async (x) => { const c = await b.newContext({ ...x, userAgent: ua, hasTouch: ua === IPHONE }), route = c.route.bind(c);
    await route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/s" || u.pathname === "/app.js"), (r) => { const js = new URL(r.request().url()).pathname === "/app.js"; return r.fulfill({ body: fs.readFileSync(ROOT + (js ? "/app.js" : "/index.html")), contentType: js ? "text/javascript" : "text/html" }); });
    // open 裡面後掛的 /api/ 攔截會先跑到：登入、同步的改交給真的伺服器程式
    c.route = (m, f) => route(m, async (r) => { const p = new URL(r.request().url()).pathname; if (!p.startsWith("/api/sync/")) return f(r); if (down) return r.abort(); const x = await handleSync(new Request(site + p, { method: "POST", body: r.request().postData(), headers: { "user-agent": ua } }), env, p); return r.fulfill({ status: x.status, contentType: "application/json", body: await x.text() }); });
    return c; } };
  const p = await open(bb, d, { site, scheme: "light", scale: 2, set: { textTourSeen: 1, qrTourSeen: 1, qrPcTourSeen: 1, watchTourSeen: 1, ...(o.set || {}) }, ...o }); await p.locator("#root .page").first().waitFor(); p.setDefaultTimeout(9000); return p;
};
const shot = async (p, n) => { if (out) await p.screenshot({ path: `${out}/${n}.png` }); };
const pc = await start(WIN, { w: 1280, h: 860 }); await settle(pc, 1500);
pc.on("pageerror", (e) => console.log("頁面錯誤", e.message));
const toLogin = async (p) => { // 歡迎頁或個人頁的「登入」
  if (!(await p.getByText("登入片刻", { exact: true }).count())) { await p.locator(".tabbar button", { hasText: "個人頁" }).click(); await settle(p, 800); }
  await p.locator("#root .btn", { hasText: /登入$/ }).first().click(); await p.locator(".si").waitFor();
};
const login = async () => { await toLogin(pc); await pc.locator(".lq-q.on svg").waitFor(); };
await login(); await shot(pc, "1-pc-qr");
const typed = async () => (await pc.locator(".lq-s b").innerText()).replace(/\D/g, "");
let code = await typed();
eq("電腦顯示 QR Code 和 8 個數字", /^\d{8}$/.test(code), true);

const ph = await start(IPHONE, { inn: true, w: 390, h: 844, url: `/s?ql=${code}&openExternalBrowser=1` });
await ph.locator(".qk-n button").first().waitFor(); await settle(ph, 500); await shot(ph, "2-phone-ask");
const plain = await ph.getByText("電腦也可以用管理員專區").count();
eq("手機看得到是哪種電腦", await ph.getByText("Windows・Chrome").count(), 1);
await pc.locator(".lq-q b").waitFor(); await shot(pc, "3-pc-number");
const num = () => pc.locator(".lq-q b").innerText(), press = (p, t) => p.locator("#root button", { hasText: new RegExp(`^${t}$`) }).first().click();
await press(ph, "登入"); await ph.locator(".hint.why").waitFor();
eq("沒選數字不送出，說缺什麼", [await ph.locator(".hint.why").innerText(), sess()], ["先選電腦上顯示的數字。", 1]);
const right = await num(), wrong = (await ph.locator(".qk-n button").allInnerTexts()).find((x) => x !== right);
await press(ph, wrong); await press(ph, "登入"); await ph.getByText("沒有登入", { exact: true }).waitFor(); await shot(ph, "4-phone-wrong");
await pc.getByText("這次登入已經取消。").waitFor(); await shot(pc, "5-pc-cancel");
eq("選錯數字：沒有發憑證", sess(), 1);

await press(pc, "重新產生"); await pc.locator(".lq-q.on svg").waitFor(); const old = code; code = await typed();
eq("重新產生換一組", code !== old, true);
await press(ph, "返回"); await settle(ph, 800);
// 這次用輸入的
await ph.locator(".tabbar button", { hasText: "個人頁" }).click(); await settle(ph, 1200); await ph.locator(".bell.gear").click(); await settle(ph, 900);
await ph.getByText("同步與登出", { exact: true }).first().click(); await ph.getByText("登入電腦", { exact: true }).waitFor(); await settle(ph, 400); await shot(ph, "6-phone-sync");
await ph.getByText("登入電腦", { exact: true }).click(); await ph.locator("input[name=qc]").fill("123"); await press(ph, "下一步");
eq("少填數字會說明", await ph.locator(".hint.why").innerText(), "要填 8 個數字。"); await shot(ph, "7-phone-type");
await ph.locator("input[name=qc]").fill(code.slice(0, 4) + " " + code.slice(4)); await press(ph, "下一步"); await ph.locator(".qk-n button").first().waitFor(); await pc.locator(".lq-q b").waitFor();
await press(ph, await num());
down = true; await press(ph, "登入"); await ph.locator(".hint.why").waitFor(); eq("斷線：說再按一次，選的數字還在", [await ph.locator(".hint.why").innerText(), await ph.locator(".qk-n .on").count()], ["連不上網路，請再按一次。", 1]); down = false;
await press(ph, "登入"); await ph.getByText("電腦登入好了").waitFor(); await shot(ph, "8-phone-done");
await pc.getByText("已登入，自動同步中").waitFor({ timeout: 30000 }); await settle(pc, 800); await shot(pc, "9-pc-in");
eq("電腦登入了、多一張憑證", [await pc.evaluate(() => /^[0-9a-f]{64}$/.test(localStorage.getItem("ms:sync-token"))), sess()], [true, 2]);
eq("電腦這台沒有「登入電腦」「登入方式」", [await pc.getByText("登入電腦", { exact: true }).count(), await pc.getByText("登入方式", { exact: true }).count()], [0, 0]);

// 登出其他裝置
await press(ph, "完成"); await settle(ph, 600);
await ph.getByText("登出其他裝置", { exact: true }).click(); await ph.locator(".dlg-wrap").waitFor(); await shot(ph, "10-phone-out"); await ph.locator(".dlg-wrap button", { hasText: /^登出$/ }).click(); await ph.getByText("其他裝置都登出了").waitFor();
eq("只剩手機這一張", [sess(), kv.has("t:" + sha(PHONE))], [1, true]);
await pc.reload(); await settle(pc, 2500); eq("電腦重新打開就是登出的", await pc.evaluate(() => localStorage.getItem("ms:sync-token") || ""), "");

// 離開登入頁就不再問；手機沒登入；示範
await login(); await press(pc, "返回"); await pc.waitForTimeout(9000); let asks = 0; pc.on("request", (r) => { if (r.url().includes("qr-poll")) asks++; }); await pc.waitForTimeout(5000);
eq("離開登入頁：不再問伺服器", asks, 0);
const no = await start(IPHONE, { w: 390, h: 844, url: "/s?ql=11112222" }); await no.getByText("這裡還沒登入片刻").waitFor(); await settle(no, 400); await shot(no, "11-phone-nologin"); eq("手機沒登入：說明怎麼做、列出代碼", await no.getByText("1111 2222").count(), 1);
await no.locator("#root .btn.primary").click(); await no.locator(".si").waitFor(); eq("手機的登入頁沒有 QR Code", await no.locator(".lq").count(), 0);
const t = await start(WIN, { w: 1280, h: 860, set: { qrTourSeen: 0 } }); await settle(t, 1500); await toLogin(t); await t.locator(".tour").waitFor({ timeout: 8000 }); await t.waitForTimeout(600); await shot(t, "12-pc-tour"); eq("電腦第一次有示範", await t.locator(".tour").count(), 1);
// 管理員的手機：多一個開關，預設關；打開後電腦的管理員權限 12 小時
const SW = "電腦也可以用管理員專區"; eq("一般帳號的手機看不到管理員開關", plain, 0);
kv.set("t:" + sha(PHONE), { uid: "me", at: 1, adm: "boss@example.com" });
await login(); code = await typed(); const am = await start(IPHONE, { inn: true, w: 390, h: 844, url: `/s?ql=${code}` }); await am.locator(".qk-n button").first().waitFor(); await pc.locator(".lq-q b").waitFor();
const tg = am.locator(".item", { hasText: SW }).locator("[role=switch]"); eq("管理員開關預設是關的", await tg.getAttribute("aria-checked"), "false");
await press(am, await num()); await am.getByText(SW).click(); await settle(am, 400); eq("打開了，選好的數字還在", [await tg.getAttribute("aria-checked"), await am.locator(".qk-n .on").count()], ["true", 1]); await shot(am, "13-phone-admin");
await press(am, "登入"); await am.getByText("電腦登入好了").waitFor(); await shot(am, "14-phone-admin-done"); eq("寫明電腦可以用多久", await am.getByText("那台電腦 12 小時內可以用管理員專區").count(), 1);
await pc.getByText("已登入，自動同步中").waitFor({ timeout: 30000 });
eq("電腦有管理員權限、有期限", [...kv.values()].filter((v) => v && v.qr).map((v) => [v.adm, Math.round((v.admTill - v.at) / 60e3)]), [["boss@example.com", 720]]);
await b.close(); console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
