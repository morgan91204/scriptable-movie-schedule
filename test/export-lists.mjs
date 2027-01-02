// 匯出給 Letterboxd 的片單實際點一遍：一份一個檔、順序、影集不放、同名不同年不亂配編號。用法：./build.sh 之後 node test/export-lists.mjs [截圖資料夾]（資料讀正式網站的，帳號和片單是假的）
import fs from "node:fs";
import { launch, demo, open, settle } from "../tools/promo-shots.mjs";
const site = "https://movietimetw.com", root = new URL("../web/site", import.meta.url).pathname, out = process.argv[2];
const b = await launch(), d = await demo(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const F = d.social.listFull.rainday1.films.slice(0, 3), tv = { k: "tv:95717", t: "影集甲", i: "" };
const all = [{ t: "下雨天/看的片", x: "介紹", films: [F[2], tv, F[0], { k: "查無此片甲", t: "查無此片甲", i: "tm999999999" }, { k: F[1].k, t: F[1].t, y: 1931 }] }, { t: "名字很長很長很長很長的一份片單看看會不會換行或被切掉", films: [F[1]] }, { t: "都是影集", films: [tv] }];
for (const w of [390, 320]) for (const scheme of ["light", "dark"]) {
  const bb = { newContext: async (o) => { const c = await b.newContext(o); await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const p = new URL(r.request().url()).pathname; return r.fulfill({ path: root + (p === "/" ? "/index.html" : p) }); }); return c; } };
  const p = await open(bb, d, { site, url: "/", inn: true, set: { textTourSeen: true }, scale: 2, w, h: 844, scheme });
  p.on("pageerror", (e) => ok("沒有錯誤", false, String(e)));
  await p.context().route((u) => u.pathname === "/api/social/lists", (r) => r.fulfill({ json: { ok: true, self: true, max: 30, list: [], all } }));
  await settle(p, 1500);
  await p.locator(".tabbar .tab", { hasText: "個人頁" }).click(); await settle(p, 900); await p.locator("[aria-label=設定],.bar button").last().click(); await settle(p, 900);
  await p.locator("#root .item", { hasText: "匯出我的資料" }).first().click(); await p.getByText("Letterboxd 沒有的").waitFor(); await settle(p, 700);
  const secs = await p.locator(".page").last().innerText(), cut = secs.indexOf("Letterboxd 沒有的");
  ok(`${w} ${scheme}：片單在可以勾選的那一區`, secs.indexOf("片單\n一份一個檔") > 0 && secs.indexOf("片單\n一份一個檔") < cut && !/\n片單\n/.test(secs.slice(cut)), secs);
  if (out) { fs.mkdirSync(out, { recursive: true }); await p.getByText("Letterboxd 沒有的").evaluate((x) => window.scrollTo(0, x.getBoundingClientRect().top + scrollY - 420)); await settle(p, 400); await p.screenshot({ path: `${out}/pick-${w}-${scheme}.png` }); }
  await p.getByText("產生匯出檔", { exact: true }).click(); await p.getByText("片單的檔案").waitFor({ timeout: 30000 }); await settle(p, 700);
  if (out) { await p.getByText("片單的檔案").evaluate((x) => window.scrollTo(0, x.getBoundingClientRect().top + scrollY - 420)); await settle(p, 400); await p.screenshot({ path: `${out}/files-${w}-${scheme}.png` }); }
  const links = p.locator("a.item[download^=movietimetw-list-]"); ok("兩份各一個檔，只有影集的那份沒有", (await links.count()) === 2, await links.count());
  const [dl] = await Promise.all([p.waitForEvent("download"), links.first().click()]);
  const rows = fs.readFileSync(await dl.path(), "utf8").replace(/^\ufeff/, "").trim().split("\r\n");
  ok("檔名沒有斜線", (await links.first().getAttribute("download")) === "movietimetw-list-1-下雨天-看的片.csv", dl.suggestedFilename());
  ok("欄位、順序對，影集不放", rows[0] === "imdbID,tmdbID,Title,Year" && rows.length === 5 && rows[1].startsWith(F[2].i + ",") && rows[2].startsWith(F[0].i + ","), rows);
  ok("只有 TMDB 編號的放 tmdbID；年份對不上的不配編號", rows[3] === ",999999999,查無此片甲," && rows[4].startsWith(",,") && rows[4].endsWith(",1931"), rows);
  await p.context().close();
}
await b.close(); console.log(bad ? `${bad} 項沒過` : "都通過"); process.exit(bad ? 1 : 0);
