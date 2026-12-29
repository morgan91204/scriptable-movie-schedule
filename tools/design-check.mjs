// 視覺審查：把本機建好的網頁版（先跑 ./build.sh）在手機、平板、桌面寬度實際畫出來，截圖並照 DESIGN.md 量版面。
// node tools/design-check.mjs [頁面,…|all] [寬度,…] [light|dark|both] [截圖資料夾]
// 資料是正式網站的、帳號是虛構的示範帳號（tools/promo-shots.mjs），不會寫進正式網站。有要修的地方就結束碼 1。
import { launch, demo, open, settle, tab, ready, manyWatch, SHOTS } from "./promo-shots.mjs";
import { measure } from "./textsize-measure.mjs";
import { design } from "./design-measure.mjs";
import { ADMIN } from "./admin-shots.mjs";
import fs from "fs"; import path from "path"; import os from "os";

const [, , pp = "all", ww = "320,390,768,1280", mode = "both", out = "build/design-shots"] = process.argv;
const ROOT = process.env.DESIGN_ROOT || new URL("../web/site", import.meta.url).pathname, site = "https://movietimetw.com";
const TYPE = { ".html": "text/html", ".js": "text/javascript" };
const setting = async (p) => { await tab(p, "個人頁"); await p.locator("[aria-label=設定],.bar button").last().click(); await settle(p, 900); };
const sub = (t) => async (p) => { await tab(p, "電影"); await p.getByText(t, { exact: true }).first().click(); await settle(p, 2000); };
const many = (d) => ({ watch: manyWatch(d) }), watchAt = async (p) => { await SHOTS.watch.go(p); await p.locator(".watch-lucky .feed-f").click(); await p.locator(".fs-row").first().waitFor(); await settle(p, 800); };
const FACES = [[3675217, "春風", "/xUqD0ClO8k1WlpP5D9osLlozRua.jpg"], [581798, "陶傳正", "/qw4uPf19lKD96CK4jRC2k8erxwv.jpg"], [1341, "甄子丹", "/hTlhrrZMj8hZVvD17j4KyAFWBHc.jpg"], [93801, "神谷浩史", "/5aAAOlQ2hW5EqEQOzk4UeroxcTN.jpg"]].map(([id, name, img], i) => ({ id, name, img, at: i + 1 }));
// 新增頁面時加在這裡：u＝網址、inn＝要登入、go＝怎麼走到
const PAGES = {
  home: SHOTS.home, movies: { go: async (p) => { await tab(p, "電影"); await settle(p, 1500); } }, soon: { go: sub("即將上映") }, old: { go: sub("歷年電影") }, fest: { go: sub("影展") },
  film: { url: SHOTS.film.url, go: async (p) => { await p.waitForSelector(".cn-v"); await settle(p, 2500); } }, cinema: SHOTS.cinema,
  streams: { url: SHOTS.film.url, go: async (p) => { await p.waitForSelector(".cn-v"); await settle(p, 2000); await p.locator(".hero-stream").first().click(); await p.locator(".sh .sm-w").first().waitFor(); await settle(p, 800); } }, // 電影頁「哪裡可以線上看」的面板
  cities: { go: async (p) => { await tab(p, "影城"); await settle(p, 800); } }, social: SHOTS.social, me: { inn: true, go: async (p) => { await tab(p, "個人頁"); await settle(p, 1500); } },
  settings: { inn: true, go: setting }, log: { inn: true, go: async (p) => { await setting(p); await p.locator("#root .item", { hasText: "更新內容" }).first().click(); await p.locator(".cl-h").first().waitFor(); await settle(p, 400); } }, about: { inn: true, go: async (p) => { await setting(p); await p.getByText("關於片刻", { exact: true }).first().click(); await p.locator(".tmdb-cr").waitFor(); await settle(p, 900); } }, meet: SHOTS.meet, watch: SHOTS.watch,
  watchMany: { inn: true, set: many, go: SHOTS.watch.go }, watchAt: { inn: true, set: many, go: watchAt }, watchOn: { inn: true, set: many, go: async (p) => { await watchAt(p); await p.locator(".fs-row", { hasText: "Netflix" }).click(); await p.waitForTimeout(300); await p.locator(".sh-r").click(); await settle(p, 1500); } }, // 待看清單片很多：平常、選平台的面板、篩選後
  // 用手機登入電腦：電腦的登入頁（手機掃之前、之後）、手機的確認頁、輸入代碼、同步與登出（示範資料在 promo-shots 的 sync/qr-…）
  login: { go: async (p) => { await tab(p, "個人頁"); await p.locator("#root .me-login .btn").click(); await p.locator(".lq-q.on,.lq-q b").first().waitFor(); await settle(p, 500); } }, loginSeen: { go: async (p) => { await p.route("**/api/sync/qr-poll", (r) => r.fulfill({ json: { ok: true, st: "seen", num: 47 } })); await tab(p, "個人頁"); await p.locator("#root .me-login .btn").click(); await p.locator(".lq-q b").waitFor(); await settle(p, 500); } },
  qrOk: { inn: true, url: () => "/?ql=12345678", go: async (p) => { await p.locator(".qk-n button").nth(1).click(); await settle(p, 500); } }, qrOut: { url: () => "/?ql=12345678", go: async (p) => { await p.locator(".qk").waitFor(); await settle(p, 500); } },
  sync: { inn: true, go: async (p) => { await setting(p); await p.getByText("同步與登出", { exact: true }).first().click(); await p.getByText("登出其他裝置", { exact: true }).waitFor(); await settle(p, 500); } },
  ...ADMIN,
  // 影人頁、首頁收藏的影人：頭貼有沒有切到臉（挑臉在照片上高低不同的幾位）
  person: { url: () => "/?pe=3675217", go: async (p) => { await p.locator(".pp-av.big img").waitFor(); await settle(p, 1500); } }, person2: { url: () => "/?pe=581798", go: async (p) => { await p.locator(".pp-av.big img").waitFor(); await settle(p, 1500); } },
  favPeople: { inn: true, set: { favTab: "p", favPeople: FACES }, go: async (p) => { await p.locator(".fv-p img").first().waitFor(); await p.locator(".fv-p").first().scrollIntoViewIfNeeded(); await settle(p, 1500); } },
  pick: SHOTS.pick, pickNone: SHOTS.pickNone, pickOne: SHOTS.pickOne, now: SHOTS.now, nowLuck: SHOTS.nowLuck, nowLuckOne: SHOTS.nowLuckOne, filmLuck: SHOTS.filmLuck, filmLuckAt: SHOTS.filmLuckAt, filmLuckDay: SHOTS.filmLuckDay,
};
const names = pp === "all" ? Object.keys(PAGES) : pp.split(","), miss = names.filter((n) => !PAGES[n]);
if (miss.length) { console.error("沒有這一頁：" + miss.join("、") + "；可以用：" + Object.keys(PAGES).join("、")); process.exit(2); }
const widths = ww.split(",").map(Number), schemes = mode === "both" ? ["light", "dark"] : [mode];
fs.mkdirSync(out, { recursive: true });
const b = await launch(), d = await demo();

const jobs = names.flatMap((n) => widths.map((w) => [n, w])), res = [];
async function one(n, w) { // 載入一次，淺色、深色各量一次（顏色只由樣式決定，切換不用重新載入）
  const s = PAGES[n]; let pg;
  try {
    // 首頁和程式本體換成本機這一份，其他（字型、圖、資料）用正式網站的
    const bb = { newContext: async (o) => { const c = await b.newContext(o); await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const u = new URL(r.request().url()).pathname, f = ROOT + (u === "/" ? "/index.html" : u); return r.fulfill({ body: fs.readFileSync(f), contentType: TYPE[path.extname(f)] }); }); return c; } };
    pg = await open(bb, d, { site, url: s.url ? s.url(d) : "/", inn: s.inn, set: { ...(typeof s.set === "function" ? s.set(d) : s.set || {}), textTourSeen: 1, qrTourSeen: 1, qrPcTourSeen: 1 }, scheme: schemes[0], scale: 1, w, h: w >= 768 ? 900 : 790 });
    await s.go(pg, d); await settle(pg, 700); await ready(pg);
    const got = [];
    for (const s of schemes) {
      await pg.emulateMedia({ colorScheme: s }); await pg.waitForTimeout(400);
      const text = await pg.evaluate(measure), r = await pg.evaluate(design), y = await pg.evaluate(() => window.scrollY);
      await pg.evaluate(() => window.scrollTo(0, 0)); await pg.waitForTimeout(250);
      await pg.screenshot({ path: `${out}/${n}-${w}-${s}.png` }); await pg.evaluate((y) => window.scrollTo(0, y), y);
      got.push([s, { bad: [...(text.sw > 0 ? [`橫向超出 ${text.sw}px`] : []), ...text.o, ...r.bad], note: r.note, cw: r.w }]);
    }
    return got;
  } catch (e) { return schemes.map((s) => [s, { bad: ["打不開：" + e.message.split("\n")[0].slice(0, 160)], note: [], err: 1 }]); } finally { await pg?.context().close().catch(() => 0); }
}
await Promise.all(Array.from({ length: Math.min(6, Math.max(2, os.cpus().length)) }, async () => { while (jobs.length) { const j = jobs.shift(); let r = await one(...j); if (r.some(([, x]) => x.err)) r = await one(...j); for (const [s, x] of r) res.push([...j, s, x]); } })); // 網路偶爾慢：打不開的再試一次
await b.close();
res.sort((x, y) => names.indexOf(x[0]) - names.indexOf(y[0]) || x[1] - y[1] || (x[2] < y[2] ? 1 : -1));
for (const [n, w, s, r] of res) { console.log(`${r.bad.length ? "✗" : "✓"} ${n} ${w} ${s}（內容寬 ${r.cw || "-"}）`); for (const x of r.bad) console.log("    " + x); }
const notes = new Map(); for (const [n, w, , r] of res) for (const x of r.note) { const k = x.replace(/ [\d×字]+「.*/, ""); (notes.get(k) || notes.set(k, [x, new Set()]).get(k))[1].add(n + w); }
if (notes.size) { console.log("\n要看過截圖再決定的："); for (const [x, at] of notes.values()) console.log(`  ${x}（${[...at].slice(0, 4).join("、")}${at.size > 4 ? `…共 ${at.size}` : ""}）`); }
const n = res.filter(([, , , r]) => r.bad.length).length;
console.log(`\n${res.length} 張畫面，${n} 張有要修的地方；截圖在 ${out}/`); process.exit(n ? 1 : 0);
