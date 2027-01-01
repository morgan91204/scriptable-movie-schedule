// 現正上映清單、「現在可以看」結果頁的「幫我挑一部」實際點一遍：示範、選想看什麼樣的、換一部、換類型、開場次再回來、放到全部開演。
// 用法：./build.sh 之後 node test/pick-now-page.mjs。資料讀正式網站的，帳號是示範帳號，不會寫進正式網站
import { launch, demo, open, settle, SHOTS } from "../tools/promo-shots.mjs";
const site = "https://movietimetw.com", root = new URL("../web/site", import.meta.url).pathname;
const b = await launch(), d = await demo(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const start = async (set = {}, inn = true) => {
  const bb = { newContext: async (o) => {
    const c = await b.newContext(o);
    await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const p = new URL(r.request().url()).pathname; return r.fulfill({ path: root + (p === "/" ? "/index.html" : p), contentType: p === "/" ? "text/html" : "text/javascript" }); });
    return c;
  } };
  return open(bb, d, { site, url: "/", inn, set: { textTourSeen: 1, ...set }, scale: 1, w: 390, h: 844, scheme: "light" });
};
const pick = async (p) => { await p.getByText("幫我挑一部", { exact: true }).click(); await p.locator(".lk-g").waitFor(); };
const runs = [];
runs.push((async () => {
  const p = await start({ pickNowTourSeen: 0 }); await SHOTS.now.go(p);
  await p.locator(".tour-tip").waitFor({ timeout: 12000 }).catch(() => 0); ok("第一次：示範打亮按鈕", (await p.locator(".tour-tip").innerText().catch(() => "")).includes("幫我挑一部"));
  await p.locator(".tour-next").click(); await p.waitForTimeout(400); ok("看過就不再示範", await p.evaluate(() => JSON.parse(localStorage.getItem("movie-schedule:settings")).pickNowTourSeen > 0));
  await p.context().close();
})());
runs.push((async () => {
  const p = await start(); await SHOTS.now.go(p); await pick(p);
  const cells = await p.locator(".lk-g .fs-c").allInnerTexts(), n = Number(cells[0].match(/(\d+) 部/)[1]);
  ok("選單：第一個「都可以」、每一種都有部數、沒有 0 部的", cells[0].startsWith("都可以") && cells.every((x) => /[1-9]\d* 部/.test(x)), cells);
  await p.locator(".lk-g .fs-c").first().click(); await p.locator(".pk-card").waitFor(); await p.waitForTimeout(500);
  const name = () => p.locator(".pk-t b").innerText(), y0 = (await p.locator(".pk-foot .btn").boundingBox()).y;
  const seen = [], ys = new Set();
  for (let i = 0; i < n; i++) {
    seen.push(await name()); ys.add(Math.round((await p.locator(".pk-foot .btn").boundingBox()).y));
    if (!(await p.locator(".now-hit .item").count())) ok("每一部都有場次", false, seen[i]);
    if (await p.getByText(/^看其他 \d+ 場$/).count()) { const c = await p.locator(".now-hit .item").count(); await p.getByText(/^看其他 \d+ 場$/).click(); await p.waitForTimeout(300); ok("看其他場次：在原地展開", (await p.locator(".now-hit .item").count()) > c - 1); }
    await p.evaluate(() => scrollTo(0, 9999));
    await p.getByText("換一部", { exact: true }).click(); await p.getByText(`第 ${((i + 1) % n) + 1} 部`).first().waitFor();
  }
  await p.waitForTimeout(300); ok("換一部：回到最上面", (await p.evaluate(() => scrollY)) === 0);
  ok("換一部：輪完才重複，按鈕不會跑掉", new Set(seen).size === n && (await name()) === seen[0] && ys.size === 1 && ys.has(Math.round(y0)), [seen, [...ys]]);
  await p.locator(".now-hit .item").first().click(); await p.locator(".pk-card").waitFor({ state: "detached" }); ok("點場次到確認行程", (await p.locator("#root").innerText()).includes("行事曆"), (await p.locator("#root").innerText()).slice(0, 200));
  await p.locator(".back").last().click(); await p.locator(".pk-card").waitFor(); ok("返回還是同一部", (await name()) === seen[0]);
  await p.locator(".pk-w").click(); await p.locator(".lk-g .fs-c").nth(1).click(); await p.waitForTimeout(500);
  ok("換類型：在原地重挑", (await p.locator(".pk-w").innerText()).startsWith(cells[1].split("\n")[0]), await p.locator(".pk-w").innerText());
  await p.locator(".back").last().click(); await p.locator(".lk-2").waitFor(); ok("返回一次就是找到的場次", true);
  await p.getByText("全部收合").click(); await p.waitForTimeout(400); ok("全部收合照舊能用", !(await p.locator(".now-hit .item").count()) && (await p.getByText("全部展開").count()) === 1);
  await p.context().close();
})());
runs.push((async () => {
  const p = await start({}, false); await p.getByText("先不用", { exact: true }).click(); await SHOTS.now.go(p); await pick(p); ok("沒登入也能挑", (await p.locator(".lk-g .fs-c").count()) > 1);
  await p.goBack(); await p.locator(".nq-days").waitFor(); await p.locator(".nq-day").nth(1).click(); await p.locator(".nq-day").first().click(); await p.locator(".nq-gobtn").click(); await p.locator(".lk-2").waitFor(); await settle(p, 1000);
  ok("面板開著按上一頁、改查明天：面板不會自己打開", !(await p.locator(".lk-g").count())); await pick(p); await p.locator(".lk-g .fs-c").first().click(); await p.locator(".pk-card").waitFor();
  const day = new Date(Date.now() + 32 * 3600e3), md = `${day.getUTCMonth() + 1}/${day.getUTCDate()}`; ok("挑的是這一次查的日期", (await p.locator(".bar").innerText()).includes(md), [md, await p.locator(".bar").innerText()]);
  await p.context().close();
})());
// 現正上映清單的入口：直接挑一部，日期、影城、想看什麼樣的在挑出來那一頁換
const films = async (p) => { await settle(p, 500); await p.locator(".tabbar button", { hasText: "電影" }).first().click(); await p.locator(".now-lucky .pf-btn").waitFor(); };
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("movie-schedule:settings")));
runs.push((async () => {
  const p = await start({ pickNowTourSeen: 0, filtTourSeen: 0 }); await films(p);
  await p.locator(".tour-tip").waitFor({ timeout: 12000 }).catch(() => 0); ok("現正上映：第一次先示範篩選", (await p.locator(".tour-tip").innerText().catch(() => "")).includes("國別、發行商、類別都在這裡"));
  await p.locator(".tour-next").click(); await p.waitForTimeout(400); ok("現正上映：接著示範「幫我挑一部」", (await p.locator(".tour-tip").innerText().catch(() => "")).includes("收藏影城"));
  await p.locator(".tour-next").click(); await p.waitForTimeout(400); ok("現正上映：看過就記下來", (await saved(p)).pickNowTourSeen > 0 && (await saved(p)).filtTourSeen > 0);
  await p.locator(".search input, input[type=search], .content input").first().fill("沙丘"); await p.waitForTimeout(1200); ok("搜尋中不放按鈕", !(await p.locator(".now-lucky").count()));
  await p.context().close();
})());
runs.push((async () => {
  const p = await start(); await films(p); await p.locator(".now-lucky .pf-btn").click(); await p.locator(".pk-card").waitFor(); await settle(p, 800);
  const pills = () => p.locator(".fp .fp-t").allInnerTexts(), name = () => p.locator(".pk-t b").innerText();
  ok("按一下就有一部，預設收藏影城", /^(今天|明天),收藏影城,想看什麼樣的$/.test((await pills()).join()), await pills());
  ok("有場次可以點", (await p.locator(".now-hit .item").count()) > 0);
  const was = await name(); await p.getByText("換一部", { exact: true }).click(); await p.getByText("第 2 部").waitFor(); ok("換一部", (await name()) !== was);
  await p.locator(".fp").nth(0).click(); await p.locator(".lk-3 .fs-c").nth(1).click(); await p.locator(".lk-3").waitFor({ state: "detached" }); await p.locator(".pk-card, .note").first().waitFor(); await settle(p, 800);
  const tm = new Date(Date.now() + 32 * 3600e3), md = `${tm.getUTCMonth() + 1}/${tm.getUTCDate()}`, nx = new Date(+tm + 864e5); ok("換明天：場次是明天的", (await pills())[0] === "明天" && ((t) => t.includes(md) || (t.includes(`${nx.getUTCMonth() + 1}/${nx.getUTCDate()}（`) && t.includes("凌晨")))(await p.locator(".now-hit .item").first().innerText()), await p.locator(".content").innerText());
  await p.locator(".fp").nth(1).click(); await p.locator(".lk-3 .fs-c", { hasText: "收藏影城" }).click(); await p.locator(".sh-r").click(); await p.waitForTimeout(300); ok("一個都沒選按完成：面板留著", await p.locator(".lk-3").count() === 1 && (await p.locator(".lk-3 .fs-c.on").count()) === 0);
  await p.locator(".lk-3 .fs-c", { hasText: "高雄市" }).click(); await p.locator(".sh-r").click(); await p.locator(".lk-3").waitFor({ state: "detached" }); await settle(p, 1500);
  ok("換高雄市：記在這台裝置", (await pills()).slice(0, 2).join() === "明天,高雄市" && (await saved(p)).luckAt === "高雄市", await pills());
  // 可複選：勾的時候不重找，收起面板（不按完成）也算數
  const only = await p.locator(".content").innerText(); await p.locator(".fp").nth(1).click(); await p.locator(".lk-3 .fs-c", { hasText: "台南市" }).click(); await p.waitForTimeout(300);
  ok("複選：兩個都亮、還沒重找", (await p.locator(".lk-3 .fs-c.on b").allInnerTexts()).join() === "台南市,高雄市" && (await saved(p)).luckAt === "高雄市", only.slice(0, 100));
  await p.locator(".sh-bg").click({ position: { x: 20, y: 20 } }); await p.locator(".lk-3").waitFor({ state: "detached" }); await p.locator(".pk-card").waitFor(); await settle(p, 1500);
  ok("複選：收起面板就套用", (await pills())[1] === "台南市、高雄市" && (await saved(p)).luckAt === "台南市,高雄市", await pills());
  await p.locator(".fp").nth(1).click(); await p.locator(".lk-3 .fs-c", { hasText: "台南市" }).click(); await p.locator(".sh-r").click(); await p.locator(".lk-3").waitFor({ state: "detached" }); await p.locator(".pk-card").waitFor(); await settle(p, 1500); ok("取消一個：剩高雄市", (await pills())[1] === "高雄市", await pills());
  await p.locator(".fp").nth(2).click(); await p.locator(".lk-g .fs-c").nth(1).click(); await p.waitForTimeout(600); const mood = (await pills())[2]; ok("換想看什麼樣的：變藍、寫選了什麼", mood !== "想看什麼樣的" && (await p.locator(".fp.on").count()) === 1, mood);
  await p.locator(".now-hit .item").first().click(); await p.locator(".pk-card").waitFor({ state: "detached" }); await p.locator(".back").last().click(); await p.locator(".pk-card").waitFor(); ok("看場次再返回：條件還在", (await pills()).join() === `明天,高雄市,${mood}`, await pills());
  await p.locator(".fp").nth(1).click(); await p.locator(".lk-3").waitFor(); await p.goBack(); await p.locator(".now-lucky").waitFor(); await p.waitForTimeout(600); ok("面板開著按上一頁：清單上不會跳出面板", !(await p.locator(".sh").count()));
  await p.context().close();
})());
runs.push((async () => { // 快半夜了：今天的都開演了，直接挑明天的
  const p = await start({ favorites: ["eslite", "spot-hs", "spot-taipei"] }); await films(p);
  const day = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); await p.clock.setFixedTime(new Date(day + "T23:58:00+08:00"));
  await p.locator(".now-lucky .pf-btn").click(); await p.locator(".pk-card, .note").first().waitFor(); await settle(p, 800);
  ok("今天的都開演了：改挑明天並說一聲", (await p.locator(".fp-t").first().innerText()) === "明天" && (await p.locator(".content").innerText()).includes("今天的場次都開演了，改挑明天的"), await p.locator(".content").innerText());
  await p.context().close();
})());
runs.push((async () => { // 全台：片比收藏影城多；不跟其他的一起勾
  const p = await start(); await films(p); await p.locator(".now-lucky .pf-btn").click(); await p.locator(".pk-card").waitFor(); await settle(p, 800);
  const total = async () => Number((await p.getByText(/第 \d+ 部，共 \d+ 部/).innerText()).match(/共 (\d+) 部/)[1]), on = async () => (await p.locator(".lk-3 .fs-c.on b").allInnerTexts()).join(), cell = (t) => p.locator(".lk-3 .fs-c", { hasText: t }).click(), n0 = await total();
  await p.locator(".fp").nth(1).click(); await cell("台北市"); await cell("全台"); await p.waitForTimeout(300); ok("選全台：其他的取消", (await on()) === "全台", await on());
  await cell("高雄市"); await p.waitForTimeout(300); ok("再選別的：全台取消", (await on()) === "高雄市", await on());
  await cell("全台"); await p.waitForTimeout(300); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT }); await p.locator(".sh-r").click(); await p.locator(".lk-3").waitFor({ state: "detached" }); await p.locator(".pk-card").waitFor({ timeout: 60000 }); await settle(p, 1500);
  const n1 = await total(); ok("全台：記在這台裝置、片比收藏影城多", (await p.locator(".fp-t").nth(1).innerText()) === "全台" && (await saved(p)).luckAt === "all" && n1 > n0, [n0, n1]); console.log(`  收藏影城 ${n0} 部、全台 ${n1} 部`);
  await p.context().close();
})());
runs.push((async () => { // 沒有收藏影城、拿不到位置
  const p = await start({ favorites: [] }); await films(p); await p.locator(".now-lucky .pf-btn").click(); await p.locator(".lk-3").waitFor(); ok("沒有收藏影城：先問在哪裡看", !(await p.locator(".lk-3").innerText()).includes("收藏影城"));
  await p.locator(".lk-3 .fs-c", { hasText: "附近" }).click(); await p.locator(".sh-r").click(); await p.locator(".fbar .fp").nth(1).waitFor(); await p.getByText(/位置/).first().waitFor(); ok("拿不到位置：寫原因、照樣可以換影城", (await p.locator(".fp").nth(1).innerText()).includes("附近"));
  await p.locator(".fp").nth(1).click(); await p.locator(".lk-3 .fs-c[data-act]", { hasText: "台北市" }).click(); await p.locator(".sh-r").click(); await p.locator(".pk-card").waitFor(); ok("附近加台北市：拿不到位置照樣挑得到，並說一聲", (await p.locator(".content").innerText()).includes("附近的影城沒有列入") && (await p.locator(".fp-t").nth(1).innerText()) === "附近 10 間、台北市", await p.locator(".content").innerText());
  await p.context().close();
})());
runs.push((async () => { // 拿得到位置（人在高雄）：附近加台北市，兩邊都找得到
  const p = await start({ luckAt: "near,台北市" }); await p.context().grantPermissions(["geolocation"]); await p.context().setGeolocation({ latitude: 22.6273, longitude: 120.3014 });
  await films(p); await p.locator(".now-lucky .pf-btn").click(); await p.locator(".pk-card").waitFor(); await settle(p, 800);
  let km = 0, far = 0;
  for (let i = 0; i < 25 && !(km && far); i++) {
    const more = p.getByText(/^看其他 \d+ 場$/); if (await more.count()) { await more.click(); await p.waitForTimeout(200); }
    for (const t of await p.locator(".now-hit .item").allInnerTexts()) /公里|公尺|km/i.test(t) ? km++ : far++;
    await p.getByText("換一部", { exact: true }).click(); await p.waitForTimeout(200);
  }
  ok("附近加台北市：附近的（有距離）和台北市的都有", km && far && !(await p.locator(".content").innerText()).includes("沒有列入"), [km, far]);
  await p.context().close();
})());
await Promise.all(runs.map((r) => r.catch((e) => ok("中途停了：" + e.message.split("\n").slice(0, 4).join(" "), false)))); await b.close();
console.log(bad ? bad + " 項不對" : "全部通過"); process.exit(bad ? 1 : 0);
