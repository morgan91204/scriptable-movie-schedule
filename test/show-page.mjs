// 特別場回報的審核頁：一組一組審、送出的內容、點掉的場次接著看、跳過、不採用和拿掉標示先問、讀不到場次。資料是假的，不上網。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/show-page.mjs [網址]
import { createRequire } from "node:module";
import { adminDemo, adminRoute } from "../tools/admin-demo.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/", b = await chromium.launch(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const D = new Date(Date.now() + 32 * 36e5).toISOString().slice(0, 10);
const official = { updated: Date.now(), ident: {}, cinemas: { "spot-taipei": { schedules: { [D]: [
  { title: "沙丘:第三部", runtime: 150, versions: [{ label: "數位 英語", times: ["10:30", "14:00", "19:00"] }] },
  { title: "孤味", runtime: 120, versions: [{ label: "特別場 數位", times: ["13:00"] }] },
  { title: "西元0年", runtime: 100, versions: [{ label: "數位", times: ["15:00"] }] }] } } } };
const s = (title, k, t, e, more = {}) => ({ c: "spot-taipei", d: D, t, k, l: "數位", title, cn: "光點台北", n: Object.values(e).reduce((a, x) => a + x, 0), e, x: [], ...more });
const shows = { on: [], pend: [
  s("沙丘:第三部", "沙丘第三部", "10:30", { poster: 2, gift: 1 }, { l: "數位英語", x: ["粉專說會送海報"] }), s("沙丘:第三部", "沙丘第三部", "14:00", { poster: 1 }, { l: "數位英語" }),
  s("孤味", "孤味", "13:00", { no: 1 }), s("西元0年", "西元0年", "15:00", { special: 1, "t:映後座談場": 1 }), s("沒有這一部", "沒有這一部", "20:00", { fan: 1 }), s("別間的", "別間的", "20:00", { fan: 1 }, { c: "no-such", cn: "不存在的影城", d: D }),
] };
const c = await b.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 } });
await c.addInitScript(() => {
  localStorage.setItem("movie-schedule:settings", JSON.stringify({ installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, badgeTourSeen: 1, testAsk: { n: 2, at: Date.now(), done: true } }));
  localStorage.setItem("ms:sync-token", "0".repeat(64)); localStorage.setItem("ms:sync-name", "測試");
});
await c.route((x) => x.hostname !== "localhost" || x.pathname.startsWith("/api/"), (r) => { const u = decodeURIComponent(r.request().url()), cors = { "access-control-allow-origin": "*" }; return /\/official\.json/.test(u) ? r.fulfill({ headers: cors, json: official }) : /\/v2\/genre-over/.test(u) ? r.fulfill({ headers: cors, json: { over: {}, posters: {}, idents: {}, ev: [] } }) : /\/api\//.test(u) && !/\/api\/fetch/.test(u) ? r.fulfill({ json: { ok: true, list: [], flagged: {}, recent: [], flows: [], user: { name: "測試", color: "blue" }, counts: {}, admin: true } }) : r.abort(); });
const p = await c.newPage(), errs = [], sent = []; p.on("pageerror", (e) => errs.push(e.message));
p.on("request", (r) => { if (/sync\/admin$/.test(r.url())) { const q = (r.postDataJSON() || {}).body || {}; if (/^show/.test(q.op)) sent.push(q); } });
await adminRoute(p, adminDemo(undefined, false, shows));
const film = (t) => p.locator("#root .lg-film .title", { hasText: t }).waitFor({ timeout: 25000 }), main = p.locator(".gr-foot .btn").last(), no = p.locator(".gr-foot .btn").first(), text = () => p.locator("#root .content").innerText(), sub = () => p.locator("#root .bar").innerText();
const chip = (t) => p.locator(".gr-chips button").filter({ hasText: new RegExp(`^${t}$`) }), last = () => sent.filter((q) => q.op !== "shows").pop() || {}, label = (t) => main.filter({ hasText: t }).waitFor({ timeout: 5000 });
await p.goto(url + "?tab=adminshows");
const at = async () => p.locator("#root .lg-film .title").innerText();
await p.locator("#root .lg-film").waitFor({ timeout: 25000 });
const to = async (t) => { for (let i = 0; i < 6 && !(await at()).includes(t); i++) { const was = await at(); await p.locator("#root .bar-save").click(); await p.waitForFunction((x) => document.querySelector("#root .lg-film .title")?.textContent !== x, was, { timeout: 25000 }); } };
ok("同影城同天同片的併成一組", /還有 5 組/.test(await sub()), await sub());
await to("沙丘");
ok("寫現在是什麼、幾人說、補充說明", /一般場 → 海報場/.test(await text()) && /2 人說是海報場、1 人說是特典場/.test(await text()) && /「粉專說會送海報」/.test(await text()), await text());
await label("標成海報場（2 場）");
await chip("14:00").click(); await label("標成海報場（1 場）");
await p.locator("#root .lg-film").click(); await p.waitForFunction(() => !document.querySelector("#root .gr-foot")); await p.locator("#root .bar .back").click(); await film("沙丘");
ok("從電影頁回來還在同一組", /還有 5 組/.test(await sub()));
await label("標成海報場（1 場）"); await main.dblclick();
await p.locator(".gr-chips button", { hasText: "10:30" }).waitFor({ state: "detached" });
ok("只送沒點掉的、只送一次", sent.filter((q) => q.op === "show-set").length === 1 && last().e === "poster" && last().s.length === 1 && last().s[0].t === "10:30", last());
ok("點掉的那一場接著看", (await at()).includes("沙丘") && (await chip("14:00").count()) === 1);
await chip("特典場").click(); await label("標成特典場"); await main.click();
await p.waitForFunction(() => !/沙丘/.test(document.querySelector("#root .lg-film .title")?.textContent || ""));
ok("可以改標別種", last().e === "gift" && last().s[0].t === "14:00", last());
await to("孤味"); await label("改回一般場");
ok("不是特別場：寫特別場 → 一般場", /特別場 → 一般場/.test(await text()), await text());
await main.click(); await p.waitForFunction(() => !/孤味/.test(document.querySelector("#root .lg-film .title")?.textContent || "")); ok("送出不是特別場", last().e === "no", last());
await to("西元0年"); await label("先選要標成什麼"); const n0 = sent.length; await main.click(); await p.waitForTimeout(300);
ok("一樣多票：沒選不會送", sent.length === n0 && /一般場 → ？/.test(await text()), await text());
await chip("映後座談場").click(); await label("標成映後座談場"); await main.click(); await p.waitForFunction(() => !/西元/.test(document.querySelector("#root .lg-film .title")?.textContent || "")); ok("自己填的名稱照原樣送", last().e === "t:映後座談場", last());
await to("沒有這一部"); ok("場次表沒有這一場會說", /現在的場次表沒有這一場/.test(await text()), await text());
await no.click(); await p.getByRole("button", { name: "先不要" }).click(); await p.locator(".dlg").waitFor({ state: "detached" }); ok("不採用先問，取消就不送", !sent.some((q) => q.op === "show-drop"));
await no.click(); await p.locator(".dlg .danger[data-act]").click(); await film("別間的"); ok("不採用送出", last().op === "show-drop" && last().s[0].title === "沒有這一部", last());
ok("讀不到就說讀不到，不說沒有", /讀不到這間影城現在的場次/.test(await text()) && !/場次表沒有/.test(await text()), await text());
await no.click(); await p.locator(".dlg .danger[data-act]").click(); await p.getByText("都處理完了").waitFor();
await p.locator("#root .item", { hasText: "已經標好的" }).click(); await p.locator("#root .item", { hasText: "映後座談場" }).waitFor();
ok("標好的列得出來", (await p.locator("#root .item").count()) === 4, await text());
await p.locator("#root .item", { hasText: "映後座談場" }).click(); ok("拿掉先問", !sent.some((q) => q.op === "show-set" && q.e === "")); await p.locator(".dlg .danger[data-act]").click(); await p.locator("#root .item", { hasText: "映後座談場" }).waitFor({ state: "detached" });
ok("拿掉標示送出", last().op === "show-set" && last().e === "" && last().s[0].title === "西元0年", last());
const n1 = sent.filter((q) => q.op === "shows").length; await p.locator("#root .bar .back").click(); await p.getByText("都處理完了").waitFor(); ok("拿掉標示後返回會重讀", sent.filter((q) => q.op === "shows").length === n1 + 1);
ok("沒有程式錯誤", !errs.length, errs);
await b.close(); console.log(bad ? `${bad} 項沒過` : "全部通過"); process.exit(bad ? 1 : 0);
