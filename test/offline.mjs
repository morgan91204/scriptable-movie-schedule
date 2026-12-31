// 斷線時按送出：顯示中文「連不上網路」，再按一次會成功，而且不會變成兩筆（Chrome 的 Failed to fetch、Safari 的 Load failed；「其實存進去了只是沒收到回應」也測）。
// 先 ./build.sh。執行：node test/offline.mjs [截圖資料夾]。會連網讀正式網站的公開資料；帳號、寫入都是記憶體裡的示範伺服器，不會送到正式網站
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs"; import crypto from "node:crypto";
import { launch, demo, open, settle } from "../tools/promo-shots.mjs";
import { PushHub, handleSocial } from "../web/push.js";
const out = process.argv[2] || ""; if (out) fs.mkdirSync(out, { recursive: true });
let bad = 0; const eq = (n, g, w) => { const ok = JSON.stringify(g) === JSON.stringify(w); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + n + (ok ? "" : `\n    得到 ${JSON.stringify(g)}\n    應該 ${JSON.stringify(w)}`)); };
const site = "https://movietimetw.com", ROOT = new URL("../web/site", import.meta.url).pathname, sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const APP = fs.readFileSync(ROOT + "/app.js", "utf8").replace("async syncStart(){", "async syncStart(){globalThis.__app=this;");
const EN = /failed|fetch|network|load/i, b = await launch(), d = await demo(), T = d.films[0], ME = "0".repeat(64), PAL = "1".repeat(64);
const world = async () => {
  const db = new DatabaseSync(":memory:"), kv = new Map(), votes = new Map(), tags = new Map(); let sent = 0;
  const sql = { exec(q, ...a) { const s = db.prepare(q); const rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows }; } };
  const storage = { sql, get: async (k) => (Array.isArray(k) ? new Map(k.filter((x) => kv.has(x)).map((x) => [x, structuredClone(kv.get(x))])) : structuredClone(kv.get(k))), put: async (k, v) => void (typeof k === "object" ? Object.entries(k).forEach(([x, y]) => kv.set(x, y)) : kv.set(k, structuredClone(v))), delete: async (k) => (Array.isArray(k) ? k : [k]).forEach((x) => kv.delete(x)), getAlarm: async () => null, setAlarm: async () => {}, deleteAlarm: async () => {}, list: async ({ prefix = "" }) => new Map([...kv].filter(([k]) => k.startsWith(prefix))) };
  const hub = new PushHub({ storage, waitUntil() {}, blockConcurrencyWhile: (f) => f() }, {}), env = { PUSH: { idFromName: () => "hub", get: () => hub } };
  kv.set("t:" + sha(ME), { uid: "me", at: 1 }); kv.set("t:" + sha(PAL), { uid: "pal", at: 1 });
  const post = async (op, body) => {
    if (op === "stats") { const m = JSON.parse(body).m, v = votes.get(m) || 0; return { status: 200, body: JSON.stringify({ ok: true, n: v ? 1 : 0, avg: v, mine: v, dist: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((x) => (x === v ? 1 : 0)), tags: {}, myTags: tags.get(m) || [] }) }; }
    if (op === "tags") { const o = JSON.parse(body); tags.set(o.m, o.t); return { status: 200, body: JSON.stringify({ ok: true, n: 1, avg: 9, mine: votes.get(o.m) || 0, dist: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0], tags: {}, myTags: o.t }) }; }
    if (op === "vote") { const o = JSON.parse(body); if (o.s) votes.set(o.m, o.s); else votes.delete(o.m); sent++; return { status: 200, body: JSON.stringify({ ok: true, n: 1, avg: o.s, my: o.s, mine: o.s, dist: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => (v === o.s ? 1 : 0)), tags: {}, myTags: [] }) }; } // 評分存在另一台伺服器：這裡用一張表代替
    const r = await handleSocial(new Request(`${site}/api/social/${op}`, { method: "POST", body }), env, "/api/social/" + op); return { status: r.status, body: await r.text() };
  };
  const as = async (token, op, more) => JSON.parse((await post(op, JSON.stringify({ token, ...more }))).body);
  await as(ME, "profile-set", { name: "小企鵝", pub: true }); await as(PAL, "profile-set", { name: "小美", pub: true });
  return { post, as, votes, tags, sent: () => sent, all: (t) => sql.exec("SELECT * FROM " + t).toArray(), mine: async () => ((await as(ME, "mine", {})).list || []) };
};
/** 一台手機：off = 斷線時的訊息（"" = 正常），lost = 送得到、但收不到回應 */
const phone = async (W, msg) => {
  const errs = [], bb = { newContext: async (x) => { const c = await b.newContext(x), route = c.route.bind(c);
    await route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const js = new URL(r.request().url()).pathname === "/app.js"; return r.fulfill({ body: js ? APP : fs.readFileSync(ROOT + "/index.html"), contentType: js ? "text/javascript" : "text/html" }); });
    await c.addInitScript((msg) => { const f = window.fetch.bind(window); window.fetch = async (u, o) => { const s = String((u && u.url) || u); if (!/\/api\/|\/v2\/|raw\.github/.test(s)) return f(u, o); if (window.__lost) { await f(u, o); throw new TypeError(msg); } if (window.__off) throw new TypeError(msg); return f(u, o); }; }, msg);
    c.route = (m, f) => route(m, async (r) => { const p = new URL(r.request().url()).pathname; if (!p.startsWith("/api/social/") || p.endsWith("/film-streams")) return f(r); const x = await W.post(p.slice(12), r.request().postData()); return r.fulfill({ status: x.status, contentType: "application/json", body: x.body }); });
    return c; } };
  const p = await open(bb, d, { site, scheme: "light", scale: 2, w: 390, inn: true, set: { watch: [], favMovies: [], rateTourSeen: 1 } });
  p.on("pageerror", (e) => errs.push(e.message)); await p.waitForFunction(() => window.__app && window.__app.syncTok, null, { timeout: 30000 }); await p.locator("#root .page").first().waitFor(); await settle(p, 500); p.setDefaultTimeout(9000);
  p.set = (o) => p.evaluate((o) => { window.__off = !!o.off; window.__lost = !!o.lost; }, o); p.run = (f, a) => p.evaluate(([f, a]) => { new Function("app", "a", f)(window.__app, a); if (/^app\.(go|open)|app\.go\(/.test(f)) window.__app.ui.refresh(true); }, [f, a]); // 不是真的點按鈕：自己請畫面換頁
  p.errs = errs; p.said = async (re) => { const l = p.locator(".toast,.hint.why,.cm-saved,.bad", { hasText: re }).first(); await l.waitFor(); return (await l.innerText()).trim(); }; p.shot = (n) => (out ? p.screenshot({ path: `${out}/${n}.png` }) : 0);
  p.noEn = async () => !EN.test(await p.locator("#root").innerText().then(async (t) => t.replace(/[^\n]*(IMDb|TMDB|IMAX)[^\n]*/g, "") + (await p.locator(".toast").allInnerTexts()).join())); return p;
};
const day = (n) => new Date(Date.now() + 8 * 36e5 - n * 864e5).toISOString().slice(0, 10), save = (p) => p.locator(".bar-save").last();
const cases = {
  揪人看建立: async (p, W, N) => {
    await p.run("app.meetDraft={shows:a,note:'',at:Date.now()};app.go(()=>app.meetFormView())", d.shows); const go = p.locator(".mt-go"); await go.waitFor();
    await p.set({ off: 1 }); await go.click(); eq(`${N}：斷線的訊息`, await p.said(/連不上/), "連不上網路"); eq(`${N}：沒有英文`, await p.noEn(), true); await p.shot(N);
    await p.set({}); await go.click(); await p.getByText("刪除這次揪人").first().waitFor(); eq(`${N}：再按一次成功，只有一個揪人`, W.all("meets").length, 1);
  },
  揪人看回覆: async (p, W, N) => {
    const { id } = await W.as(PAL, "meet-put", { shows: d.shows, note: "" }); await p.run("app.go(()=>app.meetView(a))", id); await p.locator(".mt-go").waitFor();
    await p.locator("#root .item.full,#root .item").filter({ hasText: /\d\d:\d\d/ }).first().click(); await p.waitForTimeout(300);
    await p.set({ off: 1 }); await p.locator(".mt-go").click(); eq(`${N}：斷線的訊息`, (await p.said(/連不上/)).replace(/。$/, ""), "連不上網路"); eq(`${N}：沒有英文`, await p.noEn(), true); await p.shot(N);
    await p.set({ lost: 1 }); await p.waitForTimeout(2200); await p.locator(".mt-go").click(); await p.said(/連不上/); await p.waitForTimeout(300); // 其實存進去了，不知道
    await p.set({}); await p.locator(".mt-go").click(); await p.getByText("改回覆", { exact: true }).waitFor(); eq(`${N}：再按一次成功，只有一筆回覆`, (await W.as(PAL, "meet-get", { id })).ans.map((x) => [x.name, x.picks.length]), [["小企鵝", 1]]);
  },
  新增紀錄: async (p, W, N) => {
    await p.run("app.openPost(a.t,{from:'seen',seen:a.d})", { t: T, d: day(2) }); await save(p).waitFor(); await settle(p, 500); await p.locator(".cm-num").nth(7).click(); await p.waitForTimeout(300);
    await p.set({ off: 1 }); await save(p).click(); const s = await p.said(/連不上/); eq(`${N}：斷線的訊息`, [/連不上網路/.test(s), EN.test(s)], [true, false]); await p.shot(N);
    await p.set({ lost: 1 }); await save(p).click(); await p.waitForTimeout(2500); await p.said(/連不上/);
    await p.set({}); await save(p).click(); await p.locator(".toast", { hasText: "已存好" }).waitFor(); const e = await W.mine();
    eq(`${N}：再按一次成功，只有一次觀影`, [e.length, e[0].vn || 1, e[0].seen, [...W.votes.values()]], [1, 1, day(2), [8]]);
  },
  評分: async (p, W, N) => { // 電影頁點分數 → 新增紀錄（分數帶好）→ 選標籤、日期 → 存好回電影頁，卡片收好
    await p.locator("#root").getByText(T, { exact: true }).first().click(); const ask = p.locator(".cm-ask"); await ask.waitFor(); await settle(p, 1200); await ask.locator(".cm-num").nth(8).click();
    await p.locator(".page.rec").waitFor(); await settle(p, 800); eq(`${N}：分數帶好、還沒送出`, [await p.locator(".cm-num.on").innerText(), W.sent()], ["9", 0]);
    await p.locator(".back").last().click(); await p.locator(".dlg").getByText("繼續修改").click(); // 直接返回要先問
    await p.locator(".cm-feel").getByText("催淚", { exact: true }).click(); await p.waitForTimeout(300); await p.locator(".lg-seen").getByText("今天", { exact: true }).click(); await p.waitForTimeout(300);
    await p.set({ off: 1 }); await save(p).click(); const s = await p.said(/連不上/); eq(`${N}：斷線的訊息`, [/連不上網路/.test(s), EN.test(s)], [true, false]); await p.shot(N);
    await p.set({ lost: 1 }); await save(p).click(); await p.waitForTimeout(2500); await p.said(/連不上/);
    await p.set({}); await save(p).click(); await p.locator(".toast", { hasText: "已存好" }).waitFor(); await p.locator(".cm-log").waitFor(); await settle(p, 800);
    const e = await W.mine(); eq(`${N}：只有一次觀影、一個分數、標籤有存`, [e.length, e[0].vn || 1, e[0].seen, [...W.votes.values()], [...W.tags.values()]], [1, 1, day(0), [9], [["tears"]]]);
    eq(`${N}：電影頁收好了`, [await p.locator(".cm-card .cm-num").count(), /9 分・\s*看過/.test(await p.locator(".cm-mine").innerText())], [0, true]); await p.shot(N + "-存好");
  },
  我的紀錄改分數: async (p, W, N) => {
    await p.evaluate(async ([t, d]) => { await window.__app.saveWatch(t, { seen: d, vi: 0 }, "", () => {}); }, [T, day(5)]); await p.run("app.go(()=>app.entryView(a))", T);
    const act = p.locator(".sec-act"); await act.getByText("評分").click(); await p.locator(".cm-num").nth(8).waitFor();
    await p.set({ off: 1 }); await p.locator(".cm-num").nth(8).click(); await p.locator(".bad + .cm-retry").waitFor(); eq(`${N}：斷線的訊息`, [await p.locator(".bad").first().innerText(), await p.locator(".toast").count()], ["沒存成功", 0]); await p.shot(N);
    await p.set({}); await p.locator(".bad + .cm-retry").click(); await p.waitForFunction(() => !document.querySelector(".bad + .cm-retry")); await p.waitForTimeout(400); eq(`${N}：再試一次成功，只有一筆`, [[...W.votes.values()], W.sent()], [[9], 1]);
    await act.getByText("完成").click(); await p.waitForTimeout(400); eq(`${N}：按完成就收起來`, await p.locator(".cm-num").count(), 0); await p.shot(N + "-收好");
  },
  改觀影紀錄: async (p, W, N) => {
    const r = await p.evaluate(async ([t, d]) => { const a = window.__app; return !!(await a.saveWatch(t, { seen: d, vi: 0 }, "", () => {})); }, [T, day(5)]); eq(`${N}：先有一筆`, r, true); const vs = async () => (await W.mine()).map((e) => [e.vn || 1, e.seen, e.loc || ""]);
    await p.run("app.openView(a,0)", T); await save(p).waitFor(); await settle(p, 500);
    await p.locator("#root button", { hasText: /^昨天$/ }).first().click(); await p.waitForTimeout(400);
    if (!(await save(p).getAttribute("class")).includes("off")) eq(`${N}：改了可以存`, true, true); else eq(`${N}：改了可以存`, await p.locator("#root").innerText(), true);
    await p.set({ off: 1 }); await save(p).click(); eq(`${N}：斷線的訊息`, await p.said(/連不上/), "沒存成功（連不上網路），再按一次儲存。"); eq(`${N}：沒有英文`, await p.noEn(), true); await p.shot(N);
    await p.set({ lost: 1 }); await save(p).click(); await p.waitForTimeout(1500); await p.said(/連不上/);
    await p.set({}); await save(p).click(); await p.locator(".toast").first().waitFor(); const n = await vs(); eq(`${N}：再按一次成功，還是一次觀影`, n, [[1, day(1), ""]]);
  },
};
const only = process.env.CASE, jobs = Object.keys(cases).filter((k) => !only || k.includes(only)).flatMap((k) => ["Failed to fetch", "Load failed"].map((m) => async () => {
  const N = `${k}（${m}）`; let p; try { const W = await world(); p = await phone(W, m); await cases[k](p, W, N); eq(`${N}：頁面沒有錯誤`, p.errs, []); } catch (e) { bad++; console.log("✗", N, e.message.split("\n").slice(0, 6).join(" ")); if (p) await p.shot("x-" + N); } finally { if (p) await p.context().close(); }
}));
await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift()); ) await j(); })); // 一次開四台
await b.close(); console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
