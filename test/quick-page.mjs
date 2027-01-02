// 快速紀錄、加入片單實際點一遍：存了什麼、先問、斷線補送、別處記過、換頁回來同一部、再來 20 部、私人收藏、登出。用法：./build.sh 之後 node test/quick-page.mjs（App 用本機建置的；片名是編的，帳號是假的，不會寫進正式資料）
import { launch, demo, open, settle, tab } from "../tools/promo-shots.mjs";
const site = "https://movietimetw.com", root = new URL("../web/site", import.meta.url).pathname;
const b = await launch(), d0 = await demo(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const FILMS = Array.from({ length: 45 }, (_, i) => ({ t: `測試片第${i + 1}號`, y: 1990 + (i % 30), i: `tt99${String(i).padStart(5, "0")}`, p: `/q${i}.jpg` }));
const blank = () => { const d = ({ ...d0, social: structuredClone(d0.social) }), S = d.social, counts = Object.fromEntries(Object.keys(S.me.counts).map((k) => [k, 0])); d.watch = []; S.mine.list = []; S.me = { user: S.me.user, counts, unread: 0 }; S.list = { user: S.me.user, self: true, entries: [], total: 0 }; return d; };
const PIX = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
const start = async ({ set = {}, go = true, keep = "", url } = {}) => {
  const S = { sent: [], lists: [], add: [], down: false, have: {}, known: [] }, d = blank();
  const bb = { newContext: async (o) => { const c = await b.newContext(o); await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const p = new URL(r.request().url()).pathname; return r.fulfill({ path: root + (p === "/" ? "/index.html" : p), contentType: p === "/" ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8" }); });
    if (keep) await c.addInitScript((k) => { if (!sessionStorage.getItem("t1")) { sessionStorage.setItem("t1", "1"); localStorage.setItem("ms:quick", k); localStorage.setItem("ms:sync-email", "a@example.com"); } }, keep); return c; } };
  const p = await open(bb, d, { site, ...(url ? { url } : {}), inn: true, set: { favorites: [], watch: [], favMovies: [], ...set }, scale: 1, w: 390, h: 790, scheme: "light" });
  const c = p.context(), body = (r) => JSON.parse(r.request().postData() || "{}"), json = (r, x) => r.fulfill({ json: { ok: true, ...x } });
  await c.route((u) => u.pathname.endsWith("/deck.json"), (r) => r.fulfill({ json: { updated: Date.now(), films: FILMS } }));
  await c.route((u) => u.host === "image.tmdb.org" && /\/q\d+\.jpg$/.test(u.pathname), (r) => r.fulfill({ body: PIX, contentType: "image/png" }));
  await c.route((u) => /^\/api\/social\/(quick-|list-add|list-save|list-priv|lists)/.test(u.pathname), (r) => {
    const op = new URL(r.request().url()).pathname.split("/").pop(), x = body(r); if (op === "list-priv") return json(r, { pv: S.pv || [] });
    if (op === "quick-have") return json(r, { list: S.known });
    if (op === "quick-set") { if (S.down) return r.abort(); S.sent.push(x); return json(r, { list: x.items.map((it) => (S.have[it.title] ? { r: "have", seen: 1, s: 9 } : { r: "ok", seen: it.seen ? 1 : 0, s: it.s })) }); }
    if (op === "lists") return json(r, { self: true, list: S.lists.map((l) => ({ code: l.code, t: l.t, nf: l.f.length, ...(l.priv ? { priv: 1 } : {}), ...(x.has && l.f.includes(x.has.i) ? { on: 1 } : {}) })) });
    if (op === "list-save") { const l = { code: "new" + S.lists.length, t: x.t, priv: x.priv, f: x.films.map((f) => f.i) }; S.lists.unshift(l); return json(r, { list: { ...l, nf: 1, films: x.films, n: 0, up: 1, by: {} } }); }
    S.add.push(x); const l = S.lists.find((y) => y.code === x.code); l.f = x.on ? [...l.f, x.film.i] : l.f.filter((i) => i !== x.film.i); return json(r, { on: x.on, nf: l.f.length });
  });
  p.S = S; p.on("pageerror", (e) => ok("沒有錯誤", false, String(e)));
  if (go) { await tab(p, "個人頁"); await p.locator(".ls-none .btn").click(); await p.locator(".qd-st .btn").waitFor(); }
  return p;
};
const wait = (p, ms = 500) => p.waitForTimeout(ms), K = (p, k) => p.locator(`.qd-acts .q-${k}`).click(), on = (p, k) => p.locator(`.qd-acts .q-${k}`).getAttribute("aria-pressed").then((x) => x === "true"), name = (p) => p.locator(".qd-pg .bar-title .t").innerText(), num = (p) => p.locator(".bar-right").innerText();
const begin = async (p) => { await p.locator(".qd-st .btn").click(); await p.locator(".qd-sl.now").waitFor(); await wait(p, 1800); }, next = async (p) => { await p.keyboard.press("ArrowRight"); await wait(p, 700); }, last = (p) => p.S.sent.at(-1)?.items ?? [], sets = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("movie-schedule:settings")));
const runs = [];
runs.push((async () => { // 記、改、先問
  const p = await start(); ok("開始頁", (await p.locator(".qd-st").innerText()).includes("這 20 部，有你看過的嗎？")); await begin(p);
  ok("第一部", (await name(p)) === FILMS[0].t && (await num(p)) === "1 / 20", await num(p));
  await p.evaluate(() => { window.__top = document.querySelector(".qd-sl.now .qd-po").getBoundingClientRect().top; });
  await K(p, "seen"); ok("看過：點了跳出分數", (await on(p, "seen")) && (await p.locator(".qd-rp .cm-num").count()) === 10);
  ok("分數在下面那一列換成 1～10，海報不動、不被蓋住", await p.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), a = r(".qd-sl.now .qd-po"); return !document.querySelector(".qd-acts").offsetParent && r(".qd-rp").top >= a.bottom && Math.abs(a.top - window.__top) < 1; }));
  await p.locator(".qd-cl").click(); ok("收起分數：四顆按鈕回來，看過還在", (await p.locator(".qd-acts").isVisible()) && (await on(p, "seen"))); await K(p, "seen");
  await p.locator('.qd-rp [data-s="8"]').click(); await wait(p, 700); ok("給分後收起、顯示 8 分", (await p.locator(".qd-acts .q-seen b").innerText()) === "8 分" && !(await p.locator(".qd-rp").count()));
  await wait(p, 1500); ok("停手後送出一次：看過、8 分、公開", p.S.sent.length === 1 && !p.S.sent[0].priv && last(p)[0].seen && last(p)[0].s === 8 && last(p)[0].fid === FILMS[0].i && last(p)[0].title === FILMS[0].t, p.S.sent);
  await K(p, "watch"); await p.locator(".dlg").waitFor(); ok("有分數時按待看先問", (await p.locator(".dlg").innerText()).includes("8 分也會拿掉")); await p.getByText("先不要", { exact: true }).click(); await wait(p); ok("先不要：什麼都沒變", (await on(p, "seen")) && !(await on(p, "watch")));
  await K(p, "seen"); await p.getByText("取消評分", { exact: true }).click(); await p.locator(".dlg .ok").click(); await wait(p); ok("取消評分：看過還在", (await p.locator(".qd-acts .q-seen b").innerText()) === "看過" && (await on(p, "seen")));
  await K(p, "watch"); await wait(p, 2200); ok("沒有分數直接改成待看", (await on(p, "watch")) && !(await on(p, "seen")) && last(p)[0].seen === false && last(p)[0].was.includes(8), last(p));
  await K(p, "seen"); ok("再按看過：離開待看", !(await on(p, "watch")) && (await on(p, "seen"))); await next(p); ok("鍵盤右：下一部，分數面板收起", (await num(p)) === "2 / 20" && !(await p.locator(".qd-rp").count()), await num(p));
  await K(p, "seen"); await p.keyboard.press("Escape"); await wait(p); ok("Esc 先收分數面板", !(await p.locator(".qd-rp").count()) && (await p.locator(".qd-sl.now").count()) === 1);
  await p.locator(".qd-strip").evaluate((e) => e.scrollTo({ left: e.scrollWidth, behavior: "instant" })); await wait(p, 700);
  ok("滑到最後：總結", (await p.locator(".qd-sl.end").innerText()).includes("這一輪記了 2 部"), await p.locator(".qd-sl.end").innerText());
  await p.getByText("再來 20 部").click(); await wait(p, 900); ok("再來 20 部：換一批、從第一部", (await num(p)) === "1 / 20" && (await name(p)) === FILMS[20].t, [await num(p), await name(p)]);
  await K(p, "fav"); await wait(p, 300); await p.locator(".back").click(); await p.locator(".toast").waitFor(); ok("離開：記了 3 部", (await p.locator(".toast").innerText()).includes("記了 3 部"), await p.locator(".toast").innerText());
  const s = await sets(p); ok("收藏存好了、不是私人的", s.favMovies.length === 1 && s.favMovies[0].fid === FILMS[20].i && !s.favMovies[0].pv, s.favMovies); ok("待看沒有留下", !(s.watch || []).length, s.watch);
  await p.locator(".me-qs").waitFor({ timeout: 5000 }).catch(() => 0); ok("回到個人頁", (await p.locator(".me-qs").count()) === 1); await p.context().close();
})());
runs.push((async () => { // 斷線、私人、別處記過、我的紀錄再回來
  const p = await start(); p.S.have[FILMS[2].t] = 1; await p.getByRole("tab", { name: "只有自己看得到" }).click(); await wait(p); ok("私人：說明跟著變", (await p.locator(".qd-who p").innerText()).includes("別人都看不到")); await begin(p);
  p.S.down = true; await K(p, "seen"); await wait(p, 2200); ok("連不上：寫清楚幾部沒存好", (await p.locator(".qd-msg").innerText()).includes("連不上網路，1 部還沒存好"), await p.locator(".qd-msg").innerText());
  ok("留在裝置上", (await p.evaluate(() => JSON.parse(localStorage.getItem("ms:quick")).items.length)) === 1); await next(p); await K(p, "fav");
  p.S.down = false; await p.getByText("重試", { exact: true }).click(); await wait(p, 900); ok("重試：送出、標成私人、訊息消失", p.S.sent[0]?.priv === 1 && !(await p.locator(".qd-msg").innerText()) && !(await p.evaluate(() => localStorage.getItem("ms:quick"))), p.S.sent);
  await wait(p, 2800); ok("私人那一輪的收藏帶記號", (await sets(p)).favMovies[0].pv === 1, (await sets(p)).favMovies);
  await next(p); await K(p, "seen"); await wait(p, 2200); ok("別的裝置記過：照那邊的分數、說之前記過", (await p.locator(".qd-acts .q-seen b").innerText()) === "9 分" && (await p.locator(".qd-msg").innerText()).includes("之前記過這部片了"), await p.locator(".qd-foot").innerText());
  await p.getByText("看我的紀錄").click(); await p.locator(".page:not(.qd-pg) .back").waitFor(); await wait(p, 1200); await p.locator(".back").click(); await p.locator(".qd-sl.now").waitFor(); await wait(p, 700);
  ok("從我的紀錄回來還是同一部", (await name(p)) === FILMS[2].t && (await num(p)) === "3 / 20", [await name(p), await num(p)]); await p.context().close();
})());
runs.push((async () => { // 片單
  const p = await start(); await begin(p); await K(p, "list"); await p.locator("[name=lan]").waitFor(); ok("沒有片單：直接填名稱", !(await p.locator(".sh .ck").count()));
  await p.locator("[name=lan]").fill("週末看的"); await p.getByText("只有自己看得到", { exact: true }).click(); await wait(p); ok("選公開範圍不會清掉名稱", (await p.locator("[name=lan]").inputValue()) === "週末看的"); await p.getByText("建立並加入").click(); await p.locator(".sh .ck.on").waitFor();
  ok("建好而且勾起來", p.S.lists[0].t === "週末看的" && p.S.lists[0].priv === 1 && p.S.lists[0].f[0] === FILMS[0].i, p.S.lists); await p.getByText("完成", { exact: true }).click(); await wait(p); ok("片單圖示亮了", await on(p, "list"));
  await next(p); ok("下一部的片單沒亮", !(await on(p, "list"))); await K(p, "list"); await p.locator(".sh .item").first().waitFor(); await p.locator(".sh .item").first().click(); await wait(p); ok("打勾就存", p.S.add.length === 1 && p.S.add[0].on && p.S.lists[0].f.length === 2, p.S.add);
  await p.locator(".sh .item").first().click(); await wait(p); ok("再按一次拿出來", p.S.lists[0].f.length === 1); await p.getByText("完成", { exact: true }).click(); await wait(p); ok("圖示跟著暗", !(await on(p, "list")) && (await num(p)) === "2 / 20"); await p.context().close();
})());
runs.push((async () => { // 記過的不出現；滿了；入口
  const p = await start({ go: false, set: { watch: [{ key: FILMS[1].t, title: FILMS[1].t, fid: FILMS[1].i, at: 1 }, ...Array.from({ length: 299 }, (_, i) => ({ key: "待" + i, title: "待" + i, at: 1 }))] } }); p.S.known = [[FILMS[0].t, FILMS[0].i]];
  await tab(p, "個人頁"); await p.locator(".bar .bell[aria-label=新增紀錄]").click(); await p.locator("#root .item", { hasText: "快速紀錄" }).click(); await p.locator(".qd-st .btn").waitFor(); await begin(p);
  ok("看過的、待看的不出現", (await name(p)) === FILMS[2].t, await name(p)); await K(p, "watch"); await wait(p); ok("待看清單滿了：說清楚、沒加", (await p.locator(".qd-msg").innerText()).includes("待看清單滿了") && !(await on(p, "watch")));
  await p.keyboard.press("Escape"); await p.locator("input.field.mag").waitFor(); ok("從選片頁進來，離開回選片頁", true); await p.context().close();
})());
runs.push((async () => { // 上次沒送完的：再打開補送；登出清掉
  const it = { m: "補送片", title: "補送片", fid: "tt9900099", seen: true, s: 7, was: [7], priv: false, v: 1 };
  const p = await start({ go: false, keep: JSON.stringify({ who: "a@example.com", items: [it] }) }); await wait(p, 6000); ok("打開 App 自己補送", p.S.sent[0]?.items[0].title === "補送片" && !(await p.evaluate(() => localStorage.getItem("ms:quick"))), p.S.sent); await p.context().close();
  const q = await start({ go: false, keep: JSON.stringify({ who: "b@example.com", items: [it] }) }); await wait(q, 6000); ok("別的帳號留下的不送", !q.S.sent.length && !(await q.evaluate(() => localStorage.getItem("ms:quick")))); await q.context().close();
})());
runs.push((async () => { // 按完馬上關掉；電影頁的示範、私人的片放進公開片單
  const p = await start(); await begin(p); await K(p, "fav"); await K(p, "seen"); ok("按完馬上存在這台：收藏、看過", (await sets(p)).favMovies.length === 1 && (await p.evaluate(() => JSON.parse(localStorage.getItem("ms:quick")).items.length)) === 1); await p.context().close();
  const q = await start({ go: false, url: "/?m=" + encodeURIComponent(d0.films[0]), set: { watchTourSeen: 1, cardTourSeen: 1, streamTourSeen: 1, meetFilmTourSeen: 1, meetTourSeen: 1 } }); q.S.pv = [d0.films[0]]; q.S.lists = [{ code: "a1", t: "公開的那份", f: [] }];
  await q.locator(".tour").waitFor(); ok("電影頁的示範出現一次", (await q.locator(".tour").innerText()).includes("放進自己的片單")); await q.screenshot({ path: "build/after/addTour.png" }); await q.locator(".tour button").last().click(); await wait(q, 700);
  if (!(await q.locator(".sh .item").count())) await q.locator(".hero-acts .fav.list").click(); await q.locator(".sh .item").first().waitFor(); const t = await q.locator(".sh").last().innerText(); ok("私人的片：寫清楚別人會看到、標出公開", t.includes("別人就會在片單裡看到它") && t.includes("0 部・公開"), t); await q.screenshot({ path: "build/after/addPriv.png" }); await q.context().close();
})());
await Promise.all(runs.map((r) => r.catch((e) => ok("跑完", false, String(e).slice(0, 400))))); await b.close(); process.exit(bad ? 1 : 0);
