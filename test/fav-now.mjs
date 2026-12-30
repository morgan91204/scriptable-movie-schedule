// 我的收藏 → 電影：下面的「現正上映」不重複列已收藏的、點 ♡ 畫面不跳、片數對得上、全部列得出來；首頁海報片名兩行、影人名字在「・」後換行。
// 用法：./build.sh 之後 node test/fav-now.mjs [截圖資料夾]（資料讀正式網站的，帳號是示範帳號，不會寫進正式網站）。SITE=資料夾 可以換成別的建置來比
import fs from "node:fs";
import { launch, demo, open, settle } from "../tools/promo-shots.mjs";
const site = "https://movietimetw.com", root = process.env.SITE || new URL("../web/site", import.meta.url).pathname, out = process.argv[2];
const b = await launch(), d = await demo(); let bad = 0; if (out) fs.mkdirSync(out, { recursive: true });
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const start = async (w, set = {}, scheme = "light") => {
  const errs = [], bb = { newContext: async (o) => { const c = await b.newContext(o); await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => r.fulfill({ path: root + (new URL(r.request().url()).pathname === "/" ? "/index.html" : "/app.js") })); return c; } };
  const p = await open(bb, d, { site, inn: true, set: { textTourSeen: 1, qrTourSeen: 1, qrPcTourSeen: 1, watchTourSeen: 1, ...set }, scale: 2, w, h: w >= 768 ? 900 : 790, scheme });
  p.on("pageerror", (e) => errs.push(e.message)); p.errs = errs; return p;
};
const shot = (p, n) => (out ? p.screenshot({ path: `${out}/${n}.png` }) : 0);
const secs = (p) => p.evaluate(() => [...document.querySelectorAll("#root .sec")].map((s) => ({ t: s.querySelector(".sec-title")?.textContent || "", rows: [...s.querySelectorAll(".item .title")].map((x) => x.textContent.trim()) })).filter((s) => /^(已收藏|現正上映)/.test(s.t)));
const num = (t) => Number(/（(\d+)）/.exec(t)[1]);

const favs = async (w, scheme) => {
  const T = `${w}-${scheme}`, p = await start(w, {}, scheme);
  await p.locator(".fav-home .hwk-more").waitFor({ timeout: 20000 }); await settle(p, 800);
  await p.locator(".fav-home .hwk-more").click(); await p.locator("#root .sec").nth(1).waitFor(); await settle(p, 2500);
  let [a, n] = await secs(p); await shot(p, "favs-" + T);
  await p.evaluate(() => window.scrollTo(0, [...document.querySelectorAll("#root .sec")][1].getBoundingClientRect().top + scrollY - 150)); await p.waitForTimeout(400); await shot(p, "now-" + T);
  ok(`${T} 沒有被當成「有沒存的內容」（有新版時照樣會換）`, !(await p.locator("[data-hold]").count()));
  ok(`${T} 已收藏的不在下面再列一次`, !n.rows.some((t) => a.rows.includes(t)), n.rows.filter((t) => a.rows.includes(t)));
  // 點 ♡：手指下面的那一列不動，變成 ♥，上面多一列
  const row = p.locator("#root .sec").nth(1).locator(".item", { has: p.locator('.act[aria-label^="收藏"]') }).nth(3), name = await row.locator(".title").innerText();
  await row.scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, 200)); await p.waitForTimeout(400);
  const same = () => p.evaluate((t) => { const s = document.querySelectorAll("#root .sec")[1], r = [...s.querySelectorAll(".item")].find((x) => x.querySelector(".title")?.textContent.trim() === t); return r && { y: Math.round(r.getBoundingClientRect().top), h: r.querySelector(".act")?.getAttribute("aria-label") }; }, name.trim());
  const y0 = await same(); await shot(p, "tap0-" + T);
  await p.evaluate((t) => { window.__ys = []; const f = () => { const s = document.querySelectorAll("#root .sec")[1], r = s && [...s.querySelectorAll(".item")].find((x) => x.querySelector(".title")?.textContent.trim() === t); window.__ys.push(r ? Math.round(r.getBoundingClientRect().top) : null); window.__raf = requestAnimationFrame(f); }; f(); }, name.trim());
  const act = p.locator("#root .sec").nth(1).locator(".item", { hasText: name.trim() }).first().locator(".act");
  await act.click(); await p.waitForTimeout(1500); const y1 = await same(), ys = await p.evaluate(() => { cancelAnimationFrame(window.__raf); return [...new Set(window.__ys)]; });
  await shot(p, "tap1-" + T); [a, n] = await secs(p);
  ok(`${T} 點 ♡：那一列留在原位、變成 ♥`, y1 && Math.abs(y1.y - y0.y) <= 1 && y1.h !== y0.h, { y0, y1 }); ok(`${T} 中間沒有跳過`, ys.every((y) => y !== null && Math.abs(y - y0.y) <= 1), ys);
  ok(`${T} 上面多了這一部`, a.rows.includes(name.trim()) && num(a.t) === a.rows.length, a);
  await act.click(); await p.waitForTimeout(1200); const y2 = await same(); [a] = await secs(p);
  ok(`${T} 再點一次：取消、還是在原位`, y2 && Math.abs(y2.y - y0.y) <= 1 && y2.h === y0.h && !a.rows.includes(name.trim()), { y0, y2 });
  // 滑到底：全部列得出來，片數跟標題一樣
  for (let i = 0; i < 12 && (i < 2 || (await p.locator(".auto-more").count())); i++) { await p.evaluate(() => window.scrollTo(0, 1e6)); await p.waitForTimeout(700); }
  [a, n] = await secs(p); ok(`${T} 標題的片數＝列出來的片數`, num(n.t) === n.rows.length && n.rows.length > 40, [n.t, n.rows.length]);
  // 從「現正上映」點進電影頁、在裡面收藏再返回：停在離開時的地方
  await p.evaluate(() => window.scrollTo(0, 1500)); await p.waitForTimeout(500);
  const film = await p.evaluate(() => { const r = [...document.querySelectorAll("#root .sec")[1].querySelectorAll(".item")].find((x) => x.getBoundingClientRect().top > 150 && /^收藏/.test(x.querySelector(".act").getAttribute("aria-label"))); return r.querySelector(".title").textContent.trim(); });
  const at = () => p.evaluate((t) => { const s = document.querySelectorAll("#root .sec")[1], r = s && [...s.querySelectorAll(".item")].find((x) => x.querySelector(".title")?.textContent.trim() === t); return r && { y: Math.round(r.getBoundingClientRect().top), h: r.querySelector(".act").getAttribute("aria-label") }; }, film);
  const f0 = await at(); await p.locator("#root .sec").nth(1).locator(".item", { hasText: film }).first().locator(".title").click();
  const hb = p.locator("button.fav:not(.watch):not(.share)").last(); await hb.waitFor({ timeout: 20000 }); await settle(p, 1200); await hb.click(); await p.waitForTimeout(600);
  await p.locator("#root .bar .back").last().click(); await p.waitForTimeout(2000); const f1 = await at();
  ok(`${T} 進電影頁收藏再返回：停在原位、變成 ♥`, f1 && Math.abs(f1.y - f0.y) <= 1 && f1.h !== f0.h, { film, f0, f1 });
  // 上面取消收藏：那一列留在原位變成 ♡，可以點回來；重新打開才拿掉
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300); [a, n] = await secs(p);
  const total = num(n.t), before = a.rows, top = p.locator("#root .sec").nth(0).locator(".item").nth(1), lab = () => top.locator(".act").getAttribute("aria-label"), gone = before[1];
  await shot(p, "off0-" + T); await top.locator(".act").click(); await p.waitForTimeout(1200); const l1 = await lab(); [a, n] = await secs(p); await shot(p, "off1-" + T);
  ok(`${T} 上面取消：每一列都沒動、變成 ♡、片數少 1`, a.rows.join() === before.join() && /^收藏/.test(l1) && num(a.t) === before.length - 1 && num(n.t) === total, [before, a, l1]);
  await top.locator(".act").click(); await p.waitForTimeout(1200); [a] = await secs(p); ok(`${T} 再點一次：收藏回來、還是在原位`, a.rows.join() === before.join() && num(a.t) === before.length && /^取消/.test(await lab()), a);
  await top.locator(".act").click(); await p.waitForTimeout(800); await p.locator("#root .bar .back").last().click(); await p.locator(".fav-home .hwk-more").waitFor(); await settle(p, 600); await p.locator(".fav-home .hwk-more").click(); await p.locator("#root .sec").nth(1).waitFor(); await settle(p, 1500); [a, n] = await secs(p);
  ok(`${T} 重新打開：取消的拿掉、這次收藏的只在上面`, !a.rows.includes(gone) && a.rows.includes(film) && !n.rows.includes(film) && num(a.t) === a.rows.length, [gone, film, a]);
  ok(`${T} 沒有橫向捲動、沒有錯誤`, (await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) && !p.errs.length, p.errs); await p.context().close();
};
const F = [[525, "克里斯多福・諾蘭"], [137427, "丹尼・維勒納夫"], [1190668, "提摩西・夏勒梅"], [505710, "千黛亞"], [21684, "奉俊昊"], [223, "阿利安卓・崗札雷・伊納利圖"]].map(([id, name], i) => ({ id, name, at: i + 1 }));
const home = async (w, scheme, z = 1) => {
  const T = `${w}-${scheme}${z > 1 ? "-字" + z : ""}`, p = await start(w, { favTab: "p", favPeople: F, textSize: z }, scheme);
  await p.locator(".fv-p").first().waitFor({ timeout: 20000 }); await settle(p, 2500);
  const r = await p.evaluate(() => {
    const lines = (b) => { const o = [], g = document.createRange(); let y = null; const w = document.createTreeWalker(b, 4); for (let t; (t = w.nextNode()); ) for (let i = 0; i < t.length; i++) { g.setStart(t, i); g.setEnd(t, i + 1); const q = g.getBoundingClientRect(); if (y === null || Math.abs(q.top - y) > 4) { o.push(""); y = q.top; } o[o.length - 1] += t.data[i]; } return o; };
    const n = [...document.querySelectorAll('.hwk .hwk-n')], h = document.querySelector(".fav-home .hwk-t"), g = document.createRange(); g.selectNodeContents(h);
    const tops = [...document.querySelectorAll(".hwk .hwk-p")].map((x) => Math.round(x.getBoundingClientRect().top));
    return { ppl: [...document.querySelectorAll(".fv-p b")].map(lines), dx: document.querySelector(".fv-p .pp-av").getBoundingClientRect().left - g.getBoundingClientRect().left, n: n.length, two: n.filter((x) => x.getBoundingClientRect().height > parseFloat(getComputedStyle(x).fontSize) * 2).length, cut: n.filter((x) => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 2).map((x) => x.textContent), tops: [...new Set(tops)].length };
  });
  console.log(`  ${T} 海報排 ${r.n} 部，兩行 ${r.two} 部，還是截掉 ${r.cut.length} 部：${r.cut.join("、")}`);
  const st = await p.evaluate(() => [...document.querySelectorAll(".fv-p")].map((x) => { const s = x.querySelector("small"), g = document.createRange(); g.selectNodeContents(s); return g.getBoundingClientRect().width - x.getBoundingClientRect().width; }));
  ok(`${T} 影人：下面的狀態不疊到隔壁`, st.every((v) => v <= 4), st);
  ok(`${T} 片長、分級沒被截`, await p.evaluate(() => [...document.querySelectorAll(".hwk .hwk-s")].every((x) => x.scrollWidth <= x.clientWidth + 1)));
  ok(`${T} 片名沒被截（太長的英文場次例外）`, r.cut.every((t) => /WORLD TOUR/.test(t)), r.cut);
  ok(`${T} 影人：在「・」後換行`, r.ppl.slice(0, 3).every((l) => l.length === 2 && /・$/.test(l[0])) && r.ppl.slice(3, 5).every((l) => l.length === 1) && r.ppl[5].length === 3, r.ppl);
  ok(`${T} 影人：第一張照片對齊標題`, Math.abs(r.dx) <= 0.5, r.dx); ok(`${T} 海報上緣對齊、有兩行的片名`, r.tops === 1 && r.two > 0, r);
  await p.evaluate(() => window.scrollTo(0, 170)); await p.waitForTimeout(400); await shot(p, "home-" + T); await p.locator(".fv-p").first().evaluate((e) => e.scrollIntoView({ block: "center" })); await p.waitForTimeout(400); await shot(p, "ppl-" + T);
  await p.context().close();
};
const M = [[390, "light"], [320, "dark"], [1280, "light"]];
await Promise.all([...M.map((x) => ["收藏", favs, x]), ...[...M, [390, "light", 1.5], [320, "light", 1.5], [320, "light", 1.3], [1280, "light", 1.5]].map((x) => ["首頁", home, x])].map(([n, f, x]) => f(...x).catch((e) => ok(`${n} ${x} 沒跑完：${String(e.message).slice(0, 300)}`, false))));
await b.close(); console.log(bad ? bad + " 項不對" : "全部通過"); process.exit(bad ? 1 : 0);
