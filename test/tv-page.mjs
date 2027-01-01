// 影集實際點一遍：看過總覽只算電影、分享貼文不露出鍵、分享連結、換新版後回到影集、搜尋沒找完不寫找不到、季可以拿掉、匯出。用法：./build.sh 之後 node test/tv-page.mjs（帳號和紀錄是假的，影集資料讀正式網站的）
import fs from "node:fs";
import { launch, demo, open, settle, tab } from "../tools/promo-shots.mjs";
const site = "https://movietimetw.com", root = new URL("../web/site", import.meta.url).pathname, K = "tv:93405";
const appJs = fs.readFileSync(root + "/app.js", "utf8").replace(/await new ([\w$]+)(\(\))?\.run\(\)/, "await (globalThis.__app = new $1()).run()"); // 測試要直接叫 App 的函式
const b = await launch(), d0 = await demo(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more).slice(0, 400)); };
const d = { ...d0, social: structuredClone(d0.social) };
const show = { k: K, title: "魷魚遊戲", fid: "", s: 9, x: "最後一集看到凌晨三點", sp: 0, seen: "2026-12-30", at: Date.now(), pn: 1, vs: [{ seen: "2026-12-30", loc: "s|Netflix", sn: 2, w: [] }] };
const films = d.social.mine.list; d.social.mine = { ...d.social.mine, list: [show, ...films] }; d.social.list = { entries: [show] };
if (d.social.me.counts) d.social.me.counts.tv = 1;
const start = async (url, { set = {}, tv = null } = {}) => {
  const sent = [], bb = { newContext: async (o) => { const c = await b.newContext(o); await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const p = new URL(r.request().url()).pathname; return p === "/" ? r.fulfill({ path: root + "/index.html" }) : r.fulfill({ contentType: "text/javascript", body: appJs }); });
    await c.addInitScript(() => { window.__shared = []; navigator.share = async (x) => { window.__shared.push(x); }; navigator.canShare = () => false; }); return c; } };
  const p = await open(bb, d, { site, url, inn: true, set: { tvTourSeen: 1, ...set }, scale: 1, w: 390, h: 790, scheme: "light" });
  if (tv) await p.context().route((u) => u.pathname === "/api/social/tv-find", tv);
  await p.context().route((u) => u.pathname === "/api/social/entry", (r) => { const x = JSON.parse(r.request().postData()); sent.push(x); return r.fulfill({ json: { ok: true, entry: { ...show, vs: [{ ...show.vs[0], sn: x.sn ?? 2 }] } } }); });
  p.sent = sent; p.on("pageerror", (e) => ok("沒有錯誤", false, String(e))); return p;
};
const body = (p) => p.locator("#root").innerText(), runs = [];
const run = (n, f) => runs.push(f().catch((e) => ok(n, false, String(e))));
run("分享貼文", async () => {
  const p = await start(`/?tv=93405&n=1`); await p.locator(".page").first().waitFor(); await settle(p, 2500);
  const t = await body(p); ok("影集貼文的分享連結開得到、不露出鍵", t.includes("魷魚遊戲") && !/tv:\d/.test(t) && !t.includes("找不到"), t);
  const r = await p.evaluate(() => { const a = globalThis.__app; return a ? [a.noteLink("tv:93405", { id: 5, by: { name: "小美" }, x: "好看", s: 9 }), ""] : null; });
  if (r) ok("貼文連結用影集編號", r[0] === "https://movietimetw.com/s?tv=93405&n=1&pu=%E5%B0%8F%E7%BE%8E&ni=5", r);
  await p.context().close();
});
run("搜尋", async () => {
  const p = await start("/", { tv: async (r) => { await new Promise((k) => setTimeout(k, 3500)); return r.fulfill({ status: 500, json: { error: "x" } }); } });
  await p.locator("#root .item").first().waitFor(); await settle(p, 1500); await p.locator("#root input.field").first().fill("qzxvwk"); await p.waitForTimeout(3200);
  const a = await body(p); ok("影集還在查：不寫找不到", !a.includes("找不到相符") && /正在找/.test(a), a);
  await p.getByText("影集暫時搜尋不到").waitFor({ timeout: 12000 }); ok("影集查不到資料：寫明、可以重試", (await p.getByText("重試", { exact: true }).count()) === 1);
  await p.context().close();
});
run("季", async () => {
  const p = await start("/?tv=93405"); await p.locator(".cm-card .cm-log").first().waitFor(); await settle(p, 1500);
  await p.locator(".cm-card .cm-log").first().click(); await p.locator(".page.rec").waitFor(); await settle(p, 1500);
  const same = p.locator(".page.rec"); await same.locator(".lg-seen").getByText("選日期").waitFor(); await same.locator("[name=pd]").fill("2026-12-30"); await p.waitForTimeout(700);
  const two = same.getByRole("button", { name: "第 2 季", exact: true }); ok("補在同一天：原本的季亮著", (await two.getAttribute("aria-pressed")) === "true", await same.innerText());
  await two.click(); await p.waitForTimeout(500); ok("再點一次拿掉", (await same.getByRole("button", { name: "第 2 季", exact: true }).getAttribute("aria-pressed")) === "false");
  await p.locator(".bar-save").last().click(); await p.waitForTimeout(1500); ok("送出拿掉的季", p.sent.length && p.sent[0].sn === 0, p.sent);
  await p.context().close();
});
run("匯出、總覽", async () => {
  const p = await start("/", { set: { watchShows: [{ id: 95717, t: "想見你", at: 1 }] } }); await tab(p, "個人頁"); await settle(p, 1200);
  const a = await body(p), w = /待看清單\s*(\d+) 部/.exec(a), n = d.watch.length; ok("待看清單的部數含影集", w && Number(w[1]) > 1, [w && w[1], n]);
  const q = async (kind) => p.evaluate(async (kind) => { const a = globalThis.__app; if (!a) return null; a.expKind = kind; await a.exportBuild(); return a.exp.csv; }, kind);
  const lbx = await q("lbx"), all = await q("all");
  if (lbx !== null) { ok("Letterboxd 檔沒有影集", !lbx.includes("魷魚遊戲") && !/tv:/.test(lbx), lbx); ok("完整備份有影集的紀錄、季、待看", all.includes("魷魚遊戲") && all.includes("看完第 2 季") && /待看,想見你/.test(all) && !/tv:/.test(all), all.slice(-600)); 
    const o = await p.evaluate(async () => { const a = globalThis.__app; return [(await a.myFilms()).length, (await a.myDiary()).length]; }); ok("只算電影的那一份沒有影集", o[1] - o[0] === 1, o); }
  else ok("拿得到 App", false);
  await p.context().close();
});
run("回到影集頁籤", async () => {
  const p = await start("/"); await p.locator("#root .item").first().waitFor(); await settle(p, 800);
  const t = await p.evaluate(async () => { const a = globalThis.__app; if (!a) return null; await a.openBack("shows|tv=95717"); return [a.tab, a.stack.length]; }); ok("換新版後開回影集頁籤", t && t[0] === "shows" && t[1] === 2, t); await p.context().close();
});
await Promise.all(runs); await b.close(); console.log(bad ? bad + " 項不對" : "全部通過"); process.exit(bad ? 1 : 0);
