// 兩台裝置輪流改收藏、待看、設定，中間斷線、關掉重開（真的開兩個瀏覽器，伺服器用記憶體裡的那一份）。先 ./build.sh。執行：node test/sync-two.mjs [截圖資料夾]
// 會連網讀正式網站的公開資料；帳號是示範帳號，登入和同步都不會送到正式網站。合併規則的細項在 test/sync-join.mjs
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs"; import crypto from "node:crypto";
import { launch, demo, open } from "../tools/promo-shots.mjs";
import { PushHub, handleSync } from "../web/push.js";
const out = process.argv[2] || ""; if (out) fs.mkdirSync(out, { recursive: true });
let bad = 0; const eq = (n, g, w) => { const ok = JSON.stringify(g) === JSON.stringify(w); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + n + (ok ? "" : `\n    得到 ${JSON.stringify(g)}\n    應該 ${JSON.stringify(w)}`)); };
const site = "https://movietimetw.com", ROOT = new URL("../web/site", import.meta.url).pathname, sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const APP = fs.readFileSync(ROOT + "/app.js", "utf8").replace("async syncStart(){", "async syncStart(){globalThis.__app=this;"); // 測試要直接呼叫按鈕背後的函式
if (!APP.includes("globalThis.__app=this")) throw new Error("app.js 裡找不到 syncStart");
const b = await launch(), d = await demo();
const world = () => {
  const db = new DatabaseSync(":memory:"), kv = new Map();
  const storage = {
    sql: { exec(q, ...a) { const s = db.prepare(q); const rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows }; } },
    get: async (k) => (Array.isArray(k) ? new Map(k.filter((x) => kv.has(x)).map((x) => [x, structuredClone(kv.get(x))])) : structuredClone(kv.get(k))),
    put: async (k, v) => void (typeof k === "object" ? Object.entries(k).forEach(([x, y]) => kv.set(x, y)) : kv.set(k, structuredClone(v))),
    delete: async (k) => (Array.isArray(k) ? k : [k]).forEach((x) => kv.delete(x)), getAlarm: async () => null, setAlarm: async () => {}, deleteAlarm: async () => {},
    list: async ({ prefix = "" }) => new Map([...kv].filter(([k]) => k.startsWith(prefix))),
  };
  const hub = new PushHub({ storage, waitUntil() {}, blockConcurrencyWhile: (f) => f() }, {});
  kv.set("t:" + sha("0".repeat(64)), { uid: "me", at: 1 });
  kv.set("u:me", { at: 1000, data: { favorites: ["vscinemas-xinyi"], favMovies: [{ key: "原有", title: "原有", at: 500 }], watch: [{ key: "原待看", title: "原待看", at: 500 }], favIssuers: ["原有影業"], favPeople: [{ id: 99, name: "原有影人", at: 500 }], ads: 10 } });
  return { kv, env: { PUSH: { idFromName: () => "hub", get: () => hub } }, data: () => kv.get("u:me").data };
};
/** 一台裝置：down = 斷線、lost = 送得到但收不到回應 */
const device = async (W) => {
  const D = { down: false, lost: false, puts: 0, errs: [] };
  const bb = { newContext: async (x) => { const c = await b.newContext(x), route = c.route.bind(c);
    await route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const js = new URL(r.request().url()).pathname === "/app.js"; return r.fulfill({ body: js ? APP : fs.readFileSync(ROOT + "/index.html"), contentType: js ? "text/javascript" : "text/html" }); });
    c.route = (m, f) => route(m, async (r) => { const p = new URL(r.request().url()).pathname; if (!p.startsWith("/api/sync/")) return f(r); if (D.down) return r.abort(); if (p.endsWith("/put")) D.puts++;
      const x = await handleSync(new Request(site + p, { method: "POST", body: r.request().postData() }), W.env, p), body = await x.text(); if (D.lost) return r.abort(); return r.fulfill({ status: x.status, contentType: "application/json", body }).catch(() => undefined); });
    return c; } };
  D.p = await open(bb, d, { site, scheme: "light", scale: 2, inn: true, set: { favorites: ["vscinemas-xinyi"], favMovies: [], watch: [], favIssuers: [], favPeople: [], ads: 10 } });
  D.p.on("pageerror", (e) => D.errs.push(e.message));
  D.up = async () => { await D.p.waitForFunction(() => window.__app && window.__app.syncTok && !window.__app.syncJob, null, { timeout: 30000 }); await D.p.locator("#root .page").first().waitFor(); };
  D.reopen = async () => { await D.p.reload(); await D.up(); };
  D.do = (f, a) => D.p.evaluate(([f, a]) => new Function("app", "a", f)(window.__app, a), [f, a]);
  D.sync = async () => { await D.p.waitForTimeout(1500); await D.p.waitForFunction(() => !window.__app.syncJob && !window.__app.syncTimer); };
  D.has = () => D.do("const s=app.settings;return {m:s.favMovies.map(f=>f.title).sort(),w:s.watch.map(f=>f.title).sort(),c:s.favorites.slice().sort(),i:s.favIssuers.slice().sort(),p:s.favPeople.map(x=>x.id).sort()}");
  D.dirty = () => D.do("return app.syncDirty()");
  await D.up(); return D;
};
// 五種收藏各按一次，按完一個再按下一個（認片索引還沒讀好時，App 不收第二下；電影、待看、影城、影人是按鈕背後的函式；發行商從收藏發行商頁那一列的寫法）
const tap = (D, n) => D.do(`return (async()=>{await app.favOf({title:a.t}).onTap();await app.watchOf({title:"看"+a.t}).onTap();app.toggleFav({id:"c-"+a.t});app.toggleFavPerson({id:a.n,name:"影人"+a.n});const s=app.settings,l=s.favIssuers||[],x=a.t+"影業";s.favIssuers=l.includes(x)?l.filter(z=>z!==x):[...l,x];app.toggleFav({id:"tmp"});app.toggleFav({id:"tmp"});})()`, { t: n, n: n.charCodeAt(0) });
const all = (...n) => ({ m: ["原有", ...n].sort(), w: ["原待看", ...n.map((x) => "看" + x)].sort(), c: ["vscinemas-xinyi", ...n.map((x) => "c-" + x)].sort(), i: ["原有影業", ...n.map((x) => x + "影業")].sort(), p: [99, ...n.map((x) => x.charCodeAt(0))].sort() });
const srv = (W) => { const s = W.data(); return { m: s.favMovies.map((f) => f.title).sort(), w: s.watch.map((f) => f.title).sort(), c: s.favorites.slice().sort(), i: s.favIssuers.slice().sort(), p: s.favPeople.map((x) => x.id).sort() }; };
const pair = async () => { const W = world(); const [A, B] = await Promise.all([device(W), device(W)]); return { W, A, B }; };
const end = async (n, ...l) => { for (const D of l) { eq(`${n}：頁面沒有錯誤`, D.errs, []); await D.p.context().close(); } };

const cases = {
  a: async () => {
    const { W, A, B } = await pair();
    eq("(a) 第一次打開：帳號裡的帶過來，沒有要上傳的", [await A.has(), await A.dirty()], [all(), false]);
    await tap(B, "乙"); await B.sync(); await tap(A, "甲"); await A.sync();
    eq("(a) 甲一直開著、乙收藏、甲再收藏：帳號裡兩個都在", srv(W), all("甲", "乙"));
    eq("(a) 甲這台也有兩個", await A.has(), all("甲", "乙"));
    await B.reopen(); eq("(a) 乙重開：兩個都在", await B.has(), all("甲", "乙"));
    // 單一設定：各改各的都留；兩台都改留晚改的
    await A.do("app.settings.ads=15;app.settings.notify={open:false};app.toggleFav({id:'x1'});"); await A.sync(); await B.do("app.settings.maps='google';app.toggleFav({id:'x2'});"); await B.sync();
    eq("(a) 甲改片前預留、乙改地圖：兩個都留", [W.data().ads, W.data().maps, W.data().favorites.filter((x) => /^x/.test(x)).sort()], [15, "google", ["x1", "x2"]]);
    const n = A.puts; await A.do("app.settings.seenLog='x';app.toggleFav({id:'t'});app.toggleFav({id:'t'});"); await A.sync(); eq("(a) 存了跟同步無關的設定：不上傳", A.puts, n);
    await end("(a)", A, B);
  },
  b: async () => {
    const { W, A, B } = await pair();
    A.down = true; await tap(A, "甲"); await A.do("app.settings.ads=15;app.toggleFav({id:'t'});app.toggleFav({id:'t'});"); await A.sync(); eq("(b) 斷線：記得有還沒上傳的", await A.dirty(), true);
    await tap(B, "乙"); await B.do("app.settings.ads=20;app.toggleFav({id:'t'});app.toggleFav({id:'t'});"); await B.sync();
    await A.reopen(); eq("(b) 斷線時重開：這台的還在、還是沒上傳", [(await A.has()).m, await A.dirty()], [all("甲").m, true]);
    A.down = false; await A.reopen();
    eq("(b) 恢復後重開：兩個都在", [await A.has(), srv(W), await A.dirty()], [all("甲", "乙"), all("甲", "乙"), false]);
    eq("(b) 片前預留：甲先改、乙後改，甲雖然晚上傳，留乙的", [W.data().ads, await A.do("return app.settings.ads")], [20, 20]);
    // 恢復連線、回到畫面：不用重開
    A.down = true; await tap(A, "丙"); await A.sync(); A.down = false; await A.p.evaluate(() => window.dispatchEvent(new Event("online"))); await A.sync(); eq("(b) 恢復連線：自動補傳", srv(W), all("甲", "乙", "丙"));
    A.down = true; await tap(A, "丁"); await A.sync(); A.down = false; await A.p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await A.sync(); eq("(b) 回到畫面：自動補傳", srv(W), all("甲", "乙", "丙", "丁"));
    await end("(b)", A, B);
  },
  c: async () => {
    const { W, A, B } = await pair();
    A.down = true; await tap(A, "甲"); await A.p.goto("about:blank"); eq("(c) 收藏後馬上離開：還沒傳到", srv(W), all());
    A.down = false; await A.p.goto(site + "/"); await A.up(); eq("(c) 再打開：補傳了", [srv(W), await A.dirty()], [all("甲"), false]);
    // 傳到了但沒收到回應，接著取消
    A.lost = true; await tap(A, "乙"); await A.sync(); eq("(c) 其實傳到了、這台不知道", [srv(W), await A.dirty()], [all("甲", "乙"), true]);
    await tap(B, "丙"); await B.sync(); A.lost = false; await tap(A, "乙"); await A.sync(); eq("(c) 接著取消：不會跑回來，別台加的也在", [srv(W), await A.has()], [all("甲", "丙"), all("甲", "丙")]);
    await end("(c)", A, B);
  },
  d: async () => {
    const { W, A, B } = await pair();
    await tap(A, "甲"); await A.sync(); await B.reopen(); eq("(d) 乙也有甲收藏的", await B.has(), all("甲"));
    await tap(A, "甲"); await A.sync(); await B.reopen(); eq("(d) 甲取消，乙重開：沒有跑回來", [await B.has(), srv(W)], [all(), all()]);
    await tap(A, "丁"); await A.sync(); await B.reopen(); await tap(A, "丁"); await A.sync(); await tap(B, "乙"); await B.sync(); eq("(d) 甲取消，乙沒重開直接收藏別的：也沒有跑回來", [await B.has(), srv(W)], [all("乙"), all("乙")]);
    // 換版前就登入的裝置：沒有上次同步的內容
    await A.reopen(); await A.do("localStorage.removeItem('ms:sync-base')"); await tap(B, "乙"); await B.sync(); await A.p.evaluate(() => { window.__app.syncKeep = () => {}; }); await A.p.reload(); await A.up(); eq("(d) 剛換成這一版的裝置：別台取消的不跑回來", [await A.has(), srv(W)], [all(), all()]);
    if (out) await A.p.screenshot({ path: out + "/home.png" });
    // 登出：上次同步的內容不留在這台
    await A.do("return app.sync().logout()"); eq("(d) 登出：這台不留同步的紀錄", await A.p.evaluate(() => [localStorage.getItem("ms:sync-base"), localStorage.getItem("ms:sync-at"), localStorage.getItem("ms:sync-token")]), [null, null, null]);
    await A.do("app.toggleFav({id:'z'})"); await A.sync(); eq("(d) 登出後的收藏不上傳", W.data().favorites, ["vscinemas-xinyi"]);
    await end("(d)", A, B);
  },
};
const only = process.env.CASE; await Promise.all(Object.keys(cases).filter((k) => !only || only.includes(k)).map((k) => cases[k]().catch((e) => { bad++; console.log("✗", k, e.message.split("\n").slice(0, 4).join(" ")); })));
await b.close(); console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
