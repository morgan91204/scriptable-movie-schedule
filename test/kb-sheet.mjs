// 留言面板打字時：上緣讓開狀態列、輸入框貼在鍵盤上面、正在回覆的那一則看得到；鍵盤收起來就還原。鍵盤、瀏海都是模擬的。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/kb-sheet.mjs [網址] [截圖資料夾]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/", shots = process.argv[3] || "";
const b = await chromium.launch(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const KB = 396, now = Date.now(), T = "神隱少女";
const U = (name, emoji, color) => ({ name, emoji, color });
const text = "第一行寫一點看完的感想。\n第二行長一點，看看在比較窄的手機上會不會換行，換行之後還排不排得好。\n第三行。\n第四行也長一點，讓這則貼文超過鍵盤上面看得到的高度。\n第五行。\n第六行。";
const notes = [{ id: 1, at: now - 36e5, x: text, s: 8, r: 0, p: 3, by: U("小美", "🐱", "pink") }, ...[2, 3, 4, 5, 6, 7].map((id) => ({ id, at: now - 36e5 + id * 6e4, x: `第 ${id - 1} 則留言，寫一句話。`, r: 1, p: 0, by: U("阿哲", "🦊", "orange") }))];
const feed = [{ k: T, title: T, s: 8, x: text, sp: 0, seen: "", at: now - 36e5, by: U("小美", "🐱", "pink"), lk: { id: 1, n: 3, my: 0, c: 6 } }];
// 名稱、寬、高、狀態列、Home 橫條、鍵盤怎麼佔位置（vv = 只縮看得到的範圍；win = 整個視窗縮小，Android App）、滿版
for (const [name, w, h, top, bot, how, big] of [["iPhone", 393, 852, 59, 34, "vv", 0], ["iPhone 滿版", 393, 852, 59, 34, "vv", 1], ["窄版", 320, 690, 20, 0, "vv", 1], ["Android App", 390, 844, 32, 24, "win", 1], ["桌面", 1024, 800, 0, 0, "", 0]]) {
  const c = await b.newContext({ serviceWorkers: "block", viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 800, deviceScaleFactor: 2 });
  await c.addInitScript((o) => {
    const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "abroad", "stream", "fest", "invite", "less", "log", "meetFilm", "meet", "month", "people", "record", "text", "time"].map((k) => [k + "TourSeen", 1]));
    localStorage.setItem("movie-schedule:settings", JSON.stringify({ ...seen, installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, notifyNudgeOff: true, testAsk: { n: 2, at: Date.now(), done: true } }));
    localStorage.setItem("ms:sync-token", "0".repeat(64)); localStorage.setItem("ms:sync-name", "小企鵝");
    if (o.how !== "vv") return;
    const vv = new EventTarget(); let kb = 0; Object.defineProperties(vv, { height: { get: () => window.innerHeight - kb }, width: { get: () => window.innerWidth }, offsetTop: { get: () => 0 }, offsetLeft: { get: () => 0 }, pageTop: { get: () => 0 }, scale: { get: () => 1 } });
    Object.defineProperty(window, "visualViewport", { value: vv });
    const set = () => setTimeout(() => { const k = document.activeElement?.tagName === "TEXTAREA" ? o.KB : 0; if (k !== kb) { kb = k; vv.dispatchEvent(new Event("resize")); } }, 200);
    document.addEventListener("focusin", set); document.addEventListener("focusout", set);
  }, { how, KB });
  const user = { ...U("小企鵝", "🐧", "teal"), pub: true };
  const api = { me: { user, counts: { films: 1, notes: 1, following: 1, followers: 1 }, unread: 0 }, feed: { list: feed, following: 1, more: false, sug: [] }, mine: { list: [] }, notes: { notes, reported: [] }, badges: { n: 0, got: [], nu: [], mgot: [], nth: {}, gat: {} } };
  await c.route((x) => x.hostname !== "localhost" || x.pathname.startsWith("/api/"), (r) => { const u = new URL(r.request().url()), op = u.pathname.split("/").pop(); return u.pathname.startsWith("/api/social/") ? r.fulfill({ json: { ok: true, ...(api[op] || {}) } }) : /notes/.test(u.pathname) ? r.fulfill({ json: { ok: true, notes, reported: [] } }) : r.abort(); });
  const p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  const cdp = await c.newCDPSession(p); await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top, bottom: bot } });
  await p.goto(url); await p.waitForTimeout(2500);
  await p.locator(".tabbar button", { hasText: "社群" }).click(); await p.waitForTimeout(2500);
  const open = p.locator("#root [aria-label*=留言]").first();
  if (!(await open.count())) { ok(`${name}：找得到留言按鈕`, false, (await p.locator("#root").innerText()).slice(0, 300)); await c.close(); continue; }
  await open.click(); await p.waitForTimeout(1200);
  if (big) { const g = await p.locator(".sh-hd b").boundingBox(); await p.mouse.move(g.x + 20, g.y + 10); await p.mouse.down(); await p.mouse.move(g.x + 20, g.y - 150, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(600); }
  const at = () => p.evaluate(() => { const q = (s) => { const e = document.querySelector(s), r = e && e.getBoundingClientRect(); return r && r.height ? [Math.round(r.top), Math.round(r.bottom)] : null; }; return { see: Math.round(visualViewport.height), sh: q(".sh"), hd: q(".sh-hd"), body: q(".sh-body"), bar: q(".fc-bar"), cmp: q(".fc-cmp"), to: q(".fc.to") }; });
  const rest = await at(), pic = async (n) => shots && p.screenshot({ path: `${shots}/${name.replace(" ", "-")}-${n}.png` });
  await pic("a"); if (big) ok(`${name}：拉到滿版，上緣在狀態列下面`, rest.sh[0] >= top && rest.sh[0] <= top + 10, rest);
  const key = async (on) => { if (on) await p.locator(".fc-cmp textarea").click(); else await p.evaluate(() => document.activeElement.blur()); if (how === "win") await p.setViewportSize({ width: w, height: on ? h - KB : h }); await p.waitForTimeout(900); };
  await key(true); let s = await at(); await pic("b");
  if (how) {
    ok(`${name}：打字時上緣讓開狀態列`, s.sh[0] >= top + 8 && s.sh[0] <= top + 9, s);
    ok(`${name}：輸入框貼在鍵盤上面、上下留白一樣`, Math.abs(s.sh[1] - s.see) <= 1 && Math.abs(s.see - s.cmp[1] - 8) <= 1 && Math.abs(s.cmp[0] - s.bar[0] - 8) <= 2, s);
    ok(`${name}：還看得到貼文`, s.body[1] - s.body[0] >= 90, s);
  } else ok(`${name}：沒有鍵盤，面板不動`, String(s.sh) === String(rest.sh), s);
  await key(false); s = await at(); ok(`${name}：鍵盤收起來就還原`, String(s.sh) === String(rest.sh) && String(s.cmp) === String(rest.cmp), { rest, s });
  if (how) {
    await p.locator(".fc-ops button", { hasText: "回覆" }).nth(3).click(); await p.waitForTimeout(700); await key(true); s = await at(); await pic("c");
    ok(`${name}：正在回覆的那一則看得到`, s.to && s.to[0] >= s.body[0] - 1 && (s.to[1] <= s.body[1] + 1 || s.to[1] - s.to[0] > s.body[1] - s.body[0] - 16), s); // 比看得到的範圍還高的，露出開頭就好
  }
  ok(`${name}：沒有程式錯誤`, !errs.length, errs); await c.close();
}
await b.close(); console.log(bad ? `✗ ${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
