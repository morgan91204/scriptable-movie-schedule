// 「現在可以看」結果頁的「幫我挑一部」實際點一遍：示範、選想看什麼樣的、換一部、換類型、開場次再回來、放到全部開演。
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
await Promise.all(runs.map((r) => r.catch((e) => ok("中途停了：" + e.message.split("\n").slice(0, 4).join(" "), false)))); await b.close();
console.log(bad ? bad + " 項不對" : "全部通過"); process.exit(bad ? 1 : 0);
