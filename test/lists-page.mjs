// 片單、今年實際點一遍：排序（拖曳、上下鍵、選單）、左滑移除、存檔、離開先問、挑片、喜歡、分享文字、示範。用法：./build.sh 之後 node test/lists-page.mjs（資料讀正式網站的，帳號和片單是假的）
import { launch, demo, open, settle } from "../tools/promo-shots.mjs";
const site = "https://movietimetw.com", root = new URL("../web/site", import.meta.url).pathname;
const b = await launch(), d = await demo(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const T = d.films, orig = T.slice(1, 8);
const start = async (url, { inn = true, set = {} } = {}) => {
  const sent = [], bb = { newContext: async (o) => { const c = await b.newContext(o); await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const p = new URL(r.request().url()).pathname; return r.fulfill({ path: root + (p === "/" ? "/index.html" : p) }); });
    await c.addInitScript(() => { window.__shared = []; navigator.share = async (x) => { window.__shared.push(x); }; navigator.canShare = () => false; }); return c; } };
  const p = await open(bb, d, { site, url, inn, set, scale: 1, w: 390, h: 790, scheme: "light" });
  await p.context().route((u) => /^\/api\/social\/list-(save|del|like|report)$/.test(u.pathname), (r) => {
    const op = new URL(r.request().url()).pathname.split("/").pop(), x = JSON.parse(r.request().postData()); sent.push({ op, ...x });
    if (op === "list-save") return r.fulfill({ json: { ok: true, list: { ...d.social.listFull.rainday1, ...x, code: x.code || "newlist1", nf: x.films.length } } });
    if (op === "list-like") return r.fulfill({ json: { ok: true, my: !!x.on, n: x.on ? 35 : 33 } });
    return r.fulfill({ json: { ok: true } });
  });
  p.sent = sent; p.on("pageerror", (e) => ok("沒有錯誤", false, String(e))); await settle(p, 1200); return p;
};
const names = (p) => p.locator(".le-b b").allInnerTexts(), same = (a, x) => a.join("|") === x.join("|"), wait = (p, ms = 450) => p.waitForTimeout(ms);
const edit = async (p) => { await p.locator(".ls-hd").waitFor(); await p.getByText("編輯片單", { exact: true }).click(); await p.locator(".le-r").first().waitFor(); await wait(p, 700); };
const drag = async (p, i, dy, up = true) => { const q = await p.locator(".le-g").nth(i).boundingBox(), x = q.x + 20, y = q.y + q.height / 2; await p.mouse.move(x, y); await p.mouse.down(); for (let k = 1; k <= 8; k++) await p.mouse.move(x, y + (dy * k) / 8); if (up) { await p.mouse.up(); await wait(p); } };
const swipe = async (p, i, dx, dy = 0) => { const q = await p.locator(".le-r").nth(i).boundingBox(), x = q.x + q.width - 130, y = q.y + q.height / 2; await p.mouse.move(x, y); await p.mouse.down(); for (let k = 1; k <= 8; k++) await p.mouse.move(x + (dx * k) / 8, y + (dy * k) / 8); await p.mouse.up(); await wait(p, 600); };
const runs = [];
runs.push((async () => {
  const p = await start("/?l=rainday1"); await edit(p);
  const save = p.locator(".bar-save"), H = (await p.locator(".le-r").nth(0).boundingBox()).height;
  ok("照存的順序列、還沒改「儲存」是淡的", same(await names(p), orig) && (await save.getAttribute("class")).includes("off"), await names(p));
  await p.locator("[name=lx]").fill("改過的介紹"); await p.evaluate(() => { const f = window.__land; window.__landed = 0; window.__land = (r, off) => { window.__landed++; f(r, off); }; }); await drag(p, 0, H * 2 + 6);
  let want = [orig[1], orig[2], orig[0], ...orig.slice(3)]; ok("拖曳：第 1 部放到第 3 部", same(await names(p), want), await names(p));
  ok("拖曳：放下之後滑進位置，不留樣式", await p.evaluate(() => window.__landed > 0 && [...document.querySelectorAll(".le-r")].every((r) => !r.style.transform && !r.classList.contains("up") && !r.getAnimations().length)), await p.evaluate(() => window.__landed));
  ok("打到一半的介紹還在", (await p.locator("[name=lx]").inputValue()) === "改過的介紹"); ok("放開之後位置是乾淨的", await p.locator(".le-r").evaluateAll((l) => l.every((x) => !x.style.transform && !x.classList.contains("up"))));
  await p.locator(".le-g").nth(2).focus(); await p.keyboard.press("ArrowUp"); await wait(p); want = [orig[1], orig[0], orig[2], ...orig.slice(3)];
  ok("上鍵往前一格，焦點跟著走", same(await names(p), want) && (await p.evaluate(() => document.activeElement.getAttribute("data-i"))) === "1", await names(p));
  await drag(p, 1, H * 2, false); await p.keyboard.press("Escape"); await p.mouse.up(); await wait(p); ok("拖到一半按 Esc：放回原位", same(await names(p), want), await names(p));
  await p.locator(".le-m").nth(0).click(); await wait(p); ok("第一部的選單沒有「移到最前」", (await p.locator(".le-menu button").allInnerTexts()).join() === "移到最後");
  await p.locator(".le-menu button").first().click(); await wait(p); want = [...want.slice(1), want[0]]; ok("移到最後", same(await names(p), want), await names(p));
  await p.locator(".le-m").nth(6).scrollIntoViewIfNeeded(); await p.locator(".le-m").nth(6).click(); await wait(p); const m = await p.locator(".le-menu").boundingBox(); ok("最後一部的選單在畫面裡", m.y >= 0 && m.y + m.height <= 790 && m.x + m.width <= 390, m);
  ok("最後一部的選單沒有「移到最後」", (await p.locator(".le-menu button").allInnerTexts()).join() === "移到最前"); await p.locator(".le-mb").click({ position: { x: 5, y: 5 } }); await wait(p); ok("點別處收起選單", !(await p.locator(".le-menu").count()));
  await p.evaluate(() => window.scrollTo(0, 0)); await wait(p);
  await p.locator(".le-d").nth(2).click(); await wait(p); { const w2 = want.slice(); w2.splice(2, 1); ok("紅色減號直接移除那一部", same(await names(p), w2), await names(p)); }
  want.splice(2, 1);
  await swipe(p, 1, -60); ok("左滑一點：露出「移除」、還沒拿掉", (await p.locator(".le-r.sw-o").count()) === 1 && (await names(p)).length === 6 && (await p.locator(".le-r.sw-o .le-x").boundingBox()).width === 80);
  await p.mouse.click(195, 200); await wait(p); ok("點別處收回，那一下不算點", !(await p.locator(".le-r.sw-o").count()) && !(await p.locator(".page [name=q]").count()));
  await swipe(p, 1, -60); await p.locator(".le-r.sw-o .le-x").click(); await wait(p); want.splice(1, 1); ok("按紅底的「移除」", same(await names(p), want), await names(p));
  await swipe(p, 0, -230); want.splice(0, 1); ok("滑超過一半直接移除", same(await names(p), want), await names(p));
  await swipe(p, 0, -12, 90); ok("上下滑不會露出來", !(await p.locator(".le-r.sw-o").count()) && same(await names(p), want));
  await p.locator(".back").last().click(); await wait(p); ok("改過要離開先問", (await p.locator(".dlg").innerText()).includes("要儲存片單嗎？")); await p.getByText("繼續修改", { exact: true }).click(); await wait(p);
  await p.locator("[name=lnm]").fill(""); await save.click(); await wait(p); ok("沒有名稱：寫在欄位下面、不送出", (await p.locator(".hint.why").innerText()) === "還沒取名稱。" && !p.sent.length);
  await p.locator("[name=lnm]").fill("新的名稱"); await save.click(); await wait(p, 1200); const s = p.sent[0] || {};
  ok("存的內容：順序、名稱、介紹", s.op === "list-save" && s.code === "rainday1" && s.t === "新的名稱" && s.x === "改過的介紹" && same(s.films.map((f) => f.t), want) && s.films.every((f) => f.k && f.i), s);
  ok("存完回到片單頁、看得到新名稱", (await p.locator(".ls-hd h1").innerText()) === "新的名稱");
  await p.getByText("分享", { exact: true }).last().click(); await wait(p); const sh = JSON.stringify(await p.evaluate(() => window.__shared)); ok("分享帶片單名稱和連結", sh.includes("我在片刻整理了片單「新的名稱」，共 4 部") && sh.includes("/s?l=rainday1"), sh);
  await p.getByText("編輯片單", { exact: true }).click(); await wait(p, 700); await p.locator(".item.danger", { hasText: "刪除片單" }).click(); await wait(p); ok("刪除先問，寫幾個人的喜歡會一起刪", /「新的名稱」刪掉後不能復原，12 個人按的喜歡也會一起刪除/.test(await p.locator(".dlg").innerText()), await p.locator(".dlg").innerText());
  await p.locator(".dlg .ok").click(); await wait(p, 900); ok("刪除後離開那一份", p.sent.some((x) => x.op === "list-del" && x.code === "rainday1") && !(await p.locator(".le-r,.ls-hd").count()));
  await p.context().close();
})());
runs.push((async () => { // 新增、挑片
  const p = await start("/"); await p.locator(".tabbar .tab", { hasText: "個人頁" }).click(); await p.locator(".pf-stat.k-lists").click(); await p.locator(".ls-row").first().waitFor(); await p.locator(".bar .bell").click(); await p.locator("[name=lnm]").waitFor();
  await p.locator("[name=lnm]").fill("週末看的"); await p.locator(".bar-save").click(); await wait(p); ok("沒有電影：不能存", (await p.locator(".hint.why").innerText()) === "至少要有一部電影。" && !p.sent.length);
  await p.locator(".le-add .btn").click(); await p.locator(".item.tap .ck").first().waitFor(); await p.locator(".item.tap").nth(0).click(); await wait(p, 300); await p.locator(".item.tap").nth(2).click(); await wait(p, 300);
  ok("勾了幾部寫在副標", (await p.locator(".bar-title .s").last().innerText()) === "已選 2 部"); await p.locator(".seg button", { hasText: "收藏" }).click(); await wait(p, 700); ok("換一份清單，勾的還在", (await p.locator(".bar-title .s").last().innerText()) === "已選 2 部");
  await p.locator("[name=q]").fill("千與千尋"); await p.locator("[name=q]").fill("你的名字"); await wait(p, 4000); const hit = p.locator(".item.tap", { hasText: "你的名字" }); ok("搜尋得到老片", (await hit.count()) > 0, await p.locator(".content").innerText());
  await p.locator(".back").last().click(); await wait(p); ok("選了要離開先問", (await p.locator(".dlg").innerText()).includes("選好的 2 部不會加進片單")); await p.locator(".dlg .ok").click(); await p.locator(".le-r").first().waitFor(); await wait(p);
  ok("加進來了，名稱還在", same(await names(p), [T[0], T[2]]) && (await p.locator("[name=lnm]").inputValue()) === "週末看的", await names(p));
  await p.locator(".item", { hasText: "只有自己看得到" }).click(); await wait(p); await p.locator(".bar-save").click(); await wait(p, 1200); const s = p.sent[0] || {}; ok("新增送出的內容", !s.code && s.priv === 1 && s.films.length === 2 && s.films[0].i === d.id(T[0]), s);
  ok("存完開那一份", (await p.locator(".ls-hd h1").innerText()) === "週末看的"); await p.locator(".back").last().click(); await p.locator(".ls-row").first().waitFor(); ok("返回是片單清單", (await p.locator(".ls-row").count()) === 3); await p.context().close();
})());
runs.push((async () => { // 還沒有片單
  const p = await start("/"); await p.context().route((u) => u.pathname === "/api/social/lists", (r) => r.fulfill({ json: { self: true, max: 30, list: [], more: false, next: 0 } })); await p.locator(".tabbar .tab", { hasText: "個人頁" }).click(); await p.locator(".pf-stat.k-lists").click(); await p.locator(".ls-none .btn").waitFor(); await wait(p, 800);
  ok("空的：有海報、一顆按鈕，沒有寫著 0 的分頁和重複的＋", (await p.locator(".ls-none .ls-fan>i").count()) === 5 && !(await p.locator(".seg").count()) && !(await p.locator(".bar .plus").count())); await p.locator(".ls-none .btn").click(); await p.locator("[name=lnm]").waitFor(); ok("空的：按了開新增片單", !(await p.locator(".le-r").count())); await p.context().close();
})());
runs.push((async () => { // 別人的片單
  const p = await start("/?l=azhelist"); await p.locator(".ls-hd").waitFor(); const like = p.locator(".ls-like"); ok("按過的是實心、寫幾個人", (await like.innerText()).replace(/\s/g, "") === "喜歡34" && (await like.getAttribute("aria-pressed")) === "true");
  await like.click(); await wait(p); ok("再按收回", p.sent[0] && p.sent[0].on === false && (await like.innerText()).replace(/\s/g, "") === "喜歡33" && (await like.getAttribute("aria-pressed")) === "false", p.sent);
  await p.getByText("分享", { exact: true }).last().click(); await wait(p); const sh = JSON.stringify(await p.evaluate(() => window.__shared)); ok("別人的：分享寫是誰的片單", sh.includes("阿哲 在片刻的片單「會想再看一次的科幻片」，共 6 部"), sh);
  await p.locator(".bar .bell").last().click(); await wait(p); ok("「⋯」有封鎖、檢舉", (await p.locator(".pf-menu button").allInnerTexts()).join() === "封鎖,檢舉"); await p.locator(".pf-menu button").nth(1).click(); await wait(p); await p.locator(".dlg .ok").click(); await wait(p); ok("檢舉送出", p.sent.some((x) => x.op === "list-report" && x.code === "azhelist"));
  await p.locator(".ls-w").first().click(); await wait(p); ok("加入待看", (await p.locator(".ls-w").first().getAttribute("aria-pressed")) === "true" && (await p.evaluate(() => JSON.parse(localStorage.getItem("movie-schedule:settings")).watch.length)) === d.watch.length + 1);
  await p.locator(".ls-fm").first().click(); await p.locator(".hero-title").waitFor({ timeout: 20000 }); ok("點片名開電影頁", (await p.locator(".hero-title").innerText()).includes(T[0])); await p.locator(".back").last().click(); await p.locator(".ls-hd").waitFor(); ok("返回還是這一份", true); await p.context().close();
})());
runs.push((async () => { // 沒登入
  const p = await start("/?l=azhelist", { inn: false }); await p.locator(".ls-hd").waitFor(); await p.locator(".ls-like").click(); await wait(p); ok("沒登入按喜歡：先問要不要登入", (await p.locator(".dlg").innerText()).includes("登入後就能按喜歡") && !p.sent.length); await p.getByText("先不要", { exact: true }).click(); await p.context().close();
  const g = await start("/?l=nothere1", { inn: false }); await g.locator(".ls-gone").waitFor(); ok("看不到的片單", (await g.locator(".ls-gone").innerText()).includes("這份片單看不到了")); await g.context().close();
})());
runs.push((async () => { // 示範、今年
  const p = await start("/", { set: { listTourSeen: 0 } }); await p.locator(".tabbar .tab", { hasText: "個人頁" }).click(); await p.getByText("今年看過幾部。照月份排", { exact: false }).waitFor({ timeout: 8000 }); ok("第一次有示範", true);
  ok("記著看過了", await p.evaluate(() => !!JSON.parse(localStorage.getItem("movie-schedule:settings")).listTourSeen)); await p.context().close();
  const y = await start("/"); await y.locator(".tabbar .tab", { hasText: "個人頁" }).click(); await y.locator(".pf-stat.k-year").click(); await y.locator(".ly-sum").waitFor(); await settle(y, 500);
  ok("今年：總數跟列出來的一樣", Number((await y.locator(".ly-sum b").innerText()).match(/\d+/)[0]) === (await y.locator(".dy").count())); await y.locator(".dy .dy-main").first().click(); await wait(y, 900); ok("點進去是自己的紀錄", (await y.locator(".bar-title").last().innerText()).length > 0 && !(await y.locator(".ly-sum").count())); await y.context().close();
})());
const r = await Promise.allSettled(runs); r.forEach((x) => { if (x.status === "rejected") ok("跑完", false, String(x.reason).slice(0, 500)); });
await b.close(); console.log(bad ? `${bad} 項不對` : "全部正確"); process.exit(bad ? 1 : 0);
