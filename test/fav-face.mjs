// 影人的照片：首頁、我的收藏、搜尋結果、影人頁同一張（TMDB 換照片後，收藏時記下的舊照片要跟著換）。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/fav-face.mjs [網址] [截圖資料夾]
import { createRequire } from "node:module";
import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/", out = process.argv[3], b = await chromium.launch();
const pic = fs.readFileSync(new URL("../web/public/icon-192.png", import.meta.url));
let bad = 0;
const ok = (n, v, more) => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
// down：影人資料讀不到幾次之後才好（Infinity = 一直讀不到）；p：TMDB 現在的照片（空的 = 沒有照片）
async function start(st) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); st.asks = 0; st.errs = [];
  await c.addInitScript(() => { if (!localStorage.getItem("movie-schedule:settings")) localStorage.setItem("movie-schedule:settings", JSON.stringify({ installSeen: true, installOff: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, pplTourSeen: 1, testAsk: { n: 2, at: Date.now(), done: true }, favTab: "p", favPeople: [{ id: 31, name: "湯姆漢克斯", img: "/old.jpg", at: 1 }, { id: 32, name: "乙", img: "/same.jpg", at: 2 }] })); });
  await c.route((u) => u.hostname !== "localhost" || u.pathname.startsWith("/api/"), async (r) => {
    const u = new URL(r.request().url());
    if (u.pathname.endsWith("/social/person")) { st.asks++; const id = r.request().postDataJSON().id; if (st.down) return r.fulfill({ status: 502, json: { error: "tmdb failed" } }); return r.fulfill({ json: { ok: true, person: { id, name: "某人", p: id === 31 ? st.p : id > 32 ? "/n" + id + ".jpg" : "/same.jpg", films: [] } } }); }
    if (u.pathname.endsWith("/social/person-find")) return r.fulfill({ json: { ok: true, list: { 周小安: [{ id: 41, name: "周小安" }], 周大安: [{ id: 42, name: "周大安" }], 湯姆: [{ id: 44, name: "湯姆克魯斯" }] }[r.request().postDataJSON().q].map((x) => ({ ...x, p: "/tm-old.jpg", k: "Acting" })) } });
    if (/\/people(-more)?\.json$/.test(u.pathname)) return r.fulfill({ json: { at: 1, f: ["甲|2024"], p: u.pathname.includes("more") ? [] : [[31, "湯姆漢克斯", "Tom Hanks", "/old.jpg", 1], [33, "湯姆哈迪", "Tom Hardy", "/ix-old.jpg", 1]] } });
    if (u.pathname.startsWith("/api/")) return r.fulfill({ json: { ok: true } });
    if (u.hostname === "image.tmdb.org") return r.fulfill({ contentType: "image/png", body: pic });
    return r.abort();
  });
  const g = await c.newPage(); g.on("pageerror", (e) => st.errs.push(e.message)); return g;
}
const srcs = (g, sel) => g.locator(sel).evaluateAll((l) => l.map((i) => i.src.split("/").pop()));
const saved = (g) => g.evaluate(() => JSON.parse(localStorage.getItem("movie-schedule:settings")).favPeople.map((x) => x.img));
{
  const st = { p: "/new.jpg" }, g = await start(st);
  await g.goto(url); await g.locator(".fv-p").first().waitFor(); await g.waitForTimeout(3000);
  const home = await srcs(g, ".fv-p img"); if (out) { fs.mkdirSync(out, { recursive: true }); await g.locator(".fv-p").first().scrollIntoViewIfNeeded(); await g.screenshot({ path: out + "/home.png" }); }
  ok("首頁：沒點進去也換成新照片", home.join() === "new.jpg,same.jpg", home);
  ok("記下來了", (await saved(g)).join() === "/new.jpg,/same.jpg", await saved(g));
  const n = st.asks; await g.reload(); await g.locator(".fv-p").first().waitFor(); await g.waitForTimeout(2000);
  ok("7 天內再打開不重問", n === 2 && st.asks === n, [n, st.asks]);
  // 7 天內 TMDB 又換了：點進影人頁看到新的，返回首頁也是新的
  st.p = "/newer.jpg"; await g.locator(".fv-p").first().click(); await g.locator(".pp-av.big img").waitFor(); await g.waitForTimeout(500);
  const inn = await srcs(g, ".pp-av.big img"); await g.locator("#root .bar .back").last().click(); await g.locator(".fv-p").first().waitFor(); await g.waitForTimeout(800);
  const back = await srcs(g, ".fv-p img"); ok("影人頁、返回後的首頁同一張", inn[0] === "newer.jpg" && back[0] === "newer.jpg", { inn, back });
  await g.locator(".fav-home .hwk-more").click(); await g.locator(".pp-go img").first().waitFor();
  ok("我的收藏也是同一張", (await srcs(g, ".pp-go img"))[0] === "newer.jpg", await srcs(g, ".pp-go img"));
  ok("沒有程式錯誤", !st.errs.length, st.errs); await g.context().close();
}
{ // 搜尋：人名索引裡的照片是舊的
  const st = { p: "/new.jpg" }, g = await start(st), rows = () => srcs(g, ".pp img");
  await g.goto(url); await g.locator(".fv-p").first().waitFor(); await g.waitForTimeout(1500);
  const box = g.locator('input[placeholder^="搜尋電影"]'); let n = st.asks;
  await box.pressSequentially("湯姆", { delay: 80 }); await g.locator(".pp img").first().waitFor(); await g.waitForTimeout(2500);
  let r = await rows(); if (out) await g.screenshot({ path: out + "/search.png" });
  ok("首頁搜尋：兩位都換成新照片", r.join() === "new.jpg,n33.jpg", r); ok("只問還沒問過的那一位", st.asks - n === 1, st.asks - n); ok("搜尋字和游標還在", (await box.inputValue()) === "湯姆" && (await box.evaluate((e) => document.activeElement === e)));
  await g.locator(".pp").nth(1).click(); await g.locator(".pp-av.big img").waitFor(); ok("點進影人頁是同一張", (await srcs(g, ".pp-av.big img"))[0] === "n33.jpg", await srcs(g, ".pp-av.big img"));
  await g.locator("#root .bar .back").last().click(); await box.waitFor(); await box.fill("周小安"); await g.locator(".pp img").first().waitFor(); await g.waitForTimeout(3000);
  r = await rows(); ok("TMDB 找到的也是", r.join() === "n41.jpg", r);
  await box.fill("湯姆"); await g.getByText("到 TMDB 找更多影人").click(); await g.getByText("湯姆克魯斯").waitFor(); await g.waitForTimeout(1200);
  r = await rows(); ok("「找更多影人」那一頁也是", r.join() === "new.jpg,n33.jpg,n44.jpg", r); await g.locator("#root .bar .back").last().click(); await box.waitFor();
  await box.fill(""); await g.locator(".fav-home .hwk-more").click(); await g.locator(".pp-go img").first().waitFor(); st.p = "/x.jpg";
  await g.locator('input[placeholder^="搜尋影人"]').fill("周大安"); await g.waitForTimeout(3500);
  r = await srcs(g, ".pp-go img"); ok("我的收藏裡搜尋也是", r.join() === "n42.jpg", r);
  ok("搜尋：沒有程式錯誤", !st.errs.length, st.errs); await g.context().close();
}
for (const [n, st] of [["影人資料讀不到", { down: true, p: "" }], ["TMDB 沒有照片", { p: "" }]]) {
  const g = await start(st); await g.goto(url); await g.locator(".fv-p").first().waitFor(); await g.waitForTimeout(3000);
  ok(n + "：留著原本那一張", (await srcs(g, ".fv-p img"))[0] === "old.jpg" && (await saved(g))[0] === "/old.jpg", await saved(g));
  ok(n + "：不會一直重問", st.asks <= 3, st.asks); ok(n + "：沒有程式錯誤", !st.errs.length, st.errs); await g.context().close();
}
await b.close(); process.exit(bad ? 1 : 0);
