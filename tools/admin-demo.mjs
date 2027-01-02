// 管理員專區的示範資料（帳號、數字都是虛構的，不連正式伺服器）：tools/design-check.mjs 的管理員頁面、test/admin-pages.mjs 共用
const H = 36e5, DAY = 864e5, now = Date.now(), day = (n) => new Date(now - n * DAY).toISOString().slice(0, 10);
const EV = { nowchain: 21, nowpick: 15, nowfilm: 18, pkfilm: 5, pknowgo: 3, nowshare: 1, stream: 47, streamgo: 19, pick: 23, pickgo: 12, wfilt: 9, mcard: 14, mshare: 8, plink: 11, spage: 4, meetnew: 4, meetopen: 6, ivopen: 16, ivshare: 5, ivlink: 9, badge: 33, year: 28, month: 12, monthnews: 7, monthbox: 3, monthfilm: 9, monthpost: 2, ncpush: 14, nccard: 6, nclist: 3, ntev: 8, ntfav: 11, ntsoc: 5, railfilm: 26, railnext: 13, recsave: 31, lnew: 2, llike: 4, stub: 7, bell: 2, textsize: 3, festlog: 2 };
const N = (i) => ({ fetch: 9200 - i * 210, "fetch-hit": 7100, social: 8200 - i * 150, sync: 2100, push: 640, version: 900, page: 1300, login: 14, logout: 3, "act-vote": 38 - i, "act-note": 17, "act-updown": 52, "act-follow": 9, "act-seen": 44, "act-gift": 6, "fetch-fail": 4, "ff-tw": 3, "ff-atm": 1, "push-fav": 120, "push-social": 64, "push-gone": 2, "ver-s-0.1.0(192)": 61, "ver-s-0.1.0(188)": 12, "ver-g-1.1.66": 34, "ver-g-1.1.60": 7, "web-s-2026.12.28-2140": 48, "ev-os-app-d": 73 - i, "ev-og-app-d": 41, "ev-oi-app-d": 58, "ev-oa-app-d": 16, "ev-op-app-d": 3, "ev-oi-web-d": 49, "ev-oa-web-d": 27, "ev-op-web-d": 38, ...Object.fromEntries(Object.entries(EV).flatMap(([k, v]) => [["ev-" + k, Math.max(0, v - i)], [`ev-${k}-d`, Math.ceil(v / 2)]])) });
const NAMES = ["小企鵝", "阿哲", "小美", "電影兔", "大頭", "", "夜貓子看片", "", "蘇菲的電影票", "阿凱"], COLORS = ["orange", "blue", "purple", "teal", "red", "blue", "green", "blue", "pink", "blue"], PLATS = ["ios", "android", "apple", "google", "other"];
/** 票根樣式回報的示範：照片是畫出來的假票根（寫明示範），不是真的票。依序：沒有專屬款、有專屬款、沒附照片 */
export function stubsDemo() {
  const pic = (w, h, c) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#8a8378"/><rect x="24" y="24" width="${w - 48}" height="${h - 48}" fill="${c}"/>${[0, 1, 2, 3].map((i) => `<rect x="48" y="${100 + i * 44}" width="${(w - 96) * (i % 2 ? 0.55 : 0.8)}" height="16" fill="#00000066"/>`).join("")}<text x="48" y="76" font-size="28" fill="#000">示範照片</text></svg>`);
  const x = (id, d, more) => ({ id, paper: "thermal", dir: "v", color: "#FAFAF7", year: 0, note: "", url: "", at: now - d * DAY, done: 0, name: "小美", ...more });
  return [
    x(5, 1, { cinema: "台北信義威秀影城", color: "#3A5FA8", year: 2026, url: pic(360, 560, "#dfe8f6"), name: "阿哲" }), x(4, 3, { cinema: "新月豪華影城", paper: "card", dir: "h", color: "#F3DE8A", year: 2025, note: "右邊有一條副券，可以撕下來", url: pic(560, 320, "#F3DE8A") }), x(6, 0, { cinema: "全美戲院", color: "#D58EA1", name: "" }),
    x(2, 9, { cinema: "天台影城", paper: "card", color: "#A3C9A4", url: pic(320, 480, "#A3C9A4"), done: 2 }), x(1, 40, { cinema: "哈拉影城", paper: "card", dir: "h", color: "#B9A3B8", year: 2025, done: 1 }),
  ];
}
/** 貼文管理的示範：兩則別人還看得到、一則自動隱藏、兩則處理過的；帶狀態的假伺服器 */
export function notesDemo() {
  const x = (m, id, by, text, hours, more = {}) => [m, { id, x: text, by, at: now - hours * H, sp: 0, hidden: 0, keep: 0, why: {}, ...more }];
  const rows = [
    x("沙丘第三部", 11, "電影兔", "最後保羅自己走進沙漠，那一段配樂完全停掉，只剩風聲。前面鋪了兩部的預言在這裡整個翻過來，走出影廳還在想。", 5, { s: 9, why: { spoiler: 2 } }),
    x("孤味", 12, "大頭", "你根本不懂電影，少在這裡裝懂。", 8, { r: 1, why: { abuse: 1 } }), x("沙丘第三部", 13, "", "便宜電影票加我，全台影城都有，名額有限。", 12, { hidden: 1, why: { spam: 5 } }),
    x("神隱少女", 14, "阿哲", "小時候看覺得湯婆婆可怕，現在看覺得是白龍忘了名字比較可怕。", 40, { s: 10, keep: 1, why: { spoiler: 1 } }), x("孤味", 15, "小企鵝", "買票找我。", 60, { hidden: 1, keep: 2, why: { spam: 2 } }),
  ];
  const recent = [x("沙丘第二部", 21, "小美", "重看還是覺得沙蟲那場最震撼。", 2, { s: 9 }), x("神隱少女", 22, "夜貓子看片", "大銀幕看海上列車，值得。", 6, { s: 10 })];
  return (q) => {
    const at = rows.findIndex(([m, n]) => m === q.m && n.id === q.id), n = at >= 0 ? rows[at][1] : null;
    if (q.op === "hide" && n) Object.assign(n, { hidden: 1, keep: 2 }); if (q.op === "restore" && n) Object.assign(n, { hidden: 0, keep: 1 }); if (q.op === "delete" && n) rows.splice(at, 1);
    if (/^(hide|restore|delete)$/.test(q.op)) return { ok: true };
    if (q.op === "recent") return { recent: recent.map(([m, y]) => ({ ...y, m })), total: recent.length };
    if (q.op === "flagged") { const flagged = {}; for (const [m, y] of rows) (flagged[m] ||= []).push({ ...y, keep: y.keep ? 1 : 0 }); return { flagged }; }
  };
}
/** 被檢舉的片單的示範 */
export function listsDemo() {
  const f = (t, i, y) => ({ k: t.replace(/[^\p{L}\p{N}]/gu, ""), t, i, y }), x = (code, t, by, films, more = {}) => ({ code, t, by, nf: films.length, n: 0, up: now - H, f: films.slice(0, 5), films, rep: 1, ...more });
  let l = [x("AAAAAAAA", "看了會睡著的片", "大頭", [f("沙丘：第三部", "tt31378509", 2026), f("沙丘：第二部", "tt15239678", 2024), f("孤味", "tt13271694", 2020), f("神隱少女", "tt0245429", 2001)], { rep: 2, x: "喜歡這些的人品味都有問題。" }), x("BBBBBBBB", "便宜票加我", "", [f("神隱少女", "tt0245429", 2001)]), x("CCCCCCCC", "不適當的名字", "阿凱", [f("孤味", "tt13271694", 2020)], { hidden: 1, rep: 0 })];
  return (q) => { const y = l.find((z) => z.code === q.code); if (q.op === "list-hide") { y.hidden = q.on ? 1 : 0; y.rep = 0; } if (q.op === "list-clear") y.rep = 0; l = l.filter((z) => z.hidden || z.rep); return { ok: true, list: l }; };
}
/** 意見回饋的示範：沒看過的兩則、處理中一則、處理好一則 */
export function fbDemo() {
  const x = (id, cat, text, hours, who, more = {}) => ({ id, cat, text, ver: "2027.01.02", plat: "iPhone", os: "", at: now - hours * H, status: "new", reply: "", rat: 0, log: [], who, in: 1, ...more });
  let l = [x("demo-fb-01", "bug", "分享圖卡存到相簿之後，海報是一片灰色，重開 App 就好了。", 30, "小美"), x("demo-fb-02", "idea", "希望待看清單可以照上映日期排。", 6, "", { in: 0, plat: "Android" }), x("demo-fb-03", "data", "全美戲院今天的場次好像少一場。", 50, "阿哲", { status: "doing", log: [{ at: now - 40 * H, status: "doing", text: "收到，我查一下。" }] }), x("demo-fb-04", "other", "謝謝你做這個 App。", 90, "電影兔", { status: "done", log: [{ at: now - 80 * H, status: "done", text: "謝謝你。" }] })];
  return (q) => {
    const f = l.find((y) => y.id === q.id); if (/^(update|delete)$/.test(q.op) && !f) return { error: "找不到這一則" };
    if (q.op === "delete") l = l.filter((y) => y !== f);
    if (q.op === "update" && q.unlog !== undefined) f.log = f.log.filter((e) => e.at !== q.unlog); else if (q.op === "update") f.log = [...f.log, { at: Date.now(), status: q.status, text: q.reply }];
    if (q.op === "update") f.status = f.log.length ? f.log.at(-1).status : "new";
    return { ok: true, list: l.map((y) => ({ ...y })).sort((a, b) => b.at - a.at), open: l.filter((y) => /new|doing/.test(y.status)).length, ...(q.op === "update" && q.unlog === undefined ? { push: { sent: 1 } } : {}) };
  };
}
/** 使用者上傳的照片的示範：照片是畫出來的色塊（寫明示範）。被檢舉兩張、要手動刪一張，其他是一般的 */
export function uploadsDemo() {
  const pic = (w, h, c, n) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${c}"/><circle cx="${w * 0.62}" cy="${h * 0.4}" r="${w * 0.2}" fill="#ffffff55"/><text x="24" y="${h - 28}" font-size="30" fill="#fff">示範照片 ${n}</text></svg>`);
  const x = (id, hours, name, c, more = {}) => ({ id, url: pic(more.w || 600, more.h || 800, c, id), del: "https://ibb.co/demo/" + id, gone: 0, rm: 0, wiped: 0, at: now - hours * H, name, used: 0, posted: 0, face: 0, kind: "", share: 0, rep: 0, ...more });
  return [
    x(6, 30, "", "#7d6b8a", { gone: 1, rm: 2, wiped: 1 }), x(12, 3, "電影兔", "#8a5a44", { used: 2, share: 1, rep: 2 }), x(11, 9, "大頭", "#3f6f8c", { kind: "post", posted: 1, rep: 1, w: 900, h: 600 }),
    x(10, 12, "小美", "#5b7f5a", { used: 1, share: 1 }), x(9, 20, "阿哲", "#a8744f", { kind: "avatar", face: 1, w: 320, h: 320 }), x(8, 26, "夜貓子看片", "#4a4f78", { kind: "reply", posted: 1 }), x(7, 28, "小企鵝", "#9a5a6a", { kind: "post", posted: 1, w: 800, h: 600 }), x(5, 50, "蘇菲的電影票", "#6f6f6f", { gone: 1, rm: 1 }), x(4, 70, "阿凱", "#3c7a78", {}),
  ];
}
/** 特別場回報的示範：從場次表（showtimes.json 的格式）挑三部，場次是真的、回報是假的。依序：兩種說法、一樣多票、不是特別場 */
export function showsDemo(data, names = {}) {
  const key = (t) => t.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""), flat = (l) => { const x = l.replace(/\s+/g, "").toUpperCase(); return x === "一般場" ? "" : x; }, d = new Date(Date.now() + 32 * H).toISOString().slice(0, 10), pend = [], on = [], used = new Set();
  const say = [{ e: [{ poster: 2, gift: 1 }, { poster: 2 }, { poster: 1 }], x: ["影城粉專說這幾場會送海報"], n: 3 }, { e: [{ "t:映後座談場": 1, special: 1 }], x: [], n: 1 }, { e: [{ no: 1 }, { no: 1 }], x: ["官網這兩場沒有寫特別場"], n: 2 }];
  for (const [c, v] of Object.entries(data.cinemas)) for (const m of (v.schedules || {})[d] || []) for (const r of m.versions) {
    const s = say[pend.length ? new Set(pend.map((x) => x.k)).size : 0], k = key(m.title), ts = r.times.filter((t) => t > "05:00");
    const one = (t) => ({ c, d, t, k, l: flat(r.label), title: m.title, cn: names[c] || c });
    if (used.has(c) || used.has(k) || /場|[(（]/.test(r.label + m.title)) continue;
    if (!s) { if (on.length < 2 && ts.length > 1) { used.add(c).add(k); on.push({ ...one(ts[0]), e: "cheer" }, { ...one(ts[1]), e: "cheer" }); } continue; }
    if (ts.length < s.n) continue;
    used.add(c).add(k);
    for (let i = 0; i < s.n; i++) { const e = s.e[i]; pend.push({ ...one(ts[i]), e, n: Object.values(e).reduce((a, b) => a + b, 0), x: i ? [] : s.x }); }
  }
  return { pend, on };
}
export function adminDemo(films = ["沙丘：第三部", "復仇者聯盟：末日", "魔法壞女巫：第二部", "名偵探柯南：高速公路的墮天使"], over = false, shows = { pend: [], on: [] }) {
  const dn = notesDemo(), dl = listsDemo(), df = fbDemo();
  const days = Array.from({ length: 14 }, (_, i) => ({ day: day(i), devices: 305 - i * 6, accounts: 96 - i * 2, n: N(i) }));
  const top = (l) => l.map((x, i) => ({ id: x, label: x, n: 41 - i }));
  const accounts = Array.from({ length: 60 }, (_, i) => { const k = i % 10, name = NAMES[k] && NAMES[k] + (i >= 10 ? Math.floor(i / 10) : ""), ds = Array.from({ length: [3, 1, 2, 1, 0, 1, 2, 0, 1, 0][k] }, (_, j) => ({ at: now - i * 19 * H - j * 3 * DAY, ...(j === 1 ? { qr: 1 } : {}) })), dv = Array.from({ length: [2, 1, 0, 1, 0, 0, 1, 0, 1, 0][k] }, (_, j) => ({ plat: PLATS[(i + j * 2) % 5], favs: 3 + i, kinds: ["open", "pre", "reply", "news"].slice(j), at: now - i * 7 * H }));
    return { id: (0xa10593 + i * 7919).toString(16).slice(0, 6), name, color: COLORS[k], pub: k % 3 !== 2, hidden: k === 9, devices: ds.length, last: ds[0] ? ds[0].at : 0, ds, dv, subs: dv.length, synced: k !== 7, at: k !== 7 ? now - i * 5 * H : 0, entries: [128, 42, 17, 86, 5, 0, 33, 2, 61, 1][k], notes: [31, 12, 3, 40, 0, 0, 8, 0, 22, 0][k], way: ["both", "google", "apple", "google", "google"][i % 5], ...(i === 4 ? { reports: { avatar: 1 } } : i === 9 ? { reports: { name: 2 } } : {}) }; });
  const subs = accounts.flatMap((a) => a.dv.map((x) => ({ who: { id: a.id, name: a.name }, ...x }))).concat({ who: null, plat: "google", favs: 2, kinds: ["open"], at: now - 9 * H });
  const watch = top([...films, "美女與野獸", "美女與野獸〔1991〕", "灰姑娘", "某部影展片"]).map((x, i) => ({ ...x, ...(x.label === "灰姑娘" ? { mix: 1 } : x.label === "某部影展片" ? {} : { fid: "tt100000" + i, y: x.label.includes("1991") ? 1991 : x.label === "美女與野獸" ? 2017 : 2026 }) }));
  const film = (l) => l.map((t, i) => [t, 40 - i * 3, { k: t, f: i === 2 ? undefined : "tt100000" + i }]);
  const more = {
    seen: [{ id: "films", l: film(films) }, { id: "months", l: [["2026-12", 820], ["2026-11", 640]] }], time: [{ id: "hours", l: [["19", 210], ["14", 160]] }, { id: "cinemas", l: [["台北信義威秀影城", 52], ["光點華山電影館", 18]] }],
    gift: [{ id: "kinds", l: [["poster", 80], ["card", 30], ["other", 12]] }, { id: "films", l: film(films) }, { id: "cinemas", l: [["台北信義威秀影城", 22]] }], photo: [{ id: "kinds", l: [["post", 40], ["", 28], ["avatar", 18]] }],
    top: [{ id: "years", l: [["2026", 15]] }, { id: "films", l: film(films) }], grid: [{ id: "years", l: [["2026", 11]] }, { id: "films", l: film(films) }], bell: [{ id: "people", l: [["小企鵝", 9], ["", 2]] }],
    follows: [{ id: "people", l: [["小企鵝", 52], ["電影兔", 31]] }, { id: "wait", l: [["小美", 12]] }], activity: [{ id: "kinds", l: [["up", 1800], ["reply", 900], ["follow", 600]] }],
    entries: [{ id: "has", l: [["s", 5200], ["x", 1204], ["seen", 5010], ["loc", 3100], ["tm", 940], ["wth", 210], ["priv", 88], ["nofid", 40]] }, { id: "days", l: [[day(0), 44], [day(1), 61]] }], size: [{ id: "tables", l: [["entries", 6120], ["activity", 3300], ["follows", 940], ["new_table", 3]] }],
    invite: [{ id: "joined", l: [["阿哲", 0, { at: now - DAY, by: "小企鵝", used: 1 }], ["", 0, { at: now - 3 * DAY, by: "小企鵝" }], ["", 0, { at: now - 9 * DAY, by: "", gone: 1 }]] }], badge: [{ id: "first", l: [["小企鵝", 0], ["阿哲", 0]] }, { id: "moon", l: [["小企鵝", 0]] }, { id: "night", l: [] }, { id: "off", l: [] }],
  };
  const usage = { ok: true, today: day(0), days, all: Object.fromEntries(Object.entries(N(0)).filter(([k]) => /^(ev|act)-/.test(k) && !/-d$/.test(k)).map(([k, v]) => [k, v * 20])),
    totals: { accounts: 60, apple: 12, both: 12, sessions: accounts.reduce((x, a) => x + a.devices, 0), named: 48, pub: 36, diary: 54, subs: subs.length, linked: subs.length - 1, subsBy: { ios: 8, android: 8, apple: 8, google: 9, other: 4 },
      fav: { synced: 54, watch: { users: 43, total: 1187, top: watch }, cinemas: { users: 50, total: 2210, top: top(["台北信義威秀影城", "誠品電影院", "光點華山電影館"]) }, movies: { users: 22, total: 688, top: watch.slice(0, 6) }, people: { users: 14, total: 203, top: top(["是枝裕和", "宮﨑駿"]) }, issuers: { users: 8, total: 31, top: top(["車庫娛樂"]) } },
      size: { bytes: 48e6, entries: 6120, follows: 940, reqs: 12, activity: 3300, notes: 1204, feedback: 86 } },
    app: { today: day(0), days: Object.fromEntries(days.map((x, i) => [x.day, { "new-s": 5 - (i % 4), "new-g": 3 - (i % 3) }])), all: { "new-s": 141, "new-g": 73, "was-s": 12, "was-g": 6 }, group: { at: now - H, n: 97, by: { INSTALLED: 81, INVITED: 16 }, was: 95, wasDay: day(1), days: { [day(0)]: 97, [day(1)]: 95 } } },
    grow: { invite: { n: 36, days: { [day(0)]: 2, [day(1)]: 1 }, by: 14, theme: 4, mem: 1, use: 27, top: [{ name: "小企鵝", n: 11, at: 1, mem: 1 }, { name: "阿哲", n: 4, at: 1 }, { name: "", n: 1, at: 1 }] }, badge: { any: 96, off: 3, got: { first: 74, moon: 38, night: 12 }, months: [{ id: "m2026-12:year", n: 21 }] }, rec: { seen: [54, 6010], time: [28, 940], gift: [31, 122], photo: [24, 86], top: [15, 15], grid: [11, 11], bell: [19, 37] } },
    cf: Object.fromEntries(days.map((x, i) => [x.day, { app: 21000 - i * 300, ratings: 4700, other: 0, dobj: 31000, rr: (over && !i ? 3.6e6 : 2.9e6) - i * 5e4, rw: 21000, rrA: 2.4e6 - i * 5e4, rwA: 18000 }])), cfLimit: { req: 1e5, dobj: 1e5, rr: 5e6, rw: 1e5 }, cfAlert: [60, 80] };
  const pick = films.map((t, i) => ({ k: t, t, n: 60 - i * 7, avg: 8.1 - i / 3 }));
  const stats = { dist: [12, 20, 41, 80, 160, 420, 910, 1300, 820, 357], votes: pick, notes: pick };
  // 回報審核：同一部只差類別、對到別部片、兩種改法
  const genres = [
    { m: "沙丘第三部", n: 1, title: "沙丘：第三部", override: [878, 12], reports: [{ g: [12, 18, 28, 878], n: 1, src: "IMDb tt31378509｜Dune: Part Three（2026）", tid: 0, tp: "", more: { tt: "tt31378509", via: "i" } }] },
    { m: "沙丘第二部", n: 1, title: "沙丘：第二部", override: [878, 12], reports: [{ g: [878, 28], n: 1, src: "IMDb tt1160419｜Dune（2021）", tid: 438631, tp: "/qtSzr3bY8wP3lUDfTx2Qg5y5Qri.jpg", more: { tt: "tt1160419", via: "t", rd: "2021-09-16", rt: 155 } }] },
    { m: "孤味", n: 3, title: "孤味", override: [], reports: [{ g: [18, 10751], n: 2, src: "" }, { g: [18], n: 1, src: "" }] },
  ];
  /** 伺服器會回的：路徑、送來的內容 → 回什麼 */
  const reply = (path, body = {}) => {
    const q = body.body || {};
    if (path === "usage") return q.detail ? { ok: true, detail: { accounts, subs, sessions: [] } } : q.more ? { ok: true, more: more[q.more] } : q.days ? { ok: true, today: usage.today, days } : usage;
    if (path === "admin" && q.op === "genres") return { ok: true, result: { list: genres } };
    if (path === "admin" && /^genre-(apply|clear)$/.test(q.op)) { const i = genres.findIndex((x) => x.m === q.m); if (i >= 0) genres.splice(i, 1); return { ok: true, result: { ok: true } }; }
    if (path === "admin" && q.op === "shows") return { ok: true, result: { pend: shows.pend, on: shows.on } };
    if (path === "admin" && /^show-(set|drop)$/.test(q.op)) { const id = (x) => [x.c, x.d, x.t, x.k, x.l].join("|"), ids = q.s.map(id), out = (x) => ids.indexOf(id(x)) < 0; shows.pend = shows.pend.filter(out); if (q.op === "show-set") shows.on = [...shows.on.filter(out), ...(q.e ? q.s.map((x) => ({ ...x, e: q.e })) : [])]; return { ok: true, result: { ok: true, n: ids.length } }; }
    { const r = path === "admin" && dn(q); if (r) return { ok: true, result: r }; }
    if (path === "admin") return { ok: true, result: q.op === "stats-more" ? { more: stats } : { ok: true, flagged: {}, recent: [], list: [], stats: { movies: 812, votes: 4120, noteMovies: 301, notes: 1290, hosts: { [day(0)]: [1840, 2310] } } } };
    if (path === "users") {
      const a = accounts.find((x) => x.name && x.name === q.name);
      if (a && q.op === "hide") a.hidden = !!q.on; if (a && q.op === "clear") delete a.reports; if (a && q.op === "rename") a.name = q.to;
      if (q.op === "app-live") return { ok: true, site: "2026.12.28-2140", app: process.env.LIVE_SAME ? "2026.12.28-2140" : "2026.12.28-0500", run: null, auto: true };
      if (/^list/.test(q.op) && q.op !== "list") return dl(q);
      if (q.op === "film-can") return { ok: true, found: Object.fromEntries(q.list.map((x) => [x.k, x.k === "神隱少女" ? [] : [{ id: 1290879, t: "10 號艙房的女人", o: "The Woman in Cabin 10", y: 2025, p: "/9oPpcS03a2gcgKE3UYJlpGos7ya.jpg", g: [53], im: true }]])) };
      return { ok: true, list: q.op === "film-audit" ? ["romyandmicheleshighschoolreunion", "10號艙房的女人", "神隱少女"].map((t, i) => ({ k: t, title: t, diary: 3 - i, rated: 3 - i, notes: i, gifts: 0, favs: 0, fest: 0 })) : accounts.filter((x) => x.name && (x.reports || x.hidden)).map((x) => ({ name: x.name, color: x.color, pub: x.pub, hidden: x.hidden, films: x.entries, reports: x.reports || {} })), users: 48, merges: [], marks: { later: [], done: [{ c: "none|有了", k: "有了", t: "有了", name: "有了？！", g: [], p: "", at: Date.now() }] } };
    }
    if (path === "fb") return df(q);
    if (path === "admins") return { ok: true, root: ["owner@example.com"], extra: [] };
    return null;
  };
  return { reply, accounts, usage, films };
}
/** 這一頁的 /api/sync/… 換成示範資料 */
export async function adminRoute(p, a) {
  await p.route(/\/api\/sync\/(usage|admin|users|fb|admins)$/, (r) => { const u = new URL(r.request().url()).pathname.split("/").pop(); let b = {}; try { b = r.request().postDataJSON() || {}; } catch (_) {} return r.fulfill({ headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, json: a.reply(u, b) }); });
}
