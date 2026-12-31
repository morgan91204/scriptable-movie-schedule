// 新帳號的空畫面：每一頁只有一顆主色按鈕，按了開得到對的頁面、返回回得來。資料是假的，電影資料讀正式網站的，所以不放進 gate。
// 用法：先 ./build.sh，再 node test/none-pages.mjs
import { launch, demo, open, NONE } from "../tools/promo-shots.mjs";
const site = "https://movietimetw.com", root = new URL("../web/site", import.meta.url).pathname, b = await launch(), d = await demo();
const bb = { newContext: async (o) => { const c = await b.newContext(o); await c.route((u) => u.origin === site && ["/", "/app.js"].includes(u.pathname), (r) => { const p = new URL(r.request().url()).pathname; return r.fulfill({ path: root + (p === "/" ? "/index.html" : p) }); }); return c; } };
const want = { noneSeen: "選一部電影", noneYear: "選一部電影", nonePosts: "選一部電影", noneGifts: "記特典", noneFans: "", noneFol: "搜尋片友", noneWatch: "", noneMeet: "現在有什麼可以看", noneWrap: "選一部電影" };
let bad = 0; const q = Object.entries(NONE), title = (p) => p.locator("#root .bar-title .t").last().innerText();
await Promise.all([1, 2, 3].map(async () => { for (let x; (x = q.shift());) {
  const [n, s] = x, p = await open(bb, s.data(d), { site, inn: true, set: s.set, scale: 1, w: 390, h: 790 }), err = []; p.on("pageerror", (e) => err.push(String(e)));
  try {
    await s.go(p); const btn = p.locator(".btn.primary"), k = await btn.count(), was = await title(p); let to = "";
    if (k) { await btn.click(); await p.waitForTimeout(1500); to = await title(p); await p.locator("#root .back").last().click(); await p.waitForTimeout(900); }
    const ok = !err.length && k === (want[n] ? 1 : 0) && (!want[n] || to === want[n]) && (await title(p)) === was;
    console.log(ok ? "✓" : "✗", n, was, "→", to || "（沒有按鈕）", err.join()); if (!ok) bad++;
  } catch (e) { bad++; console.log("✗", n, String(e).slice(0, 200)); }
  await p.context().close();
} }));
await b.close(); console.log(bad ? `✗ ${bad} 項不對` : "全部正確"); process.exit(bad ? 1 : 0);
