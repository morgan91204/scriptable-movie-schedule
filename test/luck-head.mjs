// 現正上映清單的標題那一行（旁邊是「幫我挑一部」）：每種排序、寬度、文字倍率，標題只能整段收掉、不能切字；沒有按鈕時寫整句、高度不變。
// 用法：./build.sh 之後 node test/luck-head.mjs [截圖資料夾]。資料讀正式網站的
import { launch, demo, open, settle, tab } from "../tools/promo-shots.mjs";
import fs from "node:fs";
const site = "https://movietimetw.com", root = new URL("../web/site", import.meta.url).pathname, out = process.argv[2]; if (out) fs.mkdirSync(out, { recursive: true });
const b = await launch(), d = await demo(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const head = (p) => p.evaluate(() => {
  const h = document.querySelector(".lk-hd"), t = h.querySelector(".sec-title"), k = t.getBoundingClientRect(), c = t.classList.contains("cut"), B = h.querySelector(".lucky"), sp = [...t.querySelectorAll("span")].map((x) => [x.textContent, x.getBoundingClientRect()]);
  const vis = sp.filter(([, r]) => r.top < k.bottom - 2), g = B && B.getBoundingClientRect();
  return { cut: c, full: t.textContent, see: c ? vis.map((x) => x[0]).join("") : t.textContent, half: vis.some(([, r]) => r.right > k.right + 1), over: !c && t.scrollWidth > t.clientWidth + 1, h: h.offsetHeight, btn: g && [g.left, g.right], tr: vis.length ? Math.max(...vis.map(([, r]) => r.right)) : 0, tabTop: document.querySelector(".tabbar").getBoundingClientRect().top, bot: g && g.bottom, sub: document.querySelector(".bar-title .s").textContent, w: innerWidth };
});
const run = async (w, f) => {
  const T = `${w}×${f}`, bb = { newContext: async (o) => { const c = await b.newContext(o); await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const p = new URL(r.request().url()).pathname; return r.fulfill({ path: root + (p === "/" ? "/index.html" : p), contentType: p === "/" ? "text/html" : "text/javascript" }); }); return c; } };
  const p = await open(bb, d, { site, url: "/", inn: true, set: { textTourSeen: 1, pickNowTourSeen: 1, textSize: f }, scale: 1, w, h: 844, scheme: "light" });
  await tab(p, "電影"); await p.locator(".now-lucky .pf-btn").waitFor(); await settle(p, 800);
  const chips = p.locator(".sortbar .chip"), n = await chips.count(), see = [], base = (await head(p)).h; let good = n >= 6;
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { // 第二次按排序方向：反過來
    const was = i + k ? await p.locator(".bar-title .s").innerText() : ""; if (k) await p.locator(".sortbar .dir").click(); else await chips.nth(i).click(); await p.waitForFunction((x) => { const t = document.querySelector(".bar-title .s").textContent; return t !== x; }, was, { timeout: 5000 }).catch(() => 0); await p.waitForTimeout(150);
    const h = await head(p); see.push(h.see); if (out && f === 1 && !k && i < 3) await p.screenshot({ path: `${out}/sort${i}-${w}.png` });
    if (!h.cut || h.half || !h.see || h.see === "上映中" || h.tr > h.btn[0] || h.btn[1] > h.w || h.h !== base) { good = false; console.log("  ", T, h); }
    if (k) { await p.locator(".sortbar .dir").click(); await p.waitForTimeout(300); }
  }
  ok(`${T}：${n} 種排序正反向，標題沒有切字、沒有只剩「上映中」`, good, see); console.log("  ", [...new Set(see)].join(" / "));
  await chips.nth(0).click(); await p.waitForTimeout(350);
  await p.locator(".content input").first().fill("沙丘"); await p.waitForTimeout(1200); const s = await head(p);
  ok(`${T}：搜尋中沒有按鈕、寫整句`, !s.btn && !s.cut && !s.over, s); if (f === 1 && w > 320) ok(`${T}：搜尋中那一行一樣高，清單不會跳`, s.h === base, [base, s.h]);
  await p.locator(".content input").first().fill(""); await p.waitForTimeout(1000);
  for (const [name, v] of [["出品國別", "美國"], ["發行商", null]]) {
    await p.locator(".fp", { hasText: name }).first().click(); await p.waitForTimeout(700);
    if (out && w === 320 && f === 1) await p.screenshot({ path: `${out}/pick-${name}.png` });
    const it = p.locator("#root .group .item"); await (v ? it.filter({ hasText: v }).first() : it.nth(1)).click(); await p.waitForTimeout(400); // 發行商：「全部」下面第一家
    await p.locator(".back").last().click(); await p.locator(".lk-hd").waitFor(); await p.waitForTimeout(400);
  }
  const x = await head(p); ok(`${T}：篩了國別、發行商，整句都看得到`, !x.btn && !x.cut && !x.over && x.full.split("｜").length === 4, x); console.log("  ", x.full);
  if (out) await p.screenshot({ path: `${out}/filter-${w}-${f}.png` });
  await p.context().close();
};
const jobs = [[320, 1], [375, 1], [390, 1], [320, 1.5], [390, 1.5]];
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) { const j = jobs.shift(); await run(...j).catch((e) => ok(j.join("×"), false, String(e).slice(0, 300))); } }));
await b.close(); console.log(bad ? `${bad} 項沒過` : "全部通過"); process.exit(bad ? 1 : 0);
