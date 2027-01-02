// 管理員專區「貼文管理」「被檢舉的片單」「意見回饋」：一次處理一件、刪除先問、跳過不送、草稿不會不見；「海報特典」刪除先問。
// 資料是假的（tools/admin-demo.mjs），不上網。用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/admin-review.mjs [網址]
import { createRequire } from "node:module";
import { adminDemo } from "../tools/admin-demo.mjs";
const { chromium } = createRequire(import.meta.url)("playwright"), url = process.argv[2] || "http://localhost:8123/", b = await chromium.launch(); let bad = 0;
async function start(name, tag, search = "") {
  const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", `[${name}] ${n}`, v ? "" : JSON.stringify(more)); };
  const c = await b.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 } }), sent = [], errs = [], demo = adminDemo(), st = { down: false, late: null, bonus: [{ y: 2027, w: 1, v: 2, url: "https://www.threads.com/@demo/post/AAA" }], demo };
  await c.addInitScript(() => {
    const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "stream", "fest", "invite", "less", "listAdd", "log", "meetFilm", "meet", "month", "people", "record", "text", "time"].map((k) => [k + "TourSeen", 1]));
    localStorage.setItem("movie-schedule:settings", JSON.stringify({ ...seen, installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true } }));
    localStorage.setItem("ms:sync-token", "0".repeat(64)); localStorage.setItem("ms:sync-name", "測試");
  });
  await c.route((x) => x.hostname !== "localhost" || x.pathname.startsWith("/api/"), (r) => {
    const u = r.request().url(), m = u.match(/\/api\/sync\/(usage|admin|users|fb|admins)$/); let q = {}; try { q = r.request().postDataJSON() || {}; } catch (_) {}
    if (m) {
      const y = q.body || q;
      if (/^(hide|restore|delete|list-hide|list-clear|update)$/.test(y.op)) { if (st.down) return r.fulfill({ status: 500, json: { error: "伺服器忙" } }); sent.push([y.op, y.id || y.code, ...(y.op === "update" ? [y.unlog !== undefined ? "unlog" : y.status, y.reply || ""] : y.op === "list-hide" ? [y.on] : [])]); if (st.late) { const e = st.late; st.late = null; sent.pop(); return r.fulfill({ status: 409, json: { error: e } }); } }
      return r.fulfill({ json: demo.reply(m[1], q) || { ok: true } });
    }
    if (/bonus-del/.test(u)) { sent.push(["bonus-del"]); st.bonus = []; }
    if (/bonus/.test(u)) return r.fulfill({ json: { ok: true, list: st.bonus, posts: st.bonus } });
    return /\/api\//.test(u) ? r.fulfill({ json: { ok: true, list: [], user: { name: "測試", color: "blue" }, counts: {}, admin: true } }) : r.abort();
  });
  const p = await c.newPage(); p.setDefaultTimeout(12000); p.on("pageerror", (e) => errs.push(e.message));
  const open = (s = search) => p.goto(url + "?tab=admin" + (tag ? "&nt=" + encodeURIComponent(tag) : "") + s); if (!/^FB/.test(tag)) await open();
  const dlg = p.locator(".dlg"), t = { p, ok, sent, st, dlg, open, text: () => p.locator("#root .content").innerText(), bar: () => p.locator("#root .bar").innerText(), item: (x) => p.locator("#root .item", { hasText: x }), foot: (x) => p.locator(".rp-foot .btn", { hasText: x }), skip: () => p.locator("#root .bar-save").click(),
    see: (x) => p.locator("#root", { hasText: x }).waitFor().catch(async (e) => { console.log("  畫面：", name, x, (await p.locator("#root").innerText()).slice(0, 400).replace(/\n/g, "｜")); throw e; }), say: async (x) => { await dlg.getByRole("button", { name: x, exact: true }).click(); await dlg.waitFor({ state: "detached" }); }, done: async () => { ok("沒有程式錯誤", !errs.length, errs); await c.close(); } };
  return t;
}
const jobs = [
  async () => { // 貼文管理
    const t = await start("貼文", "admin:note:片"), { ok, sent, item, foot, p, dlg } = t; await t.see("劇透 2");
    ok("只列沒處理過的，別人還看得到的先", /還有 3 則/.test(await t.bar()) && /別人現在看得到/.test(await t.text()) && /電影兔/.test(await t.text()), await t.text());
    await item("刪除這則").click(); await dlg.waitFor(); ok("刪除先問，還沒送", /不能復原/.test(await dlg.innerText()) && !sent.length); await t.say("先不要"); await p.waitForTimeout(150); ok("「先不要」不送", !sent.length);
    t.st.down = true; await foot("隱藏").click(); await p.waitForTimeout(400); ok("送出失敗：留在同一則", /還有 3 則/.test(await t.bar())); t.st.down = false;
    await foot("沒問題").dblclick(); await t.see("你根本不懂電影"); ok("沒問題：只送一次、換下一則", String(sent) === "restore,11", sent);
    ok("留言寫得出來", /《孤味》的留言/.test(await t.text()));
    await t.skip(); await t.see("便宜電影票"); ok("自動隱藏的：按鈕換成恢復、維持", (await foot("維持隱藏").count()) === 1 && (await foot("恢復顯示").count()) === 1 && /別人現在看不到/.test(await t.text()) && !(await item("討論區").count()));
    await foot("維持隱藏").click(); await t.see("你根本不懂電影"); ok("跳過的還在", sent.length === 2 && String(sent[1]) === "hide,13", sent);
    await item("刪除這則").click(); await t.say("刪除"); await t.see("都處理完了"); ok("刪除送對那一則", String(sent[2]) === "delete,12", sent);
    await item("處理過的").click(); await t.see("湯婆婆"); ok("處理過的：剛隱藏的也在，不會再回到待處理", /便宜電影票/.test(await t.text()) && /已隱藏/.test(await t.text()));
    await p.locator(".nt", { hasText: "湯婆婆" }).getByText("刪除", { exact: true }).click(); await dlg.waitFor(); ok("清單裡刪除也先問", sent.length === 3); await t.say("先不要");
    await p.locator(".nt", { hasText: "買票找我" }).getByText("恢復顯示").click(); await p.waitForTimeout(600); ok("清單裡可以恢復，留在清單", String(sent[3]) === "restore,15" && /處理過的/.test(await t.bar()), sent);
    await p.locator("#root .bar .back").click(); await item("最近的貼文").click(); await t.see("沙蟲"); ok("最近的貼文", /夜貓子看片/.test(await t.text())); await t.done();
  },
  async () => { // 被檢舉的片單
    const t = await start("片單", ""), { ok, sent, item, foot, p } = t; await item("全部回報與審核").click(); await item("被檢舉的片單").click(); await t.see("看了會睡著的片");
    ok("列出裡面的片、只列沒隱藏的", /還有 2 份/.test(await t.bar()) && /被檢舉 2 次/.test(await t.text()) && (await p.locator(".ls-f").count()) === 4, await t.text());
    await foot("隱藏這份").click(); await t.see("便宜票加我"); ok("隱藏：換下一份", String(sent[0]) === "list-hide,AAAAAAAA,1", sent);
    await foot("沒問題").click(); await t.see("都處理完了"); ok("沒問題", String(sent[1]) === "list-clear,BBBBBBBB", sent);
    await item("已隱藏的").click(); await t.see("不適當的名字"); await item("看了會睡著的片").getByText("恢復").click(); await item("看了會睡著的片").waitFor({ state: "detached" }); ok("已隱藏的可以恢復", String(sent[2]) === "list-hide,AAAAAAAA,0", sent); await t.done();
  },
  async () => { // 意見回饋
    const t = await start("回饋", ""), { ok, sent, item, foot, p, dlg } = t; await item("全部回報與審核").click(); await item("意見回饋").click(); await t.see("海報是一片灰色");
    const area = p.locator("textarea[name=r]"), chip = (x) => p.locator(".fb-st button", { hasText: new RegExp(`^${x}$`) });
    ok("沒看過的、早送來的先", /還有 3 則/.test(await t.bar())); await foot("送出").click(); await p.waitForTimeout(300); ok("什麼都沒改：不送", !sent.length);
    await area.fill("已經修好了"); await chip("已處理").click(); ok("選狀態，打到一半的還在", (await area.inputValue()) === "已經修好了");
    await t.skip(); await t.see("照上映日期排"); ok("下一則是空的", (await area.inputValue()) === ""); await t.skip(); await t.see("全美戲院今天的場次"); ok("處理中的排最後", /收到，我查一下/.test(await t.text())); await t.skip(); await t.see("海報是一片灰色");
    ok("跳過再回來，草稿還在", (await area.inputValue()) === "已經修好了" && (await chip("已處理").getAttribute("aria-pressed")) === "true" && !sent.length);
    await p.locator("#root .bar .back").click(); await dlg.waitFor(); ok("沒送出就離開先問", /還沒送出/.test(await dlg.innerText())); await t.say("繼續寫");
    t.st.late = "對方剛剛又補充了，返回再點進來看"; await foot("送出").click(); await p.waitForTimeout(500); ok("對方剛補充：留在這一則、回覆還在", /海報是一片灰色/.test(await t.text()) && (await area.inputValue()) === "已經修好了", await t.text());
    await foot("送出").dblclick(); await t.see("照上映日期排"); ok("送出：只送一次、接下一則", String(sent) === "update,demo-fb-01,done,已經修好了", sent);
    await item("刪除這則回饋").click(); await dlg.waitFor(); ok("刪除先問", sent.length === 1); await t.say("先不要"); await item("刪除這則回饋").click(); await t.say("刪除"); await t.see("全美戲院今天的場次"); ok("刪除送對", String(sent[1]) === "delete,demo-fb-02", sent);
    await p.getByText("收回", { exact: true }).click(); await p.getByText("確定收回").click(); await p.waitForTimeout(500); ok("收回：留在這一則", String(sent[2]) === "update,demo-fb-03,unlog," && /全美戲院/.test(await t.text()) && !/收到，我查一下/.test(await t.text()), sent);
    await chip("處理中").click(); await foot("送出").click(); await t.see("都看過了"); ok("標成處理中：這一輪不再重複", String(sent[3]) === "update,demo-fb-03,doing,", sent);
    await item("全部回饋").click(); await t.see("謝謝你做這個"); await p.locator(".nt", { hasText: "謝謝你做這個" }).click(); await foot("送出").waitFor(); await area.fill("不客氣"); await foot("送出").click(); await t.see("3 則"); ok("從全部點進去：做完回清單", String(sent[4]) === "update,demo-fb-04,done,不客氣" && /全部回饋/.test(await t.bar()), [sent, await t.bar()]); await t.done();
    const u = await start("回饋兩邊", ""); await u.item("全部回報與審核").click(); await u.item("意見回饋").click(); await u.see("海報是一片灰色"); await u.item("全部回饋").click(); await u.p.locator(".nt", { hasText: "海報是一片灰色" }).click(); await u.p.locator(".fb-st button", { hasText: /^已處理$/ }).click(); await u.foot("送出").click(); await u.p.waitForTimeout(600); await u.p.locator("#root .bar .back").click(); await u.see("照上映日期排"); u.ok("在全部回饋處理掉的，回來不會再出現", /還有 2 則/.test(await u.bar()), await u.bar());
    await u.item("全部回饋").click(); await u.p.locator(".nt", { hasText: "謝謝你做這個" }).click(); await u.foot("送出").waitFor(); await u.p.locator("#root .bar .back").click(); await u.see("4 則"); u.st.demo.reply("fb", { body: { op: "update", id: "demo-fb-04", status: "new", reply: "" } }); await u.p.goto(url + "?tab=adminfb&fb=demo-fb-04"); await u.see("謝謝你做這個"); u.ok("看過又離開，之後對方補充：狀態照現在的，不算改過", (await u.p.locator(".fb-st .on").innerText()) === "已收到"); await u.p.locator("#root .bar .back").click(); await u.item("排程狀況").waitFor(); await u.done();
  },
  async () => { const t = await start("回饋通知", "FB"); await t.p.goto(url + "?tab=adminfb&fb=demo-fb-04"); await t.see("謝謝你做這個"); t.ok("從通知點進來：那一則排第一，處理過的也開得了", /還有 4 則/.test(await t.bar()), await t.bar()); await t.p.locator("#root .bar .back").click(); await t.item("排程狀況").waitFor(); t.ok("返回是管理員專區", /管理員專區/.test(await t.bar())); await t.done(); },
  async () => { const t = await start("海報特典", ""); await t.item("海報特典").click(); await t.see("第 2 版"); await t.p.locator("#root .item", { hasText: "第 2 版" }).getByText("刪除").click(); await t.dlg.waitFor(); t.ok("刪除先問", !t.sent.length && /第 1 週第 2 版/.test(await t.dlg.innerText())); await t.say("先不要"); t.ok("「先不要」不送", !t.sent.length); await t.p.locator("#root .item", { hasText: "第 2 版" }).getByText("刪除").click(); await t.say("刪除"); await t.p.waitForTimeout(500); t.ok("確定才刪", String(t.sent) === "bonus-del", t.sent); await t.done(); },
];
await Promise.all(jobs.map((j) => j().catch((e) => { bad++; console.log("✗ 沒跑完", e.message.slice(0, 300).replace(/\n/g, " "), (e.stack.match(/admin-review\.mjs:\d+:\d+/g) || []).join()); })));
await b.close(); console.log(bad ? `✗ ${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
