// 「幫我挑一部」實際點一遍：示範、選條件、放寬、換一部輪完、返回留著條件、讀不到的時候。用法：./build.sh 之後 node test/pick-page.mjs
// 資料讀正式網站的，帳號是示範帳號，不會寫進正式網站
import { launch, demo, open, settle } from "../tools/promo-shots.mjs";
const site = "https://movietimetw.com", root = new URL("../web/site", import.meta.url).pathname;
const b = await launch(), d = await demo(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const gone = ["鐵達尼號", "阿凡達", "星際效應"].map((t, i) => ({ key: t, title: t, fid: ["tt0120338", "tt0499549", "tt0816692"][i], at: 1000 - i }));
const plat = { tt0120338: { tm: 597, y: 1997, rt: 194, g: [18, 10749], s: ["dp"], c: 12 }, tt0499549: { tm: 19995, y: 2009, rt: 162, g: [28, 12, 878], s: ["dp"], c: 6 }, tt0816692: { tm: 157336, y: 2014, rt: 169, g: [12, 18, 878], o: 1, c: 0 } };
const start = async ({ set = {}, picks = plat, shows = true, w = 390 } = {}) => {
  const asked = [];
  const bb = { newContext: async (o) => {
    const c = await b.newContext(o), raw = c.route.bind(c);
    await raw((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const p = new URL(r.request().url()).pathname; return r.fulfill({ path: root + (p === "/" ? "/index.html" : p), contentType: p === "/" ? "text/html" : "text/javascript" }); });
    return c;
  } };
  // open 裡後加的攔截會先跑，所以自己的要等頁面開好再加；一開始不讀待看清單，不影響
  const p = await open(bb, d, { site, url: "/", inn: true, set: { textTourSeen: 1, watch: gone, ...set }, scale: 1, w, h: 790, scheme: "light" });
  await p.context().route((u) => u.pathname === "/api/social/film-picks", (r) => { const x = JSON.parse(r.request().postData()); asked.push(x); return picks() ? r.fulfill({ json: { ok: true, films: Object.fromEntries(x.ids.filter((i) => plat[i]).map((i) => [i, plat[i]])) } }) : r.fulfill({ status: 500, json: {} }); });
  await settle(p, 800); await p.getByText("待看清單", { exact: true }).first().click(); await p.locator(".watch-lucky .pf-btn").waitFor();
  p.asked = asked; return p;
};
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("movie-schedule:settings")));
const chip = async (p, t) => { await p.locator(".pk-c .fl-c").getByText(t, { exact: true }).click(); await p.waitForTimeout(200); };
const btn = (p) => p.locator(".pk-foot .btn").last().innerText();
const yes = () => true, runs = [];
runs.push((async () => {
  const p = await start({ picks: yes, set: { pickTourSeen: 0 } });
  await p.locator(".tour").waitFor({ timeout: 8000 }); ok("第一次：示範打亮按鈕", (await p.locator(".tour-tip").innerText()).includes("讓片刻幫你挑"));
  await p.locator(".tour-next").click(); await p.waitForTimeout(500); ok("看過記下來", (await saved(p)).pickTourSeen > 0 && !(await p.locator(".tour").count()));
  await p.context().close();
})());
runs.push((async () => {
  const p = await start({ picks: yes }); await p.locator(".watch-lucky .pf-btn").click(); await p.locator(".pk-foot:not(.off)").waitFor();
  ok("看過的不再示範", !(await p.locator(".tour").count()));
  ok("只送電影編號，不帶帳號、裝置代號", p.asked.length === 1 && Object.keys(p.asked[0]).join() === "ids" && p.asked[0].ids.length === 3, p.asked);
  ok("不限條件：在平台上的兩部", (await btn(p)) === "挑一部（2 部符合）", await btn(p));
  await chip(p, "Netflix"); ok("Netflix 沒有：列出放寬的選項、按鈕不寫數字", (await p.locator(".pk-foot").innerText()).includes("不限在哪裡看・2 部") && (await btn(p)) === "挑一部", await p.locator(".pk-foot").innerText());
  await p.locator(".pk-foot .btn").click(); await p.waitForTimeout(300); ok("0 部時按了沒反應", !(await p.locator(".pk-card").count()));
  await p.locator(".pk-foot .fl-c").click(); await p.waitForTimeout(200); ok("按放寬：回到 2 部、記住的平台也清掉", (await btn(p)) === "挑一部（2 部符合）" && !(await saved(p)).pickAt.length);
  await p.locator(".pk-c .fl-c").getByText("其他平台", { exact: false }).click(); await p.waitForTimeout(200); ok("展開其他平台：10 個都在", (await p.locator(".pk-c .fl-g").first().locator(".fl-c").count()) === 10);
  await chip(p, "Disney+"); await chip(p, "想看愛情片"); ok("條件一起算", (await btn(p)) === "挑一部（1 部符合）", await btn(p));
  await p.locator(".pk-foot .btn").click(); await p.locator(".pk-card").waitFor(); await p.waitForTimeout(500);
  const t = await p.locator(".content").innerText();
  ok("結果：片名、年份、片長、在哪裡看", ["鐵達尼號", "1997", "194 分鐘", "Disney+ 訂閱就能看", "第 1 部，共 1 部符合。", "另外 1 部查不到在哪裡看", "Disney+・想看愛情片"].every((x) => t.includes(x)), t);
  ok("只有一部：沒有「換一部」，主按鈕是線上看", (await p.locator(".pk-foot .btn").allInnerTexts()).join() === "哪裡可以線上看");
  await p.locator(".pk-foot .btn").click(); ok("打開線上看的面板", await p.locator(".sh").waitFor({ timeout: 4000 }).then(yes, () => false));
  await settle(p, 800); await p.locator(".sh-grab").click(); await p.waitForTimeout(800); ok("面板收得起來", !(await p.locator(".sh").count()));
  await p.getByText("另外 1 部查不到在哪裡看").click(); await p.waitForTimeout(600); ok("查不到的列出是哪一部，在別的平台有的寫出來", (await p.locator(".content").last().innerText()).includes("星際效應") && (await p.locator(".content").last().innerText()).includes("沒有列在選項裡的平台有上架"));
  await p.locator(".back").last().click(); await p.waitForTimeout(500); await p.locator(".back").last().click(); await p.waitForTimeout(500);
  ok("返回一次就是條件頁，選過的還在", (await p.locator(".pk-c .fl-c.on").allInnerTexts()).join() === "Disney+,想看愛情片", await p.locator(".pk-c .fl-c.on").allInnerTexts());
  await chip(p, "想看愛情片"); await p.locator(".pk-foot .btn").click(); await p.locator(".pk-card").waitFor();
  const name = () => p.locator(".pk-t b").innerText(), swap = () => p.getByText("換一部", { exact: true }).click().then(() => p.waitForTimeout(600));
  const a = await name(); await swap(); const c = await name(), last = await p.locator(".content").innerText(); await swap();
  ok("換一部：輪完才重複，最後一部說明會從頭", a !== c && last.includes("第 2 部，共 2 部符合。再換就從頭開始。") && (await name()) === a, [a, c]);
  ok("平台記在這台裝置，片長和心情不記", (await saved(p)).pickAt.join() === "dp");
  await p.context().close();
})());
runs.push((async () => {
  let up = false; const p = await start({ picks: () => up }); await p.locator(".watch-lucky .pf-btn").click(); await p.locator(".pk-err").waitFor();
  const t = await p.locator(".content").innerText(); ok("平台讀不到：說清楚、給重試，不說成沒有", t.includes("讀不到平台上架資料") && t.includes("重試"), t);
  up = true; await p.getByText("重試", { exact: true }).click(); await p.locator(".pk-foot:not(.off)").waitFor({ timeout: 15000 }).catch(() => 0);
  ok("重試之後就好了", (await btn(p)) === "挑一部（2 部符合）" && !(await p.locator(".pk-err").count()), await p.locator(".content").innerText());
  await p.context().close();
})());
runs.push((async () => {
  const p = await start({ picks: yes, set: { watch: [d.watch[0], d.watch[1], ...gone], pickAt: ["tw", "zz"] } }); await p.locator(".watch-lucky .pf-btn").click(); await p.locator(".pk-foot").waitFor(); await settle(p, 1500);
  ok("上次選的影城還在、不認得的代號不管", (await p.locator(".pk-c .fl-c.on").allInnerTexts()).join() === "影城");
  if (/符合/.test(await btn(p))) { await p.locator(".pk-foot .btn").click(); await p.locator(".pk-card").waitFor(); const t = await p.locator(".content").innerText(); ok("影城：寫今天幾間、不列查不到的、主按鈕查場次", /今天 \d+ 間影城有場次/.test(t) && !t.includes("查不到") && !t.includes("JustWatch") && t.includes("查場次"), t);
    await p.locator(".pk-foot .btn").last().click(); ok("查場次：開電影頁", await p.locator(".cn-v").first().waitFor({ timeout: 15000 }).then(yes, () => false)); }
  else ok("半夜沒有場次了：說明沒有符合的", (await p.locator(".pk-foot").innerText()).includes("沒有符合"));
  await p.context().close();
})());
await Promise.all(runs); await b.close();
console.log(bad ? bad + " 項不對" : "全部通過"); process.exit(bad ? 1 : 0);
