// 視覺審查：把本機建好的網頁版（先跑 ./build.sh）在手機、平板、桌面寬度實際畫出來，截圖並照 DESIGN.md 量版面。
// node tools/design-check.mjs [頁面,…|all] [寬度,…] [light|dark|both] [截圖資料夾]
// 文字放大：DESIGN_FS=1.5 node tools/design-check.mjs …
// 資料是正式網站的、帳號是虛構的示範帳號（tools/promo-shots.mjs），不會寫進正式網站。有要修的地方就結束碼 1。
import { launch, demo, open, settle, tab, ready, manyWatch, SHOTS, LISTS, QUICK, NONE } from "./promo-shots.mjs";
import { measure } from "./textsize-measure.mjs";
import { design } from "./design-measure.mjs";
import { ADMIN } from "./admin-shots.mjs";
import { picksOf } from "./month-picks.mjs";
import fs from "fs"; import path from "path"; import os from "os";

const [, , pp = "all", ww = "320,390,768,1280", mode = "both", out = "build/design-shots"] = process.argv;
const ROOT = process.env.DESIGN_ROOT || new URL("../web/site", import.meta.url).pathname, site = "https://movietimetw.com";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".webp": "image/webp" };
const setting = async (p) => { await tab(p, "個人頁"); await p.locator("[aria-label=設定],.bar button").last().click(); await settle(p, 900); };
const sub = (t) => async (p) => { await tab(p, "電影"); await p.getByText(t, { exact: true }).first().click(); await settle(p, 2000); };
const many = (d) => ({ watch: manyWatch(d) }), watchAt = async (p) => { await SHOTS.watch.go(p); await p.locator(".watch-lucky .feed-f").click(); await p.locator(".fs-row").first().waitFor(); await settle(p, 800); };
const cardAt = async (p) => { await p.locator(".cm-card .cm-ask,.cm-card .cm-log").waitFor(); await settle(p, 2500); await p.evaluate(() => window.scrollTo(0, document.querySelector(".cm-card").getBoundingClientRect().top + scrollY - 80)); };
const recAt = async (p) => { await cardAt(p); await p.locator(".cm-card .cm-log,.cm-ask .cm-num:nth-child(8)").first().click(); await p.locator(".page.rec").waitFor(); await settle(p, 1500); }, mineAt = async (p) => { await cardAt(p); await p.locator(".cm-mine").click(); await p.locator(".rec-top").waitFor(); await settle(p, 1500); };
// 現正上映：篩選面板（選了兩項）、排序面板（評分）、票房排序、發行商的選單頁
const nowGo = async (p) => { await tab(p, "電影"); await p.locator(".srow .flt").waitFor(); await settle(p, 1000); }, nowFlt = async (p) => { await nowGo(p); await p.locator(".srow .flt").click(); await p.locator(".fg").first().waitFor(); await settle(p, 600); };
const fcell = (p, t) => p.locator(".sh .fs-c", { hasText: t }).first(), sortBy = async (p, t) => { await nowGo(p); await p.locator(".ord .srt").click(); await p.locator(".sh .fs-row", { hasText: t }).first().click(); await settle(p, 900); };
const TVSET = { tvTourSeen: 1 }, tvGo = (chip) => async (p) => { await tab(p, "影集"); if (chip) await p.locator("#root .chip", { hasText: chip }).click(); await p.locator("#root .item .thumb,#root .hwk-c").first().waitFor(); await settle(p, 1500); };
const TVFAV = [[93405, "魷魚遊戲", "", 2021], [95717, "想見你", "", 2019], [1396, "絕命毒師", "", 2008], [85937, "鬼滅之刃", "", 2019, 1]].map(([id, t, p, y, a], i) => ({ id, t, ...(p ? { p } : {}), y, ...(a ? { a } : {}), at: i + 1 }));
// 社群：只評分的一筆縮成一列（自己的、別人的有推數）、沒寫字但標到我的（沒有「⋯」），跟完整的貼文卡排在一起，分數要在同一條線上
const miniData = (d) => { const x = { ...d, social: structuredClone(d.social) }, l = x.social.feed.list, U = x.social.me.user, one = (e, o) => ({ ...e, x: "", w: undefined, ...o }); x.social.feed.list = [l[0], one(l[1], { by: U, mine: 1, lk: undefined, s: 9 }), l[1], one(l[2], { s: 10, lk: { id: 9, n: 12 } }), { ...l[2], by: l[0].by, k: l[0].k, title: l[0].title, fid: l[0].fid }]; x.social.feed.list.splice(1, 0, { ...l[1], k: l[2].k, title: l[2].title, fid: l[2].fid, by: l[2].by, s: 8, x: "", w: [{ ...U, me: 1 }], lk: { id: 0, n: 1, my: 1 } }); return x; };
// 社群：合併的卡片（同一個人同一天評了幾部、好幾個人看了同一部）
const grpData = (d) => { const x = { ...d, social: structuredClone(d.social) }, l = x.social.feed.list, at = Date.now() - 864e5, one = (e, by, s) => ({ ...e, by, s, at, x: "", w: undefined, ph: undefined, mine: undefined }); x.social.feed.list = [one(l[0], l[2].by, 8), one(l[1], l[2].by, 7), one(l[2], l[2].by, 9), { ...l[0], at: at - 1e3 }, one(l[1], l[0].by, 8), one(l[1], l[1].by, 6)].map((e, i) => (i > 3 ? { ...e, k: e.k + "x", title: e.title + " 2" } : e)); return x; };
// 討論區、我的紀錄的貼文：別人的一則（有跟誰看）、自己的一則（有雷）
const noteData = (d) => { const x = { ...d, social: structuredClone(d.social) }, l = x.social.feed.list, at = Date.now() - 36e5, en = (e) => ({ seen: e.seen, loc: e.loc, w: e.w }); x.social.notes = { notes: [{ id: 1, x: l[0].x, sp: 0, s: 10, at, p: 12, by: l[0].by, en: en(l[0]), f1: 1 }, { id: 2, x: "最後那一幕看了兩次。", sp: 1, s: 9, at: at - 9e5, p: 3, mine: 1, ed: 1, by: x.social.me.user, en: en(l[0]) }], reported: [] }; return x; };
const postData = (d) => { const x = { ...d, social: structuredClone(d.social) }, l = x.social.feed.list; x.social.list = { ...x.social.list, posts: l.map((e, i) => ({ ...e, by: undefined, id: i + 1, p: 3, c: i, x: i === 2 ? "" : e.x })), total: 3, more: false, next: 0, exact: 1 }; return x; };
const tvData = (d) => { const x = { ...d, social: structuredClone(d.social) }, tv = (e) => Object.assign(e, { k: "tv:93405", title: "魷魚遊戲", fid: "" }); for (const k of ["feed", "mine"]) { const l = x.social[k] && x.social[k].list; if (l && l[1]) tv(l[1]); } for (const k of ["me", "profile"]) if (x.social[k] && x.social[k].counts) x.social[k].counts.tv = 1; x.social.list = { entries: [tv({ ...x.social.mine.list[0] })] }; return x; };
const favsGo = async (p) => { await p.locator(".fav-home .hwk-more").click(); await p.locator("#root .bar .back").last().waitFor(); await p.locator("#root .fav-seg").waitFor(); await settle(p, 2000); };
const FACES = [[3675217, "春風", "/xUqD0ClO8k1WlpP5D9osLlozRua.jpg"], [581798, "陶傳正", "/qw4uPf19lKD96CK4jRC2k8erxwv.jpg"], [1341, "甄子丹", "/hTlhrrZMj8hZVvD17j4KyAFWBHc.jpg"], [93801, "神谷浩史", "/5aAAOlQ2hW5EqEQOzk4UeroxcTN.jpg"]].map(([id, name, img], i) => ({ id, name, img, at: i + 1 }));
// 每月主題「阿嬤講的話」：n = 這個月寫了幾部（2 = 拿到了）；un = 剛拿到，要播解鎖；old = 後面的月份拿到舊樣式的那幾枚。片單讀 tools/ama.json（示範時不管核對過沒有）
const PICKS = Object.fromEntries(["ama", "hist"].map((id) => [id, picksOf(JSON.parse(fs.readFileSync(new URL(`./${id}.json`, import.meta.url), "utf8")).films.map((x) => ({ ...x, ok: "1" })), (n) => n.replace(/\s/g, ""))]));
const THEME = { ama: { m: "2027-01", name: "阿嬤講的話", need: 2, f: ["聽說〔2009〕", "孤味"], t: ["聽說〔2009〕", "孤味 (長片版)"], more: "大佛普拉斯" }, hist: { m: "2027-02", name: "歷史不忘", need: 3, f: ["悲情城市", "超級大國民", "天馬茶房"], t: ["悲情城市", "超級大國民", "天馬茶房"], more: "返校" } };
const themeData = (id, n, o = {}) => (d) => {
  const T = THEME[id], bid = `m${T.m}:${id}`;
  const x = { ...d, social: structuredClone(d.social) }, at = Date.parse(T.m + "-17T12:00:00+08:00"), f = T.f.map((k, i) => ({ k, title: T.t[i], seen: "?", at })).slice(0, n), mon = { m: T.m, th: id, need: T.need, n, left: 15, f };
  const mgot = n >= T.need ? [{ id: bid, at, f }, ...(o.old ? ["02:joy", "03:top", "04:anim"].map((m) => ({ id: "m2027-" + m, at, f })) : [])] : [];
  x.social.badges = { n: 6, got: ["first", "moon"], nu: o.un ? [bid] : [], show: o.show || "", nth: {}, gat: { first: at, moon: at }, box: 1, ...(o.again ? {} : { own3: 1 }), since: "2026-11", mgot, mon };
  x.social.month = { mon, todo: [{ k: T.more, title: T.more, seen: "?" }] };
  if (n >= T.need) for (const u of [x.social.me.user, ...x.social.feed.list.map((e) => e.by)]) if (u) u.bg = bid;
  return x;
};
const amaData = (n, o) => themeData("ama", n, o);
// 海報、片長、平台：THEME_X = 放 theme-<代號>-x.json 的資料夾（tools/month-extra.mjs 輸出的），沒給就讀正式的
const extra = async (p, id) => { const f = process.env.THEME_X && path.join(process.env.THEME_X, `theme-${id}-x.json`); if (f && fs.existsSync(f)) await p.route((u) => decodeURIComponent(u.href).includes(`/theme-${id}-x.json`), (r) => r.fulfill({ contentType: "application/json", body: fs.readFileSync(f) })); };
const themeBox = async (p, id, list = true) => { await extra(p, id); await p.route((u) => decodeURIComponent(u.href).includes(`/theme-${id}.json`), (r) => (list ? r.fulfill({ json: { id, ...PICKS[id] } }) : r.fulfill({ status: 404, body: "" }))); await tab(p, "個人頁"); await p.locator(".bx.mini").click(); await p.locator(".bx-all").waitFor(); await settle(p, 900); };
const amaBox = (p, list) => themeBox(p, "ama", list), cell = (p, id) => p.locator(".bx-all .bx-s", { hasText: THEME[id].name }).click();
const openOne = (id) => async (p) => { await themeBox(p, id); await cell(p, id); await p.locator(".bx-st.on").waitFor({ timeout: 25000 }); await settle(p, 2500); };
const clipAt = (id) => async (p) => { await p.evaluate(() => { window.__vcodec = "vp09.00.40.08"; }); await openOne(id)(p); await p.locator(".bx-bt button", { hasText: "分享影片" }).click({ timeout: 8000 }); await p.locator(".bv").waitFor(); await settle(p, 500); };
const themePage = (id, list) => async (p) => { await themeBox(p, id, list); await cell(p, id); await p.locator(".mp-say").waitFor(); await settle(p, 900); };
const cardOf = (d, u, c) => { const x = { ...d, social: structuredClone(d.social) }; for (const k of ["me", "profile"]) { Object.assign(x.social[k].user, u); Object.assign(x.social[k].counts, c); } return x; };
// 新增頁面時加在這裡：u＝網址、inn＝要登入、go＝怎麼走到
const PAGES = {
  home: SHOTS.home, homeWeek: { ...SHOTS.home, set: { homeRail: "week" } }, movies: { go: async (p) => { await tab(p, "電影"); await settle(p, 1500); } }, nowFilt: { go: nowFlt }, nowFiltOn: { go: async (p) => { await nowFlt(p); await fcell(p, "動畫").click(); await settle(p, 500); await fcell(p, "日本").click(); await settle(p, 500); } }, nowSort: { go: async (p) => { await sortBy(p, "評分"); } },
  nowOn: { go: async (p) => { await PAGES.nowFiltOn.go(p); await p.locator(".sh-r", { hasText: "完成" }).click(); await p.locator(".sh").waitFor({ state: "detached" }); await settle(p, 800); } }, nowWeek: { go: (p) => sortBy(p, "週次票房") }, nowTotal: { go: (p) => sortBy(p, "累計票房") }, nowFirms: { go: async (p) => { await nowFlt(p); await p.locator(".fg-h button").last().click(); await p.locator(".bar-save").waitFor(); await settle(p, 800); } },
  oldFilt: { go: async (p) => { await sub("歷年電影")(p); await p.locator(".fp", { hasText: "更多篩選" }).click(); await p.locator(".fg").first().waitFor(); await settle(p, 600); } },
  soon: { go: sub("即將上映") }, old: { go: sub("歷年電影") }, fest: { go: sub("影展") },
  film: { url: SHOTS.film.url, go: async (p) => { await p.waitForSelector(".cn-v"); await settle(p, 2500); } }, cinema: SHOTS.cinema,
  // 評分卡（沒登入＝沒記過；登入的示範帳號記過）、新增紀錄、我的紀錄（收著、按了更改）
  card: { url: SHOTS.film.url, go: cardAt }, cardMine: { url: SHOTS.film.url, inn: true, go: cardAt }, recOut: { url: SHOTS.film.url, go: async (p) => { await cardAt(p); await p.locator(".cm-ask .cm-num").nth(7).click(); await p.locator(".page.rec").waitFor(); await settle(p, 1500); } },
  // 新增紀錄：選了日期、補在舊的那一次、選了直的和橫的特典圖
  recDay: { url: SHOTS.film.url, inn: true, go: async (p) => { await recAt(p); await p.locator(".lg-day").getByText("今天").click(); await settle(p, 500); await p.locator("textarea.lg-ta").fill("好看"); await settle(p, 300); } },
  recPick: { url: SHOTS.film.url, inn: true, go: async (p) => { await recAt(p); await p.locator(".lg-day").getByText("今天").click(); await settle(p, 400); const same = p.getByText("其實又看了一次？"); if (await same.count()) { await same.click(); await settle(p, 400); } await p.getByText("不是新的一次？").click(); await p.locator(".lg-menu button").first().click(); await settle(p, 500); } },
  recGift: { url: SHOTS.film.url, inn: true, go: async (p) => { await recAt(p); await p.evaluate(() => { const a = window.__app, im = (w, h) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'><rect width='${w}' height='${h}' fill='#b5651d'/></svg>`), g = (label, src) => ({ b: { kind: "poster", d: "", cinema: "" }, label, sub: "台北信義威秀影城", src, auto: 1 }); a.postDraft.gifts = [g("A3 海報", im(200, 300)), g("海報", im(320, 180)), g("特典", "")]; }); await p.locator(".lg-day").getByText("今天").click(); await settle(p, 500); await p.locator(".lg-end").scrollIntoViewIfNeeded(); } },
  rec: { url: SHOTS.film.url, inn: true, go: recAt }, recNew: { url: (d) => "/?m=" + encodeURIComponent(d.films[2]), inn: true, go: recAt }, recMine: { url: SHOTS.film.url, inn: true, go: mineAt }, recScore: { url: SHOTS.film.url, inn: true, go: async (p) => { await mineAt(p); await p.locator(".sec-act").first().click(); await p.locator(".cm-num").first().waitFor(); await settle(p, 800); } },
  streams: { url: SHOTS.film.url, go: async (p) => { await p.waitForSelector(".cn-v"); await settle(p, 2000); await p.locator(".hero-stream").first().click(); await p.locator(".sh .sm-w").first().waitFor(); await settle(p, 800); } }, // 電影頁「哪裡可以線上看」的面板
  rates: { url: SHOTS.film.url, go: async (p) => { await p.waitForSelector(".cn-v"); await p.locator(".ratings .rate").first().click(); await p.locator(".rs").first().waitFor(); await settle(p, 800); } }, // 電影頁「評分」的面板
  festDay: { go: async (p) => { await sub("影展")(p); await p.locator(".fest-days .chip").nth(1).click(); await settle(p, 800); } }, // 影展：看某一天
  cities: { inn: true, go: async (p) => { await p.locator("#root .item").first().waitFor(); await p.waitForTimeout(1500); await p.locator("#root .qg-c", { hasText: "依影城找" }).click(); await p.locator("#root .bar .back").last().waitFor(); await settle(p, 800); } },
  // 影集：頁籤的三個分頁、類別面板、搜尋、影集頁、平台面板、收藏（清單用 TV_DATA 給的，見 promo-shots）
  tv: { set: TVSET, go: tvGo() }, tvNew: { set: TVSET, go: tvGo("最近首播") }, tvUp: { set: TVSET, go: tvGo("即將播出") },
  tvGenre: { set: TVSET, go: async (p) => { await tvGo()(p); await p.locator("#root .fbar .fp").first().click(); await p.locator(".fs-c").first().waitFor(); await settle(p, 600); } },
  tvFind: { set: TVSET, go: async (p) => { await tvGo()(p); await p.locator("#root input.field").fill("魷魚"); await p.locator("#root .item .thumb,#root .empty").first().waitFor(); await settle(p, 1500); } },
  tvShow: { set: TVSET, url: () => "/?tv=93405", go: async (p) => { await p.locator(".hero-go").waitFor(); await settle(p, 2500); } },
  // 電影頁的「同名影集」那一列（執行時要加 TV_TWIN=1，示範帳號才會假裝查得到）
  filmTwin: { set: TVSET, url: SHOTS.film.url, go: async (p) => { await p.waitForSelector(".cn-v"); const r = p.locator("#root .item", { hasText: "同名影集" }).first(); await r.waitFor(); await r.evaluate((e) => e.scrollIntoView({ block: "center" })); await settle(p, 1200); } },
  tvShowOne: { set: TVSET, url: () => "/?tv=95717", go: async (p) => { await p.locator(".hero-go").waitFor(); await settle(p, 2500); } },
  tvRates: { set: TVSET, url: () => "/?tv=93405", go: async (p) => { await p.locator(".ratings .rate").first().waitFor(); await p.locator(".ratings .rate").first().click(); await p.locator(".rs").first().waitFor(); await settle(p, 800); } }, // 影集頁「評分」的面板
  tvStream: { set: TVSET, url: () => "/?tv=93405", go: async (p) => { await p.locator(".hero-go").click(); await p.locator(".sh .item").first().waitFor(); await settle(p, 800); } },
  tvRec: { inn: true, set: TVSET, url: () => "/?tv=93405", go: async (p) => { await p.locator(".cm-card .cm-ask,.cm-card .cm-log").waitFor(); await settle(p, 2000); await p.locator(".cm-card .cm-log,.cm-ask .cm-num:nth-child(8)").first().click(); await p.locator(".page.rec").waitFor(); await settle(p, 1500); await p.locator(".lg-seen .cm-tag").first().click(); await settle(p, 1200); } },
  tvWatch: { inn: true, set: { ...TVSET, watchShows: TVFAV }, go: async (p) => { await SHOTS.watch.go(p); await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await settle(p, 800); } },
  // 社群、個人頁、片單裡的影集：示範資料的第二筆換成影集（伺服器回的是片名，App 自己換成影集的鍵）
  mePosts: { inn: true, data: postData, go: async (p) => { await tab(p, "個人頁"); await settle(p, 1500); await p.locator(".pf-fol button,.pf-stat").filter({ hasText: "貼文" }).first().click(); await p.locator("#root .po").first().waitFor(); await settle(p, 1000); } },
  discNotes: { inn: true, data: noteData, url: SHOTS.film.url, go: async (p) => { await p.waitForSelector(".cn-v"); await settle(p, 1500); await p.locator(".hero-talk").first().click(); await p.locator("#root .po").first().waitFor(); await settle(p, 1000); } },
  socialGrp: { inn: true, data: grpData, go: SHOTS.social.go },
  socialMini: { inn: true, data: miniData, go: SHOTS.social.go },
  tvSocial: { inn: true, set: TVSET, data: tvData, go: SHOTS.social.go }, tvMe: { inn: true, set: TVSET, data: tvData, go: async (p) => { await tab(p, "個人頁"); await settle(p, 1500); await p.locator(".diary-seg .seg button", { hasText: "影集" }).click(); await settle(p, 1500); } },
  tvTour: { set: { tvTourSeen: 0 }, go: async (p) => { await tab(p, "影集"); await p.locator(".tour").waitFor(); await settle(p, 600); } },
  favsTv: { inn: true, set: { ...TVSET, favTab: "t", favShows: TVFAV }, go: favsGo }, favsTvNone: { inn: true, set: { ...TVSET, favTab: "t" }, go: favsGo },
  homeTv: { inn: true, set: { ...TVSET, favTab: "t", favShows: TVFAV }, go: async (p) => { await p.locator(".fav-home .hwk-c").first().waitFor(); await p.locator(".fav-home").scrollIntoViewIfNeeded(); await settle(p, 1500); } },
  homeFind: { inn: true, set: TVSET, go: async (p) => { await p.locator("#root input.field").fill("魷魚遊戲"); await p.locator("#root .pill.none").first().waitFor(); await settle(p, 1500); } }, social: SHOTS.social, me: { inn: true, go: async (p) => { await tab(p, "個人頁"); await settle(p, 1500); } },
  // 個人卡片最擠的時候：三個社群帳號、徽章、數字很大、自我介紹兩行；沒有自我介紹
  meFull: { inn: true, data: (d) => cardOf(d, { th: "a", ig: "b", tw: "c", bg: "moon", bio: "海報獵人です。一週看一部，最喜歡坐第五排。" }, { followers: 1283, following: 356, films: 1288, year: 129, notes: 412, lists: 28, gifts: 334 }), go: async (p) => { await tab(p, "個人頁"); await settle(p, 1500); } },
  meSoc: { inn: true, data: (d) => cardOf(d, { th: "a", ig: "b", tw: "c", bio: "" }, {}), go: async (p) => { await tab(p, "個人頁"); await settle(p, 1500); } },
  meSoc1: { inn: true, data: (d) => cardOf(d, { ig: "b" }, {}), go: async (p) => { await tab(p, "個人頁"); await settle(p, 1500); } },
  meSoc2: { inn: true, data: (d) => cardOf(d, { th: "a", ig: "b" }, {}), go: async (p) => { await tab(p, "個人頁"); await settle(p, 1500); } },
  ...NONE, // 新帳號的空畫面
  ...QUICK, // 快速紀錄、加入片單（promo-shots.mjs）
  ...LISTS, // 片單、今年（promo-shots.mjs）
  settings: { inn: true, go: setting }, textSize: { inn: true, go: async (p) => { await setting(p); await p.locator("#root .item", { hasText: "文字大小" }).first().click(); await p.locator(".tz").waitFor(); await settle(p, 500); } }, shareApp: { inn: true, go: async (p) => { await setting(p); await p.getByText("把片刻分享給朋友", { exact: true }).first().click(); await p.locator(".fixbar").waitFor(); await settle(p, 500); } }, log: { inn: true, go: async (p) => { await setting(p); await p.locator("#root .item", { hasText: "更新內容" }).first().click(); await p.locator(".cl-h").first().waitFor(); await settle(p, 400); } }, about: { inn: true, go: async (p) => { await setting(p); await p.getByText("關於片刻", { exact: true }).first().click(); await p.locator(".tmdb-cr").waitFor(); await settle(p, 900); } }, meet: SHOTS.meet, watch: SHOTS.watch,
  watchMany: { inn: true, set: many, go: SHOTS.watch.go }, watchAt: { inn: true, set: many, go: watchAt }, watchOn: { inn: true, set: many, go: async (p) => { await watchAt(p); await p.locator(".fs-row", { hasText: "Netflix" }).click(); await p.waitForTimeout(300); await p.locator(".sh-r").click(); await settle(p, 1500); } }, // 待看清單片很多：平常、選平台的面板、篩選後
  // 用手機登入電腦：電腦的登入頁（手機掃之前、之後）、手機的確認頁、輸入代碼、同步與登出（示範資料在 promo-shots 的 sync/qr-…）
  login: { go: async (p) => { await tab(p, "個人頁"); await p.locator("#root .me-login .btn").click(); await p.locator(".lq-q.on,.lq-q b").first().waitFor(); await settle(p, 500); } }, loginSeen: { go: async (p) => { await p.route("**/api/sync/qr-poll", (r) => r.fulfill({ json: { ok: true, st: "seen", num: 47 } })); await tab(p, "個人頁"); await p.locator("#root .me-login .btn").click(); await p.locator(".lq-q b").waitFor(); await settle(p, 500); } },
  qrOkAdm: { inn: true, url: () => "/?ql=87654321", go: async (p) => { await p.locator(".qk-n button").nth(1).click(); await p.getByText("電腦也可以用管理員專區").click(); await settle(p, 500); } }, // 管理員看到的，開關打開
  qrOk: { inn: true, url: () => "/?ql=12345678", go: async (p) => { await p.locator(".qk-n button").nth(1).click(); await settle(p, 500); } }, qrOut: { url: () => "/?ql=12345678", go: async (p) => { await p.locator(".qk").waitFor(); await settle(p, 500); } },
  sync: { inn: true, go: async (p) => { await setting(p); await p.getByText("同步與登出", { exact: true }).first().click(); await p.getByText("登出其他裝置", { exact: true }).waitFor(); await settle(p, 500); } },
  ...ADMIN,
  // 影人頁、首頁收藏的影人：頭貼有沒有切到臉（挑臉在照片上高低不同的幾位）
  person: { url: () => "/?pe=3675217", go: async (p) => { await p.locator(".pp-av.big img").waitFor(); await settle(p, 1500); } }, person2: { url: () => "/?pe=581798", go: async (p) => { await p.locator(".pp-av.big img").waitFor(); await settle(p, 1500); } },
  // 我的收藏 → 電影：上面已收藏的、下面現正上映的
  favs: { inn: true, go: favsGo },
  // 我的收藏的另外三種：影城、影人、發行商（有收藏時）
  favsCinema: { inn: true, set: { favTab: "c" }, go: favsGo }, favsPeople: { inn: true, set: { favTab: "p", favPeople: FACES }, go: favsGo }, favsFirm: { inn: true, set: { favTab: "i", favIssuers: ["車庫娛樂", "天馬行空數位"] }, go: favsGo },
  favPeople: { inn: true, set: { favTab: "p", favPeople: FACES }, go: async (p) => { await p.locator(".fv-p img").first().waitFor(); await p.locator(".fv-p").first().scrollIntoViewIfNeeded(); await settle(p, 1500); } },
  amaBox: { inn: true, data: amaData(1), go: (p) => amaBox(p) }, amaBoxOn: { inn: true, data: amaData(2, { old: 1 }), go: (p) => amaBox(p) }, ama: { inn: true, data: amaData(1), go: themePage("ama", true) }, amaNone: { inn: true, data: amaData(0), go: themePage("ama", false) }, amaOne: { inn: true, data: amaData(2), go: openOne("ama") }, amaAgain: { inn: true, data: amaData(2, { again: 1 }), go: async (p) => { await themeBox(p, "ama"); await p.locator(".bx-un:not(.wait)").waitFor(); await settle(p, 900); } }, amaClip: { inn: true, data: amaData(2), go: clipAt("ama") },
  histBox: { inn: true, data: themeData("hist", 2), go: (p) => themeBox(p, "hist") }, hist: { inn: true, data: themeData("hist", 1), go: themePage("hist", true) }, histOne: { inn: true, data: themeData("hist", 3), go: openOne("hist") }, histUn: { inn: true, data: themeData("hist", 3, { un: 1, show: "moon" }), go: async (p) => { await tab(p, "個人頁"); await p.locator(".bx-un:not(.wait)").waitFor(); await settle(p, 900); } }, histName: { inn: true, data: themeData("hist", 3), go: SHOTS.social.go },
  amaUn: { inn: true, data: amaData(2, { un: 1, show: "moon" }), go: async (p) => { await tab(p, "個人頁"); await p.locator(".bx-un:not(.wait)").waitFor(); await settle(p, 900); } }, amaName: { inn: true, data: amaData(2), go: SHOTS.social.go }, amaTour: { inn: true, data: amaData(0), set: { monthTourSeen: 0 }, go: async (p) => { await amaBox(p); await p.locator(".tour").waitFor(); await settle(p, 500); } },
  pick: SHOTS.pick, pickNone: SHOTS.pickNone, pickOne: SHOTS.pickOne, now: SHOTS.now, nowLuck: SHOTS.nowLuck, nowLuckOne: SHOTS.nowLuckOne, filmLuck: SHOTS.filmLuck, filmLuckAt: SHOTS.filmLuckAt, filmLuckMany: SHOTS.filmLuckMany, filmLuckTwo: SHOTS.filmLuckTwo, filmLuckDay: SHOTS.filmLuckDay,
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
    const bb = { newContext: async (o) => { const c = await b.newContext(o); await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js" || /^\/(badge-(ama|hist)\.webp|badge3d\.js|fonts\/hand)/.test(u.pathname)), (r) => { const u = new URL(r.request().url()).pathname, f = ROOT + (u === "/" ? "/index.html" : u); return r.fulfill({ body: u === "/app.js" ? fs.readFileSync(f, "utf8").replace("async syncStart(){", "async syncStart(){globalThis.__app=this;") /* 有的頁面要直接放示範資料（recGift） */ : fs.readFileSync(f), contentType: TYPE[path.extname(f)] }); }); return c; } };
    pg = await open(bb, s.data ? s.data(d) : d, { site, url: s.url ? s.url(d) : "/", inn: s.inn, set: { ...(process.env.DESIGN_FS ? { textSize: Number(process.env.DESIGN_FS) } : {}), ...(typeof s.set === "function" ? s.set(d) : s.set || {}), textTourSeen: 1, listAddTourSeen: 1, qrTourSeen: 1, qrPcTourSeen: 1 }, scheme: schemes[0], scale: 1, w, h: w >= 768 ? 900 : 790 });
    await s.go(pg, d); await settle(pg, 700); await ready(pg);
    const got = [];
    for (const s of schemes) {
      await pg.emulateMedia({ colorScheme: s }); await pg.waitForTimeout(400);
      const text = await pg.evaluate(measure), r = await pg.evaluate(design), y = await pg.evaluate(() => window.scrollY);
      if (!/^card/.test(n)) await pg.evaluate(() => window.scrollTo(0, 0)); await pg.waitForTimeout(250);
      await pg.screenshot({ path: `${out}/${n}-${w}-${s}.png` }); await pg.evaluate((y) => window.scrollTo(0, y), y);
      // 影集的鍵（tv:95717）不可以露在畫面上或讀螢幕的字裡：要顯示的都該換成片名
      const raw = await pg.evaluate(() => [document.body.innerText, ...[...document.querySelectorAll("[aria-label]")].map((e) => e.getAttribute("aria-label"))].join("\n").match(/tv:\d+/g) || []);
      const broke = await pg.evaluate(() => (/出了點問題/.test((document.querySelector("#root .bar") || {}).textContent || "") ? [`這一頁壞了：${document.querySelector("#root .content").innerText.split("\n")[0]}`] : [])); // 錯誤頁的版面也很整齊，不可以算通過
      got.push([s, { bad: [...broke, ...(text.sw > 0 ? [`橫向超出 ${text.sw}px`] : []), ...text.o, ...r.bad, ...(raw.length ? [`畫面上露出影集的鍵：${[...new Set(raw)].join("、")}`] : [])], note: r.note, cw: r.w }]);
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
