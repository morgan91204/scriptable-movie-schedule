// 宣傳圖、商店圖要用的手機畫面：打開正式網站（場次、電影、海報是真的、當天的），個人頁、社群、揪人看這些用虛構的示範帳號——
// 對網頁伺服器的 /api/ 一律在這裡攔下來回假資料，不會寫進正式網站，也不會拍到真實片友的內容。給 tools/promo.mjs 用。
import { createRequire } from "node:module";
const req = createRequire(import.meta.url);
export let chromium;
for (const name of ["playwright-core", "playwright"]) { try { ({ chromium } = req(name)); break; } catch (_) {} }
if (!chromium) throw new Error("找不到 playwright");
import fs from "fs";
export const launch = () => chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}) });
const DATA = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/";
const H = 36e5, DAY = 24 * H, now = Date.now();
const tpe = (t) => new Date(t + 8 * H).toISOString().slice(0, 10);
const back = (n) => tpe(now - n * DAY);
const key = (t) => t.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
export const W = 390, TOP = 54, HGT = 844 - TOP; // 內容區：手機畫面扣掉上面的狀態列（狀態列由 promo.mjs 照 iPhone、Android 各畫各的）

/** 示範資料：片名用現在上映中、有海報的片；暱稱都是虛構的。film = 指定主角（片名裡有這幾個字的，例如「沙丘」），沒給就自動挑 */
export async function demo(film = "") {
  const get = async (f) => { const r = await fetch(DATA + f); if (!r.ok) throw new Error(f + " " + r.status); return r.json(); };
  const [meta, a, b] = await Promise.all([get("meta.json"), get("showtimes.json"), get("official.json")]);
  const st = { cinemas: { ...b.cinemas, ...a.cinemas } };
  const count = new Map();
  for (const c of Object.values(st.cinemas)) { const seen = new Set(); for (const d of Object.values(c.schedules || {})) for (const m of d) seen.add(m.title); for (const t of seen) count.set(t, (count.get(t) || 0) + 1); }
  const infoOf = (t) => meta.movies[t] || meta.movies[key(t)];
  const films = [...count].sort((a, b) => b[1] - a[1]).map(([t]) => t).filter((t) => infoOf(t) && infoOf(t).p && infoOf(t).im);
  // 主角：放映影城最多、而且四種評分都有的那一部（評分格才不會有空的）
  const star = films.findIndex((t) => { const x = infoOf(t).r || {}; return x.imdb && x.tmdb && x.tomato && x.popcorn && x.tomato.score >= 60; });
  const lead = film ? films.findIndex((t) => key(t).includes(key(film))) : star;
  if (film && lead < 0) throw new Error("上映中找不到這部片（要有海報、認得出編號）：" + film);
  if (lead > 0) films.unshift(...films.splice(lead, 1));
  const [A, B, C, D, E, F] = films, id = (t) => infoOf(t).im.id;
  // 示範的揪人看用哪一間：前面的優先，要讀得到那部片接下來幾天的場次
  const next = [1, 2, 3, 4, 5, 6, 7].map((n) => tpe(now + n * DAY));
  const cid = ["vscinemas-xinyi", "vscinemas-jingzhan", "showtimes-xinxin", ...Object.keys(st.cinemas)].find((c) => st.cinemas[c] && next.some((d) => ((st.cinemas[c].schedules || {})[d] || []).some((m) => m.title === A)));
  if (!cid) throw new Error("找不到示範用的場次：" + A);
  const xinyi = st.cinemas[cid];
  // 揪人看：下一個有場次的週六，同一部片挑三場
  const day = next.filter((d) => (xinyi.schedules[d] || []).some((m) => m.title === A)).sort((a, b) => (new Date(b).getUTCDay() === 6) - (new Date(a).getUTCDay() === 6))[0];
  const all = day ? xinyi.schedules[day].find((m) => m.title === A).versions.flatMap((v) => v.times.map((t) => ({ t, v: v.label }))).filter((x) => x.t > "11:00" && x.t < "21:30").sort((a, b) => a.t.localeCompare(b.t)).filter((x, i, l) => !i || l[i - 1].t !== x.t) : [];
  const shows = [0.1, 0.5, 0.9].map((p) => all[Math.floor(p * all.length)]).filter(Boolean).map((x) => { const s = Date.parse(`${day}T${x.t}:00+08:00`); return { c: cid, d: day, t: x.t, f: A, v: x.v, s, e: s + 2.6 * H, i: id(A) }; });
  const U = { me: { name: "小企鵝", color: "teal", emoji: "🐧" }, a: { name: "阿哲", color: "orange", emoji: "🦊" }, b: { name: "小美", color: "pink", emoji: "🐱" }, c: { name: "電影兔", color: "purple", emoji: "🍿" } };
  const row = (t, s, ago, more = {}) => ({ k: key(t), title: t, fid: infoOf(t) ? id(t) : undefined, s, x: "", sp: 0, seen: back(ago), at: now - ago * DAY, loc: "c|台北信義威秀影城", how: ["cinema"], ...more });
  const mine = [
    row(A, 9, back(1).slice(0, 4) === back(0).slice(0, 4) ? 1 : 0 /* 1 月 1 日改成今天看的：不然示範資料全部落在去年，「今年」是空的 */, { x: "沙漠的聲音一出來整個人就被吸進去，值得挑最大的銀幕看。", pn: 1, w: [U.a], gn: 1 }),
    row(B, 8, 4, { pn: 1, x: "笑著笑著就哭了，看完在位子上坐到字幕跑完。", w: [U.b] }), row(C, 7, 12, { loc: "c|台北京站威秀影城" }), row(D, 8, 26, { pn: 1, x: "節奏很好，兩個多小時一下就過了。", vn: 2 }),
    row(E, 9, 40, { w: [U.a, U.b] }), row(F, 7, 47, { loc: "c|誠品電影院" }), ...films.slice(6, 16).map((t, i) => row(t, [8, 6, 9, 7, 8, 10, 7, 8, 6, 9][i], 58 + i * 26)),
  ];
  const feed = [
    row(A, 10, 0, { at: now - 12 * 6e4, by: U.a, x: "第一場就去看了，配樂一下就起雞皮疙瘩。", lk: { id: 1, n: 12, my: 1, who: ["小美"], c: 3 }, w: [U.c] }),
    row(B, 8, 1, { at: now - 2 * H, by: U.b, x: "跟朋友一起看，走出影廳還在討論最後那場戲。", lk: { id: 2, n: 8, c: 2 }, loc: "c|台北京站威秀影城" }),
    row(E, 9, 1, { at: now - 5 * H, by: U.c, x: "畫面好漂亮，會想再看一次。", lk: { id: 3, n: 5, c: 1 } }),
  ];
  const user = { ...U.me, bio: "一週看一部，最喜歡坐第五排。", pub: true, code: "abc1234", inv: 4 };
  const counts = { films: mine.length, notes: 9, following: 24, followers: 31, gifts: 6, giftsPub: 1, year: 14, lists: 3 };
  const g = (d) => now - d * DAY;
  // 片單：自己的三份、喜歡的兩份；今年看過的
  const lf = (t) => ({ k: key(t), t, i: id(t) });
  const listOf = (code, t, x, list, n, ago, more = {}) => ({ code, t, ...(x ? { x } : {}), nf: list.length, n, up: g(ago), films: list.map(lf), ...more });
  const L = [listOf("rainday1", "下雨天看的片", "外面下雨、不想出門的時候，窩在沙發上看的那幾部。", films.slice(1, 8), 12, 2), listOf("fifthrow", "坐第五排哭出來的片", "", films.slice(3, 7), 0, 9), listOf("secret01", "想帶爸媽去看", "", films.slice(5, 7), 0, 20, { priv: 1 })];
  const LA = [listOf("azhelist", "會想再看一次的科幻片", "配樂好、銀幕要大。順序就是我推薦的順序。", films.slice(0, 6), 34, 10, { by: U.a }), listOf("azhe0002", "跟朋友一起笑的片", "", films.slice(6, 10), 3, 30, { by: U.a })];
  const card = ({ films: f, ...l }) => ({ ...l, f: f.slice(0, 5) });
  const social = {
    me: { user, counts, unread: 0 }, mine: { list: mine }, feed: { list: feed, following: 24, more: false, sug: [] }, profile: { user, counts, list: mine },
    "profile-a": { user: { ...U.a, bio: "科幻片都看，IMAX 優先。", pub: true, code: "azhe123" }, counts: { ...counts, lists: 2 }, list: mine.slice(0, 5).map((e) => ({ ...e, w: undefined })), lists: LA.map(({ by, ...l }) => card(l)), following: true, fme: 1 },
    lists: { self: true, max: 30, user, list: L.map(card) }, "lists-liked": { list: LA.slice(0, 1).map(card), more: false, next: 1 }, "lists-a": { user: U.a, list: LA.map(({ by, ...l }) => card(l)) }, "list-priv": { pv: [key(films[4])] },
    listFull: Object.fromEntries([...L.map((l) => [l.code, { ...l, by: U.me, mine: 1, pub: 1 }]), ...LA.map((l) => [l.code, { ...l, pub: 1, my: 1 }])]),
    list: { user, self: true, entries: mine, total: mine.length },
    // 徽章不暴雷（使用者定的，2026-12-24）：宣傳圖上都是還沒拿到的樣子，暱稱旁邊也不放
    badges: { n: 0, got: [], nu: [], show: "", nth: {}, gat: {}, box: 1, since: "2026-11", mgot: [], mon: { m: "2027-01", th: "start", need: 2, n: 0, soon: 1, f: [] } },
    "year-top": { list: [A, E, B].map(key), at: now, tops: {} }, activity: { list: [] }, gifts: { list: [] }, streams: { map: {} },
    "film-streams": { tm: 27205, list: [["Netflix", "/rK1KljqmbvO9HQa1PBFLILWah72.png", "sub"], ["Catchplay", "/bonc3GQiIbZVG9WyNYEYAI9mqFy.png", "sub", "rent"], ["Apple TV Store", "/qdEGArH3lKfFnAtYXMkSYk5wxuG.png", "rent", "buy"]] }, "invite-who": { n: 4 }, invite: { code: "abc1234", n: 4, goal: 10, theme: 3, mem: 0, list: [] },
    "meet-mine": { list: [] }, friends: { list: [] }, notes: { notes: [], reported: [] }, entry: { entry: null },
    "meet-get": { id: "Demo123456", by: { ...U.me }, shows, note: "看完去吃火鍋", pick: -1, own: 1, me: U.me.name, max: 20, ans: [{ id: 1, name: "阿哲", picks: [0, 1], user: U.a }, { id: 2, name: "小美", picks: [1], user: U.b }, { id: 3, name: "大頭", picks: [1, 2] }] },
  };
  const watch = films.slice(1, 9).map((t, i) => ({ key: key(t), title: t, fid: id(t), at: now - i * H }));
  return { films, social, watch, shows, id };
}
/** 片很多的待看清單：在演的 3 部，加上 15 部沒有場次的老片 */
export const manyWatch = (d) => [...d.watch.slice(0, 3), ...[["奇愛博士：我如何學會停止恐懼並愛上炸彈", "tt0057012"], ["星際效應", "tt0816692"], ["寄生上流", "tt6751668"], ["花樣年華", "tt0118694"], ["牯嶺街少年殺人事件", "tt0101985"], ["媽的多重宇宙", "tt6710474"], ["從前，有個好萊塢", "tt7131622"], ["燃燒女子的畫像", "tt8613070"], ["鐵達尼號", "tt0120338"], ["世界上最爛的人", "tt10370710"], ["陽光普照", "tt9900782"], ["重慶森林", "tt0109424"], ["瘋狂麥斯：憤怒道", "tt1392190"], ["幸福綠皮書", "tt6966692"], ["你的名字", "tt5311514"]].map(([t, fid], i) => ({ key: key(t), title: t, fid, at: now - (20 + i) * H }))];
export const settings = (d, more = {}) => ({
  favorites: ["vscinemas-xinyi", "vscinemas-jingzhan", "eslite", "showtimes-xinxin", "spot-hs"], ads: 10, homeRail: "hot", railIntro: now, watch: d.watch, favMovies: d.watch.slice(0, 6), favTab: "m", installSeen: true, installOff: true, notifyAsked: 1, notifyNudgeOff: true, logSeen: "9999", noticeSeen: now,
  seenLog: "9999", testAsk: { n: 2, at: now, done: true }, notifyCardOff: now, ...Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "abroad", "fest", "filt", "gift", "invite", "less", "list", "log", "meetFilm", "meet", "month", "people", "record", "stream", "time", "tv", "wfilt"].map((k) => [k + "TourSeen", 1])), ...more,
});
/** 開一頁：inn = 用示範帳號登入 */
export async function open(browser, d, { site, url = "/", inn = false, set = {}, scheme = "dark", scale = 3, w = W, h = HGT }) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, colorScheme: scheme, locale: "zh-TW", timezoneId: "Asia/Taipei", hasTouch: true });
  await ctx.route((u) => u.pathname.startsWith("/api/") && !/^\/api\/(fetch|version|data-status|social\/tv-(show|find|brief))/.test(u.pathname) && u.origin === new URL(site).origin, (r) => {
    const op = new URL(r.request().url()).pathname.replace(/^\/api\/(social\/)?/, "");
    let out = d.social[op] || {};
    const m = (() => { try { return JSON.parse(r.request().postData() || "{}").m; } catch (_) { return ""; } })();
    // 「幫我挑一部」：示範帳號待看的片，片長、類別、平台輪流給
    // 用手機登入電腦：電腦拿到的代碼、手機確認頁的數字
    if (op === "sync/qr-new") out = { code: "12345678", secret: "0".repeat(64), keep: 120e3 };
    if (op === "sync/qr-poll") out = { st: "wait" };
    if (op === "sync/qr-peek") out = { dev: "Windows・Chrome", opts: [82, 47, 15], ...((r.request().postData() || "").includes("87654321") ? { adm: 1 } : {}) }; // 87654321：管理員的手機
    if (op === "film-picks") { const kinds = [{ rt: 118, g: [28, 12], s: ["nf"], c: 12 }, { rt: 95, g: [35], s: ["dp"], c: 0 }, { rt: 88, g: [16, 10751, 35], f: ["pt"], c: 6 }, { rt: 142, g: [18, 80] }]; let ids = []; try { ids = JSON.parse(r.request().postData()).ids; } catch (_) {} out = { films: Object.fromEntries(ids.map((x, i) => [x, { tm: 900 + i, y: 2026, i: "示範用的劇情簡介。", ...kinds[i % 4] }])) }; }
    const b = (() => { try { return JSON.parse(r.request().postData() || "{}"); } catch (_) { return {}; } })();
    if (op === "tv-twin") out = { show: process.env.TV_TWIN ? { id: 93405, t: b.t, y: 2021, c: "韓國", p: "", a: 0 } : null }; // 電影頁的「同名影集」：TV_TWIN=1 才假裝有（檢查畫面用）
    if (op === "profile" && b.name === "阿哲") out = d.social["profile-a"];
    if (op === "lists" && (b.liked || b.name)) out = d.social[b.liked ? "lists-liked" : "lists-a"];
    if (op === "list-get") { const l = (d.social.listFull || {})[b.code]; if (!l) return r.fulfill({ status: 404, json: { error: "list gone" } }); out = { list: l }; }
    if (op === "year-list") { const all = d.social.mine.list, now = new Date(Date.now() + 8 * 36e5).getUTCFullYear(), y = b.year || now; out = { self: !b.name, year: y, now, years: [...new Set([now, ...all.map((e) => Number(e.seen.slice(0, 4)))])].sort((p, q) => q - p), user: b.name ? d.social["profile-a"].user : d.social.me.user, list: all.filter((e) => e.seen.slice(0, 4) === String(y)), undated: b.name ? 0 : 3 }; }
    if (m && op === "mine") out = { list: out.list.filter((e) => e.k === m), one: 1 };
    if (m && op === "entry") out = { entry: d.social.mine.list.find((e) => e.k === m) || null };
    return r.fulfill({ json: { ok: true, ...out } });
  });
  // 影集的查詢（tv-show、tv-find、tv-brief）問正式站：示範帳號的登入碼是假的，拿掉才不會被當成登入失效
  await ctx.route((u) => /^\/api\/social\/tv-(show|find|brief)$/.test(u.pathname) && u.origin === new URL(site).origin, (r) => { let b = {}; try { b = JSON.parse(r.request().postData() || "{}"); } catch (_) {} if (!b.token) return r.continue(); delete b.token; return r.continue({ postData: JSON.stringify({ d: "d" + "0".repeat(31), ...b }) }); });
  // 本土串流平台的示範資料（跟上面的 film-streams 同一個電影編號）
  await ctx.route((u) => decodeURIComponent(u.href).includes("/streams-tw.json"), (r) => r.fulfill({ json: { updated: Date.now(), hami: { 27205: [1, "sr"] }, fri: { 27205: [2, "srb"] }, litv: { 27205: ["VOD1", "s"] } } }));
  await ctx.route((u) => decodeURIComponent(u.href).includes("/stream-ids.json"), (r) => r.fulfill({ json: { updated: Date.now(), n: { 27205: "70131314" }, d: {}, a: {}, m: {} } }));
  // 影集的清單和評分：TV_DATA = 放 tv.json、tv-ratings.json 的資料夾（資料流程在本機試跑的結果），沒給就讀正式的
  if (process.env.TV_DATA) await ctx.route((u) => /\/tv(-ratings)?\.json$/.test(u.pathname), (r) => { const f = process.env.TV_DATA + new URL(r.request().url()).pathname.replace(/^.*\//, "/"); return fs.existsSync(f) ? r.fulfill({ contentType: "application/json", body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: "" }); });
  await ctx.route((u) => /cloudflareinsights/.test(u.host), (r) => r.abort());
  await ctx.route((u) => /^ratings\./.test(u.host), (r) => (r.request().method() === "GET" ? r.continue() : r.fulfill({ json: { ok: true } })));
  await ctx.addInitScript(([s, inn]) => {
    try {
      sessionStorage.setItem("ms:twa", "1");
      if (!localStorage.getItem("movie-schedule:settings")) localStorage.setItem("movie-schedule:settings", JSON.stringify(s));
      if (inn) { localStorage.setItem("ms:sync-token", "0".repeat(64)); localStorage.setItem("ms:sync-name", "小企鵝"); }
    } catch (_) {}
  }, [settings(d, set), inn]);
  const page = await ctx.newPage();
  page.setDefaultTimeout(25000);
  await page.goto(site + url);
  await page.addStyleTag({ url: "/fonts/nst.css" });
  await page.addStyleTag({ content: `:root,html,body{--font:"Noto Sans TC"!important}*{font-family:"Noto Sans TC","Noto Color Emoji"!important}::-webkit-scrollbar{display:none}` });
  return page;
}
export const settle = async (page, ms = 1500) => { await page.waitForLoadState("networkidle", { timeout: 9000 }).catch(() => {}); await page.waitForTimeout(ms); };
export const tab = async (page, label) => { // 剛打開、還在讀的時候點了可能沒反應：等首頁畫好再點，沒換過去就再點一次
  await page.locator("#root .item").first().waitFor();
  const b = page.locator(".tabbar button").filter({ hasText: label }).first();
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(1200); await b.click(); await page.waitForTimeout(1200);
    if (await b.evaluate((e) => e.classList.contains("on") || e.getAttribute("aria-current") === "page" || e.getAttribute("aria-selected") === "true")) return;
  }
  throw new Error("換不到頁籤：" + label);
};
/** 思源黑體沒載到就停：雲端的電腦沒有蘋方，會退回很醜的替代字；沒載完的圖也等一下 */
export async function ready(page) {
  const bad = await page.evaluate(async () => {
    await document.fonts.ready;
    const out = new Set();
    for (const c of new Set(document.body.innerText.replace(/\s/g, ""))) if (/\p{Script=Han}/u.test(c)) for (const w of [400, 600, 700]) if (!(await document.fonts.load(`${w} 16px "Noto Sans TC"`, c).catch(() => [])).length) out.add(c);
    const vis = [...document.images].filter((i) => { const r = i.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
    await Promise.race([Promise.all(vis.map((i) => i.decode().catch(() => 0))), new Promise((k) => setTimeout(k, 6000))]);
    return [...out];
  });
  if (bad.length) throw new Error("思源黑體沒載到：" + bad.join(""));
}
const top = (page, sel, off = 60) => page.evaluate(([sel, off]) => { const e = document.querySelector(sel); if (e) { const y = window.scrollY + e.getBoundingClientRect().top - off; window.scrollTo(0, y); } }, [sel, off]);
/** 片單、今年那幾頁（design-check、textsize-check 共用） */
const numAt = (k) => async (p) => { await tab(p, "個人頁"); await p.locator(".pf-stat.k-" + k).click(); await p.locator(k === "year" ? ".ly-sum" : ".ls-row").first().waitFor(); await settle(p, 1800); };
const listAt = async (p) => { await p.locator(".ls-hd").waitFor(); await settle(p, 2000); };
const listEditAt = async (p) => { await listAt(p); await p.getByText("編輯片單", { exact: true }).click(); await p.locator(".le-r").first().waitFor(); await settle(p, 1200); };
const noneAt = (mine) => async (p) => { await p.context().route((u) => u.pathname === "/api/social/lists", (r) => r.fulfill({ json: JSON.parse(r.request().postData() || "{}").liked ? { list: [], more: false, next: 0 } : { self: true, max: 30, list: mine ? [{ code: "rainday1", t: "下雨天看的片", nf: 1, n: 0, up: 1798718927000, f: [{ k: "神隱少女", t: "神隱少女", i: "tt0245429" }] }] : [] } })); await tab(p, "個人頁"); await p.locator(".pf-stat.k-lists").click(); await p.locator(mine ? ".ls-row" : ".ls-none .btn").first().waitFor(); await settle(p, 2000); };
export const LISTS = {
  // 片單、今年：我的片單、喜歡的、一份（自己的、別人的、看不到了）、編輯（選單開著、改過要離開）、挑片（看過、搜尋）、別人的個人頁
  listsNone: { inn: true, go: noneAt(0) }, listsNone2: { inn: true, go: async (p) => { await noneAt(1)(p); await p.locator(".seg button").nth(1).click(); await settle(p, 800); } }, // 還沒有片單；有自己的、還沒有喜歡的
  lists: { inn: true, go: numAt("lists") }, listsLiked: { inn: true, go: async (p) => { await numAt("lists")(p); await p.locator(".seg button").nth(1).click(); await settle(p, 1200); } }, listMine: { inn: true, url: () => "/?l=rainday1", go: listAt }, listOther: { inn: true, url: () => "/?l=azhelist", go: listAt }, listGuest: { url: () => "/?l=azhelist", go: listAt }, listGone: { url: () => "/?l=nothere1", go: async (p) => { await p.locator(".ls-gone").waitFor(); await settle(p, 500); } },
  listEdit: { inn: true, url: () => "/?l=rainday1", go: listEditAt }, listMenu: { inn: true, url: () => "/?l=rainday1", go: async (p) => { await listEditAt(p); await p.locator(".le-m").nth(1).click(); await p.locator(".le-menu").waitFor(); await settle(p, 400); } }, listNew: { inn: true, go: async (p) => { await numAt("lists")(p); await p.locator(".bar .bell").click(); await p.locator("[name=lnm]").waitFor(); await settle(p, 500); } }, listPick: { inn: true, url: () => "/?l=rainday1", go: async (p) => { await listEditAt(p); await p.locator(".le-add .btn").click(); await p.locator(".ck").first().waitFor(); await p.locator(".item.tap .ck:not(.on)").first().click(); await settle(p, 1500); } },
  year: { inn: true, go: numAt("year") }, userLists: { inn: true, url: () => "/?u=" + encodeURIComponent("阿哲"), go: async (p) => { await p.locator(".ls-strip").waitFor(); await settle(p, 2000); } },
};
/** 什麼都還沒記的新帳號：各頁的空畫面（DESIGN.md「空畫面」） */
const blank = (d) => {
  const x = { ...d, social: structuredClone(d.social), watch: [] }, S = x.social, user = { ...S.me.user, bio: "", inv: 0 }, counts = Object.fromEntries(Object.keys(S.me.counts).map((k) => [k, 0]));
  S.mine.list = []; Object.assign(S, { people: { list: [] }, me: { user, counts, unread: 0 }, profile: { user, counts, list: [] }, list: { user, self: true, entries: [], total: 0 }, lists: { self: true, max: 30, user, list: [] }, "lists-liked": { list: [], more: false, next: 0 } });
  return x;
};
const noneOf = (go) => ({ inn: true, data: blank, set: { favorites: [], watch: [], favMovies: [] }, go: async (p) => { await tab(p, "個人頁"); await go(p); await p.locator(".ls-none").waitFor(); await settle(p, 1800); } });
const numTo = (t) => noneOf((p) => p.locator(".pf-fol button,.pf-stat").filter({ hasText: t }).first().click()), rowTo = (t) => noneOf((p) => p.getByText(t, { exact: true }).first().click());
export const NONE = { noneSeen: numTo("看過"), noneYear: numTo("今年"), nonePosts: numTo("貼文"), noneGifts: numTo("特典"), noneFans: numTo("粉絲"), noneFol: numTo("追蹤中"), noneWatch: rowTo("待看清單"), noneMeet: rowTo("揪人看"), noneWrap: rowTo("年度回顧") };
/** 快速紀錄（規則在 docs/rules/record.md）：要滑的電影用 DECK 指的檔（tools/deck.mjs 在本機試跑的結果），沒給就讀正式的 */
const qkOpen = async (p) => {
  if (process.env.DECK) await p.context().route((u) => u.pathname.endsWith("/deck.json"), (r) => r.fulfill({ json: { ...JSON.parse(fs.readFileSync(process.env.DECK, "utf8")), updated: Date.now() } }));
  await p.context().route((u) => u.pathname === "/api/social/quick-set", (r) => r.fulfill({ json: { ok: true, list: JSON.parse(r.request().postData()).items.map((x) => ({ r: "ok", seen: x.seen ? 1 : 0, s: x.s })) } }));
  await p.context().route((u) => u.pathname === "/api/social/quick-have", (r) => r.fulfill({ json: { ok: true, list: [] } }));
  await tab(p, "個人頁"); await p.locator(".ls-none .btn").click(); await p.locator(".qd-st .btn").waitFor();
};
const qkDeck = async (p) => { await qkOpen(p); await p.locator(".qd-st .btn").click(); await p.locator(".qd-sl.now").waitFor(); await p.waitForTimeout(1800); };
const qkAt = (go) => async (p) => { await qkDeck(p); await go(p); await p.waitForTimeout(900); await settle(p, 600); }, qkK = (p, k) => p.locator(`.qd-acts .q-${k}`).click(), qkS = (p, n) => p.locator(`.qd-rp [data-s="${n}"]`).click();
const qkNext = async (p) => { await p.evaluate(() => document.querySelector(".qd-nv.r").click()); await p.waitForTimeout(700); };
const qkSome = async (p) => { await qkK(p, "seen"); await qkS(p, 8); await p.waitForTimeout(600); await qkK(p, "fav"); await qkNext(p); await qkK(p, "seen"); await qkNext(p); await qkK(p, "watch"); await qkNext(p); await qkK(p, "seen"); await qkS(p, 10); await p.waitForTimeout(600); };
const QK = { inn: true, data: (d) => blank(d), set: { favorites: [], watch: [], favMovies: [] } };
export const QUICK = {
  meNone: { ...QK, go: async (p) => { await tab(p, "個人頁"); await p.locator(".pf-stat,.pf-fol").first().waitFor(); await settle(p, 1800); } }, picker: { ...QK, go: async (p) => { await tab(p, "個人頁"); await p.locator(".bar .bell[aria-label=新增紀錄]").click(); await p.locator("input.field.mag").waitFor(); await settle(p, 1200); } },
  qkStart: { ...QK, go: async (p) => { await qkOpen(p); await settle(p, 3500); } }, qkDeck: { ...QK, go: qkAt(async () => {}) }, qkRate: { ...QK, go: qkAt((p) => qkK(p, "seen")) }, qkOn: { ...QK, go: qkAt(qkSome) },
  qkEnd: { ...QK, go: qkAt(async (p) => { await qkSome(p); await p.evaluate(() => { const s = document.querySelector(".qd-strip"); s.scrollTo({ left: s.scrollWidth, behavior: "instant" }); }); }) }, qkEnd0: { ...QK, go: qkAt((p) => p.evaluate(() => { const s = document.querySelector(".qd-strip"); s.scrollTo({ left: s.scrollWidth, behavior: "instant" }); })) },
  qkAsk: { ...QK, go: qkAt(async (p) => { await qkK(p, "seen"); await qkS(p, 8); await p.waitForTimeout(600); await qkK(p, "watch"); await p.locator(".dlg").waitFor(); }) },
  qkList: { ...QK, go: qkAt(async (p) => { await qkK(p, "list"); await p.locator(".la-new").waitFor(); }) },
  filmList: { inn: true, url: (d) => "/?m=" + encodeURIComponent(d.films[0]), go: async (p) => { await p.waitForSelector(".cn-v"); await settle(p, 1500); await p.locator(".fav.list").click(); await p.locator(".sh .ck").first().waitFor(); await settle(p, 600); } },
};
/** 每一張畫面怎麼走到 */
export const SHOTS = {
  home: { set: {}, inn: true, go: async (p) => { await p.locator(".fc,.item,.fav-c").first().waitFor(); } },
  movies: { go: async (p) => { await tab(p, "電影"); await p.locator(".item .title").nth(4).waitFor(); await settle(p); await p.evaluate(() => window.scrollTo(0, 180)); } },
  film: { url: (d) => "/?m=" + encodeURIComponent(d.films[0]), go: async (p) => { await p.waitForSelector(".cn-v"); await settle(p, 3000); await p.addStyleTag({ content: ".cm{display:none!important}" }); await p.evaluate(() => window.scrollTo(0, 0)); } }, // 片刻評分剛上映時只有一兩個人評，不放進宣傳圖（也不編數字）
  times: { url: (d) => "/?m=" + encodeURIComponent(d.films[0]), go: async (p) => { await p.waitForSelector(".cn-v"); await settle(p, 3000); await top(p, "#times"); } },
  // 限時動態用的場次：選 d.day 那一天（今天的場次過了會變灰），上面的區塊藏起來，不從半透明的標題列後面透出來
  storyTimes: { url: (d) => "/?m=" + encodeURIComponent(d.films[0]), go: async (p, d) => {
    await p.waitForSelector(".cn-v"); await settle(p, 2000);
    const md = `${+d.day.slice(5, 7)}/${+d.day.slice(8)}`;
    await p.getByText(md, { exact: true }).first().click(); await settle(p, 1500);
    if (!(await p.evaluate((md) => new RegExp(`(^|\\D)${md}（.）・`).test(document.body.innerText), md))) throw new Error("換不到這一天的場次：" + md);
    await p.evaluate(() => { for (let n = document.querySelector("#times"); n && n.id !== "root"; n = n.parentElement) for (let q = n.previousElementSibling; q; q = q.previousElementSibling) if (!/bar/.test(q.className) && !q.querySelector(".bar")) q.style.visibility = "hidden"; });
    await top(p, "#times");
  } },
  cinema: { url: () => "/?c=vscinemas-xinyi", go: async (p) => { await settle(p, 4000); } },
  boxoffice: { go: async (p) => { await tab(p, "電影"); await p.getByText("週次票房", { exact: true }).first().click(); await settle(p, 3000); await p.evaluate(() => window.scrollTo(0, 395)); } },
  stub: { inn: true, go: async (p, d) => { await tab(p, "個人頁"); await settle(p, 2000); await p.locator("button,.item").filter({ hasText: d.films[0] }).last().click(); await settle(p, 1500); await p.locator(".item").filter({ hasText: "跟 阿哲" }).first().click(); await settle(p, 1000); await p.getByText("下載紀念票", { exact: true }).first().click(); await settle(p, 4000); } },
  soon: { url: () => "/?tab=soon", go: async (p) => { await p.locator(".item .title").nth(3).waitFor(); await settle(p); await p.evaluate(() => window.scrollTo(0, 120)); } },
  meet: { url: () => "/?mt=Demo123456", inn: true, go: async (p) => { await settle(p, 3000); } },
  diary: { inn: true, go: async (p) => { await tab(p, "個人頁"); await settle(p, 2500); await p.evaluate(() => { const t = [...document.querySelectorAll("#root .sec-title, #root .item")].find((e) => /^\d{4} 年 \d+ 月/.test(e.textContent)); if (t) window.scrollTo(0, window.scrollY + t.getBoundingClientRect().top - 66); }); } },
  social: { inn: true, go: async (p) => { await tab(p, "社群"); await settle(p, 2500); } },
  badges: { inn: true, go: async (p) => { await tab(p, "個人頁"); await settle(p, 1000); await p.locator("[aria-label^=徽章收藏盒]").first().click(); await settle(p, 2500); await p.evaluate(() => { for (const c of document.querySelectorAll(".bx-all .bx-s")) { const s = c.querySelector("small"), b = c.querySelector("b"); if (s && /^1\/1 /.test(s.textContent)) { b.textContent = "1 月"; s.textContent = "1/1 揭曉主題"; } } }); } }, // 1 月的主題也不先講
  year: { url: () => "/?tab=year", inn: true, go: async (p) => { await settle(p, 7000); await p.evaluate(() => window.scrollTo(0, 100)); } },
  pick: { inn: true, go: async (p) => { await SHOTS.watch.go(p); await p.locator(".watch-lucky .pf-btn").click(); await p.locator(".pk-foot:not(.off)").waitFor(); await settle(p, 500); } },
  pickNone: { inn: true, go: async (p) => { await SHOTS.pick.go(p); for (const t of ["Disney+", "90 分鐘內", "想被嚇"]) { await p.locator(".fl-c").getByText(t, { exact: true }).click(); await p.waitForTimeout(250); } await p.locator(".pk-say").waitFor(); } },
  pickOne: { inn: true, go: async (p) => { await SHOTS.pick.go(p); await p.locator(".pk-foot .btn").click(); await p.locator(".pk-card").waitFor(); await settle(p, 1500); } },
  now: { inn: true, go: async (p) => { await settle(p, 500); await p.getByText("現在可以看", { exact: true }).first().click(); await p.locator(".nq-card").first().click(); await p.getByText("收藏影城", { exact: true }).click(); await p.locator(".back").last().click(); await p.locator(".nq-pills .nq-pill").getByText("整天", { exact: true }).click(); await p.locator(".nq-gobtn").click(); await p.locator(".lk-2").waitFor(); await settle(p, 1500); } },
  nowLuck: { inn: true, go: async (p) => { await SHOTS.now.go(p); await p.getByText("幫我挑一部", { exact: true }).click(); await p.locator(".lk-g").waitFor(); await p.waitForTimeout(500); } },
  nowLuckOne: { inn: true, go: async (p) => { await SHOTS.nowLuck.go(p); await p.locator(".lk-g .fs-c").first().click(); await p.locator(".pk-card").waitFor(); await settle(p, 1500); } },
  filmLuck: { inn: true, go: async (p) => { await settle(p, 500); await tab(p, "電影"); await p.locator(".now-lucky .pf-btn").click(); await p.locator(".pk-card").waitFor(); await settle(p, 1500); } },
  filmLuckMany: { inn: true, go: async (p) => { await SHOTS.filmLuckAt.go(p); for (const t of ["附近", "台北市", "新北市"]) await p.locator(".lk-3 .fs-c", { hasText: t }).click(); await p.waitForTimeout(400); } }, // 在哪裡看：複選
  filmLuckTwo: { inn: true, go: async (p) => { await SHOTS.filmLuckAt.go(p); await p.locator(".lk-3 .fs-c", { hasText: "台北市" }).click(); await p.locator(".sh-r").click(); await p.locator(".lk-3").waitFor({ state: "detached" }); await p.locator(".pk-card").waitFor(); await settle(p, 1500); } },
  filmLuckAt: { inn: true, go: async (p) => { await SHOTS.filmLuck.go(p); await p.locator(".fp").nth(1).click(); await p.locator(".lk-3").waitFor(); await p.waitForTimeout(500); } },
  filmLuckDay: { inn: true, go: async (p) => { await SHOTS.filmLuck.go(p); await p.locator(".fp").first().click(); await p.locator(".lk-3").waitFor(); await p.waitForTimeout(500); } },
  watch: { inn: true, go: async (p) => { await settle(p, 500); await p.getByText("待看清單", { exact: true }).first().click(); await settle(p, 2500); } },
};
export async function shoot(browser, d, site, name) {
  const s = SHOTS[name], page = await open(browser, d, { site, url: s.url ? s.url(d) : "/", inn: s.inn, set: s.set });
  try {
    await s.go(page, d); await settle(page, 1200); await ready(page); await page.waitForTimeout(400);
    const n = name === "home" ? ((await page.evaluate(() => document.body.innerText)).match(/全台 (\d+) 間/) || [])[1] : "";
    return { png: await page.screenshot(), n };
  } finally { await page.context().close(); }
}
