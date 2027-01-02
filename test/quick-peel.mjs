// 快速紀錄（沉浸頁）在 iPhone App 往右滑返回：看得到上一頁、暗色跟著內容走；狀態列的字進出會換。用法：DECK=選片檔 node test/quick-peel.mjs [截圖資料夾]
import fs from "node:fs";
import { launch, demo, open, QUICK } from "../tools/promo-shots.mjs";
const site = "https://movietimetw.com", root = new URL("../web/site", import.meta.url).pathname, b = await launch(), d = await demo(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const bb = { newContext: async (o) => { const c = await b.newContext({ ...o, hasTouch: true }); await c.addInitScript(() => { window.__bars = []; window.__API_BASE = "https://movietimetw.com"; window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", Plugins: { SystemBars: { setStyle: async (x) => { window.__bars.push(x.style); } } } }; });
  await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const p = new URL(r.request().url()).pathname; return r.fulfill({ body: fs.readFileSync(root + (p === "/" ? "/index.html" : p), "utf8").replace(/PEEL=!![^;]*;/, "PEEL=true;").replace(/[\w$]+=!!globalThis\.__shell&&!globalThis\.__droid/g, (x) => x.split("=")[0] + "=true") /* 當成在 iPhone App 裡 */, contentType: p === "/" ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8" }); }); return c; } };
const one = async (k) => {
  const S = QUICK[k], p = await open(bb, S.data ? S.data(d) : d, { site, url: "/", inn: S.inn, set: { ...(S.set || {}), textTourSeen: 1 }, scheme: "light", scale: 1, w: 390, h: 790 }); await S.go(p, d);
  const cdp = await p.context().newCDPSession(p), t = (type, x) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: 740 }] });
  ok(k + " 狀態列變白字", (await p.evaluate(() => window.__bars.at(-1))) === "DARK");
  await t("touchStart", 6); for (let x = 6; x < 200; x += 12) { await t("touchMove", x); await p.waitForTimeout(16); }
  const s = await p.evaluate(() => ({ under: !!document.querySelector(".under"), page: getComputedStyle(document.querySelector("#root .page")).backgroundColor, c: getComputedStyle(document.querySelector("#root .page>.content")).backgroundColor, x: document.querySelector("#root .content").getBoundingClientRect().left }));
  if (k === "qkStart") ok(k + " 滑到一半：下面露出上一頁、內容還是暗的", s.under && s.x > 150 && s.page === "rgba(0, 0, 0, 0)" && s.c === "rgb(13, 13, 16)", s);
  else ok(k + " 要先送紀錄：不露出上一頁", !s.under && s.page === "rgb(13, 13, 16)", s);
  if (process.argv[2]) await p.screenshot({ path: `${process.argv[2]}/peel-${k}.png` });
  await t("touchMove", 380); await t("touchEnd", 380); await p.waitForTimeout(4200);
  ok(k + " 放開後回上一頁、狀態列換回來", !(await p.locator(".qd-pg,.qd-st").count()) && (await p.evaluate(() => window.__bars.at(-1))) === "DEFAULT", await p.evaluate(() => window.__bars)); await p.context().close();
};
await Promise.all(["qkStart", "qkDeck"].map(one)); await b.close(); process.exit(bad ? 1 : 0);
