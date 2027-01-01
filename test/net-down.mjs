// 連不上網路：斷網、訊號卡住（送出去沒有回應）時，手機上存過的照樣看得到、標明是什麼時候的；沒開過的寫「連不上網路」；網路回來自己更新。
// 用手機 App 的樣子跑（程式在手機上，資料連正式網站的公開檔；寫入一律擋掉）。先 ./build.sh。執行：node test/net-down.mjs [截圖資料夾] [只跑名稱含這幾個字的]
import fs from "fs"; import path from "path";
import { launch, demo, settings } from "../tools/promo-shots.mjs";
const [, , OUT = "", only = ""] = process.argv; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const ROOT = new URL("../web/site", import.meta.url).pathname, T = { ".html": "text/html", ".js": "text/javascript", ".webp": "image/webp", ".css": "text/css", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
let bad = 0; const ck = (n, ok, why = "") => { if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + n + (ok ? "" : `：${why}`)); };
const b = await launch(), d = await demo(), H = 36e5;
const LOAD = "#root .loading,#boot,#root .skel", BAR = "#root .note.warn[role=status]", SAY = /^連不上網路，這是 \d+\/\d+ \d\d:\d\d 的資料$/;
async function phone(inn, scheme = "dark") {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme, locale: "zh-TW", timezoneId: "Asia/Taipei" }), st = { mode: "on", held: [] };
  await c.route("**/*", (r) => {
    const q = r.request(), u = new URL(q.url());
    if (u.hostname === "localhost") { const f = ROOT + (u.pathname === "/" ? "/index.html" : u.pathname); return fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || "application/octet-stream" }) : r.fulfill({ status: 404, body: "" }); }
    if (st.mode === "off") return r.abort("internetdisconnected");
    if (st.mode === "hang") return void st.held.push(r);
    if (/cloudflareinsights/.test(u.host)) return r.abort();
    if (q.method() !== "GET") return r.fulfill({ json: { ok: true }, headers: { "access-control-allow-origin": "*" } });
    return r.continue().catch(() => 0);
  });
  await c.addInitScript(([s, inn]) => { window.__API_BASE = "https://movietimetw.com"; try { if (!localStorage.getItem("movie-schedule:settings")) localStorage.setItem("movie-schedule:settings", JSON.stringify(s)); if (inn) { localStorage.setItem("ms:sync-token", "0".repeat(64)); localStorage.setItem("ms:sync-name", "小企鵝"); } } catch (_) {} }, [settings(d), inn]);
  return { c, st };
}
/** 換到一頁，量多久不再是「讀取中」 */
const go = async (p, sel, max = 25e3) => { const t = Date.now(); await sel.click({ timeout: 9000 }); await p.waitForTimeout(500); while (Date.now() - t < max && await p.locator(LOAD).count()) await p.waitForTimeout(200); return (Date.now() - t) / 1e3; };
const tab = (p, t) => p.locator(".tabbar button", { hasText: t }).first();
const text = async (p) => (await p.locator("#root").innerText()).replace(/\s+/g, " ");
async function run(name, { warm, mode, hours = 0, inn, back, scheme, max = 9 }) {
  const { c, st } = await phone(inn, scheme); let p = await c.newPage();
  if (warm) { // 平常連得上時逛過一輪
    await p.goto("https://localhost/"); await tab(p, "電影").waitFor(); await p.waitForTimeout(3500);
    await go(p, tab(p, "電影")); await p.waitForTimeout(3000); await go(p, p.locator("#root .item").first()); await p.waitForTimeout(3500);
  }
  await p.close(); st.mode = mode; p = await c.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); if (hours) await p.clock.install({ time: Date.now() + hours * H });
  const shot = (n) => (OUT ? p.screenshot({ path: `${OUT}/${name}-${n}.png` }) : 0), t0 = Date.now(); await p.goto("https://localhost/", { waitUntil: "commit" });
  await p.locator("#root .page").waitFor({ timeout: 20e3 }); while (Date.now() - t0 < 20e3 && await p.locator(LOAD).count()) await p.waitForTimeout(200);
  const s = (Date.now() - t0) / 1e3; ck(`${name}：首頁 ${s.toFixed(1)} 秒`, s < max, "太慢"); await shot("首頁");
  for (const t of ["電影"]) { // 影城不再是頁籤（換成影集，清單是另一份資料）：這裡只看電影
    const s = await go(p, tab(p, t)), x = await text(p), n = await p.locator("#root .item").count(), bar = await p.locator(BAR).allInnerTexts(); await p.waitForTimeout(400); await shot(t);
    ck(`${name}：${t} ${s.toFixed(1)} 秒`, s < (warm ? max : 20), "太慢");
    if (warm) { ck(`${name}：${t}有清單（${n} 列）`, n >= 20, x.slice(0, 160)); ck(`${name}：${t}標明「${bar[0] || ""}」`, bar.length === 1 && SAY.test(bar[0]), JSON.stringify(bar)); }
    else ck(`${name}：${t}寫連不上網路`, /連不上網路/.test(x), x.slice(0, 160));
    ck(`${name}：${t}沒有英文錯誤`, !/fail|fetch|network|abort/i.test(x), x.slice(0, 160));
  }
  if (warm) {
    await go(p, tab(p, "電影")); const s = await go(p, p.locator("#root .item").first()), x = await text(p); await p.waitForTimeout(600); await shot("電影頁");
    ck(`${name}：電影頁 ${s.toFixed(1)} 秒、有場次`, s < 20 && /\d\d:\d\d/.test(x.replace(/資料|的資料/g, "")) && !/出了點問題/.test(x), x.slice(0, 300));
    await p.getByText(/^查場次/).first().click(); await p.waitForTimeout(1500); while (await p.locator(LOAD).count()) await p.waitForTimeout(200); await shot("查場次");
    const y = await p.evaluate(() => document.querySelector("#root").innerText.replace(/\s+/g, " ")), day = new Date(Date.now() + (hours + 8) * H).toISOString().slice(0, 10), md = `${Number(day.slice(5, 7))}/${Number(day.slice(8))}`;
    ck(`${name}：查場次也標明`, SAY.test((await p.locator(BAR).allInnerTexts()).join()), "沒有那一行");
    ck(`${name}：查場次是今天（${md}）的`, y.includes(md) && !/出了點問題/.test(y), y.slice(0, 300));
    await go(p, tab(p, "首頁"));
  }
  if (back) { // 網路回來：不用做什麼，自己更新、那一行不見
    await go(p, tab(p, "電影")); st.mode = "on"; for (const r of st.held.splice(0)) r.abort().catch(() => 0);
    const ok = await p.locator(BAR).waitFor({ state: "detached", timeout: 22e3 }).then(() => 1, () => 0); await p.waitForTimeout(500); await shot("網路回來");
    ck(`${name}：網路回來，那一行自己不見`, ok && (await p.locator("#root .item").count()) >= 20, (await text(p)).slice(0, 200));
  }
  ck(`${name}：沒有程式錯誤`, !errs.length, errs.join("；")); await c.close();
}
const all = {
  斷網沒開過: { mode: "off" }, 卡住沒開過: { mode: "hang", max: 12 },
  斷網2小時: { warm: 1, mode: "off", hours: 2, back: 1 }, 斷網隔天: { warm: 1, mode: "off", hours: 30, scheme: "light" },
  卡住剛看過: { warm: 1, mode: "hang", hours: 0.6, inn: 1 }, 卡住2小時: { warm: 1, mode: "hang", hours: 2, back: 1 }, 卡住隔天: { warm: 1, mode: "hang", hours: 30 },
};
await Promise.all(Object.entries(all).filter(([k]) => k.includes(only)).map(([k, v]) => run(k, v).catch((e) => ck(k, false, e.message.slice(0, 300)))));
await b.close(); console.log(bad ? `\n${bad} 項不對` : "\n都通過"); process.exit(bad ? 1 : 0);
