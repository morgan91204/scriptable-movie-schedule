// 收藏影人的照片：首頁、我的收藏、影人頁同一張（TMDB 換照片後，收藏時記下的舊照片要跟著換）。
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
    if (u.pathname.endsWith("/social/person")) { st.asks++; const id = r.request().postDataJSON().id; if (st.down) return r.fulfill({ status: 502, json: { error: "tmdb failed" } }); return r.fulfill({ json: { ok: true, person: { id, name: "某人", p: id === 31 ? st.p : "/same.jpg", films: [] } } }); }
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
for (const [n, st] of [["影人資料讀不到", { down: true, p: "" }], ["TMDB 沒有照片", { p: "" }]]) {
  const g = await start(st); await g.goto(url); await g.locator(".fv-p").first().waitFor(); await g.waitForTimeout(3000);
  ok(n + "：留著原本那一張", (await srcs(g, ".fv-p img"))[0] === "old.jpg" && (await saved(g))[0] === "/old.jpg", await saved(g));
  ok(n + "：不會一直重問", st.asks <= 3, st.asks); ok(n + "：沒有程式錯誤", !st.errs.length, st.errs); await g.context().close();
}
await b.close(); process.exit(bad ? 1 : 0);
