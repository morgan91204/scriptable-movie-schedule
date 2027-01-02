// 現正上映的三排（分類／搜尋＋篩選／排序＋方向＋幫我挑一部）：各種寬度、文字倍率放得下；排序、篩選面板、選單頁的搜尋、返回和完成；歷年電影的「更多篩選」同一張面板。
// 用法：./build.sh 之後 node test/now-head.mjs [截圖資料夾]。資料讀正式網站的
import { launch, demo, open, settle, tab } from "../tools/promo-shots.mjs";
import fs from "node:fs";
const site = "https://movietimetw.com", root = new URL("../web/site", import.meta.url).pathname, out = process.argv[2]; if (out) fs.mkdirSync(out, { recursive: true });
const b = await launch(), d = await demo(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const start = async (w, f = 1) => {
  const bb = { newContext: async (o) => { const c = await b.newContext(o); await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const p = new URL(r.request().url()).pathname; return r.fulfill({ path: root + (p === "/" ? "/index.html" : p), contentType: p === "/" ? "text/html" : "text/javascript" }); }); return c; } };
  const p = await open(bb, d, { site, url: "/", inn: true, set: { textTourSeen: 1, textSize: f }, scale: 1, w, h: 844, scheme: "light" });
  p.on("pageerror", (e) => ok("沒有程式錯誤", false, e.message)); await tab(p, "電影"); await p.locator(".now-lucky .pf-btn").waitFor(); await settle(p, 800); return p;
};
const sub = (p) => p.locator(".bar-title .s").last().innerText(), num = (t) => Number((/(\d+) 部/.exec(t) || [])[1]), sheet = (p) => p.locator(".sh:not(.out)").last();
const until = (p, f, a) => p.waitForFunction(f, a, { timeout: 8000 }).then(() => true, () => false);
const gone = (p) => p.locator(".sh").waitFor({ state: "detached", timeout: 5000 });
const fits = (p) => p.evaluate(() => { const w = innerWidth, l = [...document.querySelectorAll(".srow>*,.ord>*,.ord button,.ord span")].filter((e) => { const r = e.getBoundingClientRect(), k = (e.closest("button") || e).getBoundingClientRect(); return r.left < 0 || r.right > w + 1 || r.right > k.right + 1 || (e.tagName === "SPAN" && !e.children.length && r.height > parseFloat(getComputedStyle(e).fontSize) * 2.2); }).map((e) => e.className); const o = document.querySelector(".ord .srt").getBoundingClientRect(), g = document.querySelector(".ord-r"), q = g && g.getBoundingClientRect(); return { l, two: !!q && q.top > o.bottom - 4, side: document.documentElement.scrollWidth > w }; });
const sizes = async (w, f) => {
  const T = `${w}×${f}`, p = await start(w, f), see = []; let good = true;
  for (let i = 0; i < 7; i++) {
    await p.locator(".ord .srt").click(); const rows = sheet(p).locator("button.fs-row[aria-pressed]"); await rows.first().waitFor(); if (!i) ok(`${T}：七種排序一次列完`, (await rows.count()) === 7, await rows.allInnerTexts());
    const name = (await rows.nth(i).innerText()).trim(); await rows.nth(i).click(); await p.waitForTimeout(250); if (name === "評分") await sheet(p).locator(".sh-r").click(); await gone(p); await p.waitForTimeout(150);
    const now = (await p.locator(".ord .srt").innerText()).trim(), x = await fits(p); see.push(now); if (x.l.length || x.side || (now !== name && !(name === "評分" && now === "IMDb 評分")) || (f === 1 && w >= 375 && x.two)) { good = false; console.log("  ", T, name, now, x); }
  }
  ok(`${T}：每種排序名稱都完整、放得下`, good, see); if (out) await p.screenshot({ path: `${out}/${w}-${f}.png` });
  await p.locator(".srow .flt").click(); await sheet(p).locator(".fg").first().waitFor(); await p.waitForTimeout(500);
  const wide = await sheet(p).evaluate((s) => [...s.querySelectorAll("*")].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length); ok(`${T}：篩選面板沒有超出畫面`, !wide, wide); if (out) await sheet(p).screenshot({ path: `${out}/${w}-${f}-sheet.png` });
  await p.context().close();
};
const use = async () => {
  const p = await start(390), all = num(await sub(p)); ok("最上面只寫幾部", /^上映中 \d+ 部$/.test(await sub(p)), await sub(p));
  await p.locator(".srow .flt").click(); const s = sheet(p); await s.locator(".fg").first().waitFor();
  const cell = (t) => s.locator(".fs-c", { hasText: t }).first(), has = async (t) => num(await cell(t).innerText());
  const a = await has("動畫"); await cell("動畫").click(); ok("選動畫：剩下的部數跟格子寫的一樣", await until(p, (n) => (document.querySelector(".sh-hd b") || {}).textContent === `篩選｜${n} 部`, a), [a, await s.locator(".sh-hd b").innerText()]);
  const j = await has("日本"); await cell("日本").click(); ok("再選日本：也一樣", await until(p, (n) => document.querySelector(".sh-hd b").textContent === `篩選｜${n} 部`, j), [j, await s.locator(".sh-hd b").innerText()]);
  ok("0 部的不能點", await s.locator(".fs-c:disabled").evaluateAll((l) => l.every((e) => /^.*\n?0 部$/s.test(e.innerText)) && l.length > 0));
  // 面板裡不放搜尋欄，發行商在「全部 N 個」那一頁搜尋
  ok("面板裡沒有搜尋欄", !(await s.locator("input").count()));
  await s.locator(".fg-h button").last().click(); await p.locator(".bar-save").waitFor(); const q = p.locator("#root .content .field").last(); await q.click(); await q.pressSequentially("影", { delay: 60 }); await p.waitForTimeout(700);
  const hits = await p.locator("#root .group").last().locator(".item").allInnerTexts(); ok("選單頁搜尋發行商：列出符合的", hits.length > 0 && hits.every((t) => t.includes("影")), hits); if (out) await p.screenshot({ path: `${out}/all.png` });
  await p.locator("#root .back").last().click(); await p.locator(".sh .fg").first().waitFor();
  // 選單頁：返回回到面板、完成回清單
  await s.locator(".fg-h button").last().click(); await p.locator(".bar-save").waitFor(); await p.locator("#root .back").last().click(); await p.locator(".sh .fg").first().waitFor(); ok("選單頁按返回：回到面板，選的還在", (await p.locator(".sh-hd b").last().innerText()) === `篩選｜${j} 部`);
  await sheet(p).locator(".fg-h button").nth(1).click(); await p.locator(".bar-save").waitFor(); const it = p.locator("#root .group .item", { hasText: "美國" }).first(); await it.click(); await p.waitForTimeout(500); const n = num(await sub(p)); await p.locator(".bar-save").click(); await p.locator(".srow .flt").waitFor(); await p.waitForTimeout(500);
  ok("選單頁按完成：直接回清單", !(await p.locator(".sh").count()) && num(await sub(p)) === n && n >= j, [n, await sub(p)]);
  ok("選了三項：按鈕寫「篩選 3」、換成清除篩選", (await p.locator(".srow .flt").innerText()).replace(/\s+/g, " ").trim() === "篩選 3" && !(await p.locator(".now-lucky").count()), await p.locator(".srow .flt").innerText()); if (out) await p.screenshot({ path: `${out}/on.png` });
  await p.locator(".ord .srt").click(); await sheet(p).locator(".fs-row", { hasText: "累計票房" }).click(); await gone(p); await p.waitForTimeout(400); if (out) await p.screenshot({ path: `${out}/on-total.png` }); ok("票房排序寫截至哪一天", /｜\d+ 部｜截至\s\d+\/\d+$/.test(await sub(p)), await sub(p));
  await p.locator(".ord-r").click(); await p.locator(".now-lucky").waitFor(); ok("清除篩選", (await p.locator(".srow .flt").innerText()).trim() === "篩選" && (await sub(p)).includes("累計票房"), await sub(p));
  ok("沒有票房資料的寫一行", /^\d+ 部還沒有票房資料，排在最下面。$/.test(await p.locator(".ord~.hint").first().innerText()));
  await p.locator(".ord .srt").click(); await sheet(p).locator(".fs-row", { hasText: "評分" }).first().click(); await sheet(p).locator(".fg-rate").waitFor(); await sheet(p).locator(".fg-rate .fs-c", { hasText: "番茄指數" }).click(); await p.waitForTimeout(400); await sheet(p).locator(".sh-r").click(); await gone(p); ok("評分來源換成番茄指數", (await p.locator(".ord .srt").innerText()).trim() === "番茄指數");
  await p.locator(".srow .field").fill("沙丘"); await p.waitForTimeout(1000); ok("搜尋中：沒有「幫我挑一部」", !(await p.locator(".now-lucky").count()) && num(await sub(p)) < all, await sub(p));
  await p.locator(".srow .field").fill(""); await p.waitForTimeout(700); await p.locator(".srow .flt").click(); await sheet(p).locator(".fg").first().waitFor(); await p.goBack(); await p.waitForTimeout(600);
  await p.context().close();
};
const year = async () => {
  const p = await start(390); await p.getByText("歷年電影", { exact: true }).first().click(); await p.locator(".fp", { hasText: "更多篩選" }).waitFor(); await settle(p, 800);
  await p.locator(".fp", { hasText: "更多篩選" }).click(); const s = sheet(p); await s.locator(".fg").first().waitFor(); const c = s.locator(".fs-c", { hasText: "恐怖" }).first(), n = num(await c.innerText()); await c.click();
  ok("歷年電影：格子的部數＝點下去的部數", await until(p, (k) => document.querySelector(".sh-hd b").textContent === `篩選｜${k} 部`, n), n); await s.locator(".sh-r", { hasText: "完成" }).click(); await gone(p); ok("歷年電影：膠囊寫選了幾項", (await p.locator(".fp.on").innerText()) === "更多篩選・1");
  await p.locator(".fp-x").click(); await p.waitForTimeout(500); ok("歷年電影：清除", !(await p.locator(".fp.on").count())); await p.context().close();
};
// 票房、類別都讀不到：沒有東西可以篩，就不放打開是空的面板；提示字不會少一段
const noBox = async () => {
  const bb = { newContext: async (o) => { const c = await b.newContext(o); await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const p = new URL(r.request().url()).pathname; return r.fulfill({ path: root + (p === "/" ? "/index.html" : p), contentType: p === "/" ? "text/html" : "text/javascript" }); }); return c; } };
  const p = await open(bb, d, { site, url: "/", inn: true, set: { textTourSeen: 1 }, scale: 1, w: 390, h: 844, scheme: "light" }); await p.context().route((u) => /boxoffice|ratings-years|meta|genre/.test(decodeURIComponent(u.href)), (r) => r.abort());
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/boxoffice|ratings-years|meta/.test(k)) localStorage.removeItem(k); }); await p.reload(); await settle(p, 1500); await tab(p, "電影"); await p.getByText("歷年電影", { exact: true }).first().waitFor(); await p.getByText("歷年電影", { exact: true }).first().click(); await p.locator(".content .field").waitFor(); await settle(p, 1500);
  const ph = await p.locator(".content .field").getAttribute("placeholder"), more = p.locator(".fp", { hasText: "更多篩選" }), n = await more.count(); let empty = false; if (n) { await more.click(); await p.waitForTimeout(600); empty = !(await p.locator(".sh .fg").count()); }
  ok("票房讀不到：提示字完整、不會打開空的面板", !/在 +年/.test(ph) && !empty, [ph, n, empty]); console.log("  ", ph, n); await p.context().close();
};
const jobs = [noBox, use, year, ...[[320, 1], [375, 1], [390, 1], [320, 1.5], [390, 1.5]].map((a) => () => sizes(...a))];
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) { const j = jobs.shift(); await j().catch((e) => ok(j.name || "寬度", false, String(e).slice(0, 400))); } }));
await b.close(); console.log(bad ? `${bad} 項沒過` : "全部通過"); process.exit(bad ? 1 : 0);
