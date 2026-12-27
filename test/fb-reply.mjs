// 意見回饋：使用者接在站長的回覆後面補充。伺服器規則＋畫面（畫面接真的伺服器程式，不是假資料）。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/fb-reply.mjs [網址] [截圖資料夾]
import { DatabaseSync } from "node:sqlite"; import { createRequire } from "node:module";
import { PushHub } from "../web/push.js";
let bad = 0; const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `：${JSON.stringify(a)}，應該是 ${JSON.stringify(b)}`}`); };
const D = "a".repeat(32), D2 = "b".repeat(32);
function make() {
  const kv = new Map(), db = new DatabaseSync(":memory:"), pushed = [];
  const sql = { exec: (q, ...a) => { const s = db.prepare(q), rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows, one: () => rows[0], [Symbol.iterator]: () => rows[Symbol.iterator]() }; } };
  const h = new PushHub({ storage: { sql, delete: async (k) => kv.delete(k), get: async (k) => (Array.isArray(k) ? new Map(k.filter((x) => kv.has(x)).map((x) => [x, structuredClone(kv.get(x))])) : structuredClone(kv.get(k))), put: async (k, v) => { if (typeof k === "object") for (const x in k) kv.set(x, structuredClone(k[x])); else kv.set(k, structuredClone(v)); }, list: async (o) => new Map([...kv].filter(([k]) => k.startsWith(o.prefix))) }, waitUntil() {}, blockConcurrencyWhile: (f) => f() }, {});
  h.adminPush = async (n) => { pushed.push(n); return 0; };
  const call = async (p, b) => { const r = await h.feedback("/feedback/" + p, b); return { st: r.status, ...(await r.json()) }; }, adm = async (b) => { const r = await h.adminFeedback(b); return { st: r.status, ...(await r.json()) }; };
  return { kv, pushed, call, adm };
}
{
  const { kv, pushed, call, adm } = make(), one = async () => (await call("mine", { d: D })).list[0];
  await call("send", { d: D, cat: "bug", text: "打字會被鍵盤擋住", plat: "ios-app", ver: "1" }); const id = (await one()).id, re = (text, d = D) => call("reply", { d, id, text });
  eq("站長還沒回覆：不能補充", (await re("在嗎")).st, 409);
  await adm({ op: "update", id, status: "doing", reply: "" }); eq("只改狀態、沒寫回覆：還不能補充", (await re("在嗎")).st, 409);
  await adm({ op: "update", id, status: "done", reply: "修好了，請更新" }); pushed.length = 0;
  eq("別台裝置不能回", (await re("我也要", D2)).st, 404); eq("空白、太長不收", [(await re("  ")).st, (await re("字".repeat(501))).st], [400, 400]);
  await re("還是不行"); let f = await one();
  eq("已處理的回到待處理，接在同一則", [f.status, f.log.map((e) => e.by || "站長"), f.reply], ["new", ["站長", "站長", "u"], "修好了，請更新"]);
  eq("通知管理員，點了開那一則", [pushed.length, pushed[0].body, pushed[0].url], [1, "還是不行", "/?tab=adminfb&fb=" + id]);
  await re("還是不行"); eq("同樣的內容重送：不多一筆、不再通知", [(await one()).log.length, pushed.length], [3, 1]);
  await re("第二句"); await re("第三句"); eq("連續 3 次後要等站長", (await re("第四句")).st, 409);
  const seen = (await one()).log[1].at; eq("寫回覆時對方又補充了：先擋下來", (await adm({ op: "update", id, status: "done", reply: "好", last: seen })).st, 409);
  const u = (await one()).log[2].at; await adm({ op: "update", id, unlog: u }); eq("使用者寫的不能被收回", (await one()).log.some((e) => e.at === u), true);
  await adm({ op: "update", id, status: "wont", reply: "這個做不到" }); await re("那我再想想"); f = await one(); eq("暫不處理的維持原樣，照樣通知", [f.status, pushed.length], ["wont", 4]);
  eq("管理員清單看得出誰寫的、待處理數不變", await adm({ op: "list" }).then((r) => [r.list[0].log.at(-1).by, r.open]), ["u", 0]);
  await adm({ op: "update", id, unlog: f.log.find((e) => e.status === "wont" && !e.by).at }); eq("收回站長那筆，補充還在", (await one()).log.at(-1).text, "那我再想想");
  for (let i = 0; i < 6; i++) { await adm({ op: "update", id, status: "doing", reply: "第" + i }); await re("回" + i); }
  await adm({ op: "update", id, status: "doing", reply: "x" }); eq("一天 10 次", (await re("第十一次")).st, 429);
  // 舊格式（沒有 log 的回饋）也能補充
  kv.set("f:old-1", { id: "old-1", d: D2, cat: "idea", text: "舊的一則", at: 1, status: "done", reply: "以前的回覆", rat: 5 }); kv.set("fd:" + D2, ["old-1"]);
  eq("舊格式的回饋也能補充", (await call("reply", { d: D2, id: "old-1", text: "謝謝" })).list[0].log.map((e) => e.text), ["以前的回覆", "謝謝"]);
  await adm({ op: "delete", id }); eq("被刪掉的說一聲", [(await re("喂")).error], ["這則回饋已經不在了"]);
}
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/", shots = process.argv[3] || "", b = await chromium.launch(), T = 500;
await Promise.all([[390, 844, 0, 0], [320, 640, 1, 0], [1024, 800, 0, 0], [320, 700, 0, 1.5]].map(async ([w, h, dark, size]) => { // 四種寬度同時跑
  const S = make(), c = await b.newContext({ serviceWorkers: "block", viewport: { width: w, height: h }, colorScheme: dark ? "dark" : "light" }), tag = `${w}${size ? "大字" : ""}`;
  let mode = "";
  await c.addInitScript((z) => {
    const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "stream", "fest", "invite", "less", "log", "month", "people", "record", "text", "time", "os"].map((k) => [k + "TourSeen", 1]));
    if (!localStorage.getItem("movie-schedule:settings")) localStorage.setItem("movie-schedule:settings", JSON.stringify({ ...seen, ...(z ? { textSize: z } : {}), installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true } }));
  }, size);
  await c.route((x) => x.hostname !== "localhost" || x.pathname.startsWith("/api/"), async (r) => {
    const p = new URL(r.request().url()).pathname, i = p.indexOf("/api/feedback/"); if (i < 0) return r.abort();
    const op = p.slice(i + 14); if (op === "reply" && mode === "off") return r.abort();
    const { st, ...body } = await S.call(op, JSON.parse(r.request().postData())); if (op === "reply" && mode === "lost") return r.abort(); return r.fulfill({ status: st, json: body });
  });
  const p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  const shot = (n) => (shots ? p.screenshot({ path: `${shots}/${n}-${tag}.png` }) : 0), said = () => p.locator("#root .fb-say").allInnerTexts(), off = () => p.locator(".bar-save").evaluate((e) => e.classList.contains("off")), ta = p.locator('textarea[name="fr"]');
  await p.goto(url + "?tab=feedback"); await p.waitForSelector(".fb-area"); await p.waitForTimeout(T);
  await p.locator(".fb-cats button").first().click(); await p.waitForTimeout(T); await p.locator("#root textarea").fill("打字會被鍵盤擋住"); await p.locator("#root .nt-form > .btn").click(); await p.waitForTimeout(T);
  eq(`${tag}：站長還沒回覆，沒有「回覆」`, await p.locator(".fb-re").count(), 0);
  const id = [...S.kv.keys()].find((k) => k.startsWith("f:")).slice(2); await S.adm({ op: "update", id, status: "done", reply: "已經修好了，請到設定最下面按「檢查更新」。" });
  await p.goto(url + "?tab=feedback"); await p.waitForSelector(".fb-re"); await p.waitForTimeout(1900);
  eq(`${tag}：第一次示範「回覆」`, await p.locator(".tour b").innerText(), "可以接著回覆站長"); await shot("1tour"); await p.locator(".tour-next").click(); await p.waitForTimeout(T); await shot("2list");
  await p.locator('textarea[name="t"]').fill("另一則寫到一半"); await p.locator(".fb-re").click(); await p.waitForTimeout(T);
  eq(`${tag}：回覆頁一開始不能送`, await off(), true); await p.locator(".bar-save").click(); await p.waitForTimeout(300); eq(`${tag}：按了說缺什麼`, await p.locator(".fbr-why").innerText(), "還沒寫內容。"); await shot("3empty");
  await ta.fill("還是看不到字"); eq(`${tag}：寫了就能送、紅字收起`, [await off(), await p.locator(".fbr-why").isVisible()], [false, false]); await shot("4typed");
  await p.locator(".back").click(); await p.waitForTimeout(T); eq(`${tag}：沒送就返回先問`, await p.locator(".dlg b").first().innerText(), "要送出這則回覆嗎？"); await p.locator(".dlg button", { hasText: "繼續寫" }).click(); await p.waitForTimeout(T); eq(`${tag}：繼續寫，字還在`, await ta.inputValue(), "還是看不到字");
  mode = "off"; await p.locator(".bar-save").click(); await p.waitForTimeout(T); eq(`${tag}：斷線留在原頁、字還在`, [await ta.inputValue(), /沒有送出/.test(await p.locator(".fbr-why").innerText())], ["還是看不到字", true]); eq(`${tag}：錯誤說明沒有英文`, /[a-z]{3}/i.test(await p.locator(".fbr-why").innerText()), false); await shot("5fail");
  mode = "lost"; await p.locator(".bar-save").click(); await p.waitForTimeout(T); mode = ""; await p.locator(".bar-save").click(); await p.waitForTimeout(T + 300);
  eq(`${tag}：存進去了但回應不見，再按一次只有一筆`, await said(), ["已經修好了，請到設定最下面按「檢查更新」。", "還是看不到字"]);
  eq(`${tag}：回到清單，另一則寫到一半的還在`, await p.locator('textarea[name="t"]').inputValue(), "另一則寫到一半"); await p.locator(".nt-list").last().scrollIntoViewIfNeeded(); await shot("6done");
  for (const x of ["第二句", "第三句"]) { await p.locator(".fb-re").click(); await p.waitForTimeout(T); await ta.fill(x); await p.locator(".bar-save").click(); await p.waitForTimeout(T + 200); }
  eq(`${tag}：三次後改寫「站長回覆後可以再補充」`, [await p.locator(".fb-re").count(), await p.locator(".fb-wait").innerText()], [0, "站長回覆後可以再補充。"]);
  eq(`${tag}：沒有程式錯誤、沒有橫向捲動`, [errs, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)], [[], false]); await c.close();
}));
await b.close(); console.log(bad ? `✗ ${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
