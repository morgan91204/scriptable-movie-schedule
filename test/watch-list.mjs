// 待看清單的收合和「串流平台」篩選實際點一遍。用法：./build.sh 之後 node test/watch-list.mjs（資料讀正式網站的，帳號是示範帳號，平台資料是假的）
import { launch, demo, open, settle, manyWatch } from "../tools/promo-shots.mjs";
const site = "https://movietimetw.com", root = new URL("../web/site", import.meta.url).pathname;
const b = await launch(), d = await demo(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const info = (o) => ({ tm: 0, y: 2000, rt: 100, g: [18], ...o });
const plat = { tt0816692: info({ s: ["nf"] }), tt6751668: info({ s: ["nf", "dp"] }), tt0118694: info({ f: ["pt"] }), tt0120338: info({ s: ["dp"] }) };
const all = manyWatch(d).map((x) => x.fid), ALL = Object.fromEntries(all.map((i) => [i, plat[i] || info({})]));
const start = async ({ set = {}, picks = () => ALL, tw = true } = {}) => {
  const asked = [], bb = { newContext: async (o) => { const c = await b.newContext(o); await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const p = new URL(r.request().url()).pathname; return r.fulfill({ path: root + (p === "/" ? "/index.html" : p), contentType: p === "/" ? "text/html" : "text/javascript" }); }); return c; } };
  const p = await open(bb, d, { site, url: "/", inn: true, set: { textTourSeen: 1, watch: manyWatch(d), ...set }, scale: 1, w: 390, h: 790, scheme: "light" });
  await p.context().route((u) => u.pathname === "/api/social/film-picks", async (r) => { const x = JSON.parse(r.request().postData()), got = await picks(); asked.push(x); return got ? r.fulfill({ json: { ok: true, films: Object.fromEntries(x.ids.filter((i) => got[i]).map((i) => [i, got[i]])) } }) : r.fulfill({ status: 500, json: {} }); });
  if (!tw) await p.context().route((u) => /streams-tw\.json/.test(u.href), (r) => r.abort());
  await settle(p, 800); await enter(p); p.asked = asked; return p;
};
const enter = async (p) => { await p.getByText("待看清單", { exact: true }).first().click(); await p.locator(".watch-lucky .pf-btn").waitFor(); await settle(p, 600); };
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("movie-schedule:settings")));
const heads = (p) => p.locator("#root .group .item.kv").allInnerTexts().then((l) => l.map((t) => t.replace(/\s+/g, " ").trim())), films = (p) => p.locator("#root .content .item:not(.kv):not(.accent) .title").allInnerTexts();
const sub = (p) => p.locator("#root .bar-title .s").innerText(), funnel = (p) => p.locator(".watch-lucky .feed-f"), say = (p) => p.locator("#root .content").innerText();
const pick = async (p, t) => { await p.locator(".fs-row", { hasText: t }).click(); await p.waitForTimeout(300); }, shut = async (p) => { await p.locator(".sh-r").click(); await p.waitForTimeout(500); };
const sheet = async (p) => { await funnel(p).click(); await p.locator(".sh .fs-row,.sh .pk-err").first().waitFor({ timeout: 15000 }); await p.waitForTimeout(300); };
const old = (h) => h.find((x) => x.startsWith("目前沒有場次")), runs = [];
runs.push((async () => {
  const p = await start(); let h = await heads(p);
  ok("每一組都有可以收合的標題", h.length >= 2 && h.every((x) => /（\d+） 收合/.test(x)), h); const m = Number(old(h).match(/（(\d+)）/)[1]), rest = h.filter((x) => x !== old(h)).reduce((s, x) => s + Number(x.match(/（(\d+)）/)[1]), 0); // 老片可能正在重映，部數照實際的
  ok("還沒按篩選：不查平台", !p.asked.length, p.asked);
  const n = (await films(p)).length, more = p.locator(".item.accent", { hasText: `顯示全部 ${m} 部` });
  ok("片多的那一組先列 5 部", m > 6 && (await more.count()) === 1 && n === rest + 5, n);
  await more.click(); await p.waitForTimeout(500); ok("顯示全部", (await films(p)).length === n + m - 5);
  await p.locator(".item.accent", { hasText: "只顯示前 5 部" }).click(); await p.waitForTimeout(400); ok("最下面可以收回去", (await films(p)).length === n);
  await p.locator(".item.kv", { hasText: "目前沒有場次" }).click(); await p.waitForTimeout(400); ok("收合：剩標題，附註一起收", (await films(p)).length === n - 5 && /展開/.test(old(await heads(p))) && !(await say(p)).includes("點右邊的電視"));
  await p.locator("#root .content .item:not(.kv)").first().click(); await settle(p, 1500); await p.locator("#root .bar .back").last().click(); await settle(p, 800);
  ok("進電影頁再返回：還是收著", /展開/.test(old(await heads(p))), await heads(p));
  await p.locator("#root .bar .back").last().click(); await settle(p, 500); await enter(p); ok("離開再進來：全部展開", (await heads(p)).every((x) => /收合/.test(x)));
  await p.context().close();
})());
runs.push((async () => {
  const p = await start({ set: { pickAt: ["hb"] } }); await sheet(p);
  const rows = () => p.locator(".fs-row").allInnerTexts().then((l) => l.map((t) => t.replace(/\s+/g, " "))); const l = await rows();
  ok("面板：不限平台和有片的平台", l[0] === "不限平台 18 部" && ["Netflix 2 部", "Disney+ 2 部", "公視+ 1 部"].every((x) => l.includes(x)) && !l.some((x) => x.startsWith("影城") || / 0 部/.test(x)), l);
  ok("只送電影編號", p.asked.every((x) => Object.keys(x).join() === "ids"));
  await pick(p, "Netflix"); await shut(p);
  ok("選 Netflix：兩部、副標、每列寫原因", (await films(p)).sort().join() === ["寄生上流", "星際效應"].sort().join() && (await sub(p)) === "Netflix・2 部" && (await say(p)).split("Netflix 訂閱就能看").length === 3, [await films(p), await sub(p)]);
  const miss = (await say(p)).match(/另外 (\d+) 部查不到訂閱或免費就能看的平台。/); ok("查不到的照實寫", miss && Number(miss[1]) > 0 && Number(miss[1]) <= 11, miss);
  await p.locator(".watch-lucky .pf-btn").click(); await p.locator(".pk-foot").waitFor(); await settle(p, 800);
  ok("帶去「幫我挑一部」，不蓋掉平常記住的", (await p.locator(".pk-c .fl-c.on").allInnerTexts()).join() === "Netflix" && (await saved(p)).pickAt.join() === "hb");
  await p.locator("#root .bar .back").last().click(); await settle(p, 600); ok("返回：篩選還在", (await sub(p)) === "Netflix・2 部");
  await sheet(p); await pick(p, "公視+"); await shut(p); ok("選兩個：有其中一個就算", (await sub(p)) === "2 個平台・3 部" && (await say(p)).includes("公視+ 免費看"), await sub(p));
  await sheet(p); await pick(p, "不限平台"); await shut(p); ok("不限平台：回到整張清單", /^18 部・/.test(await sub(p)) && !(await funnel(p).getAttribute("class")).includes("on"));
  await sheet(p); await pick(p, "Netflix"); await shut(p); await p.locator("#root .bar .back").last().click(); await settle(p, 500); await enter(p); ok("離開就清掉", /^18 部・/.test(await sub(p)));
  await p.context().close();
})());
runs.push((async () => {
  const p = await start({ set: { watch: [{ ...d.watch[0], fid: "tt0111161", title: d.watch[0].title }, ...manyWatch(d).slice(1)] }, picks: () => ({ ...ALL, tt0111161: info({ s: ["cp"] }) }) });
  await sheet(p); const l = await p.locator(".fs-row").allInnerTexts(); if (l.some((x) => x.startsWith("CATCHPLAY+"))) { await pick(p, "CATCHPLAY+"); await shut(p); const t = (await say(p)).replace(/\n/g, ""); ok("在演的也寫平台，接著寫場次", /CATCHPLAY\+ 訂閱就能看.*影城/.test(t), t);
    await p.locator("#root .content .item .act").first().click(); await p.waitForTimeout(600); ok("拿掉最後一部：沒有符合的片，不閃回整張", (await say(p)).includes("沒有符合的片。") && (await sub(p)) === "CATCHPLAY+・0 部", await sub(p));
    await p.getByText("復原", { exact: true }).click(); await settle(p, 1200); ok("復原就回來", (await sub(p)) === "CATCHPLAY+・1 部", await sub(p)); } else ok("在演的片對得到平台", false, l);
  await p.context().close();
})());
runs.push((async () => {
  let up = 0; const p = await start({ picks: () => (up === 0 ? null : up === 1 ? plat : ALL) }); await sheet(p);
  let t = await p.locator(".sh").innerText(); ok("全部讀不到：說清楚、給重試、不列平台", t.includes("資料暫時讀不到，請稍後再試。") && !(await p.locator(".fs-row").count()), t);
  up = 1; await p.locator(".sh .pk-err .pf-btn").click(); await p.locator(".fs-row").first().waitFor({ timeout: 15000 }); t = await p.locator(".sh").innerText();
  ok("少數讀不到：寫幾部", /讀不到 \d+ 部片的平台上架資料，先列讀到的。/.test(t), t);
  up = 2; await p.locator(".sh .pk-err .pf-btn").click(); await p.locator(".sh .pk-err").waitFor({ state: "detached", timeout: 15000 }).catch(() => 0); ok("重試後好了", !(await p.locator(".pk-err").count()));
  await p.context().close();
})());
runs.push((async () => {
  const p = await start({ tw: false }); await sheet(p); const t = await p.locator(".sh").innerText(); ok("台灣三家片單讀不到：寫出來", t.includes("讀不到 Hami Video、friDay 影音、LiTV 的片單，先列讀到的。"), t);
  await pick(p, "Netflix"); await shut(p); ok("那時不寫「另外幾部查不到」", !(await say(p)).includes("另外"), await say(p)); await p.context().close();
})());
runs.push((async () => {
  const p = await start({ set: { wfiltTourSeen: 0 } }); await p.locator(".tour").waitFor({ timeout: 8000 }).catch(() => 0);
  ok("第一次：示範打亮篩選", (await p.locator(".tour-tip").innerText().catch(() => "")).includes("只看你有訂閱的平台")); if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
  await p.locator(".tour-next").click(); await p.waitForTimeout(400); ok("看過記下來", (await saved(p)).wfiltTourSeen > 0); await p.context().close();
  const q = await start({ set: { watch: manyWatch(d).slice(0, 3) } }); ok("片少、沒有「目前沒有場次」的：不放篩選", !(await funnel(q).count())); await q.context().close();
})());
await Promise.all(runs); await b.close();
console.log(bad ? bad + " 項不對" : "全部通過"); process.exit(bad ? 1 : 0);
