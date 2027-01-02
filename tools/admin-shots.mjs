// 管理員專區每一頁怎麼走到：tools/design-check.mjs、tools/textsize-check.mjs 共用。資料是假的（tools/admin-demo.mjs）
import { settle, tab } from "./promo-shots.mjs";
import { MONTHS, WEEKS } from "../web/month-plan.js";
import { adminDemo, adminRoute, showsDemo, stubsDemo, uploadsDemo } from "./admin-demo.mjs";
const DATA = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/showtimes.json";
const NAMES = { "vscinemas-xinyi": "台北信義威秀影城", "showtimes-xinxin": "台北欣欣秀泰影城", "showtimes-hualien": "花蓮秀泰影城", "showtimes-keelung": "基隆秀泰影城", "showtimes-taitung": "台東秀泰影城", "showtimes-chiayi": "嘉義秀泰影城" };
let sched = null; // 特別場回報的示範要用真的場次，才比得出「現在寫什麼」
// 依序點哪幾列、哪個分頁（# 開頭的是分頁）走到那一頁
const adm = (steps = [], over = false, skip = 0) => ({ inn: true, go: async (p, d) => {
  const a = adminDemo(d.films.slice(0, 26), over, steps.includes("特別場回報") ? showsDemo(await (sched ||= fetch(DATA).then((r) => r.json())), NAMES) : undefined); d.social.me.admin = true; await adminRoute(p, a);
  for (const [k, v] of [["upload-list", { reported: 3, list: uploadsDemo(), fails: [{ at: Date.now() - 2 * 864e5, st: 400, msg: "Rate limit reached.", kb: 812 }] }], ["stub-list", { open: 3, list: stubsDemo() }], ["admin-month", { ok: true, plan: MONTHS, weeks: WEEKS, list: MONTHS.map((x, i) => ({ m: x.m, th: ["ama", "joy", "top", "anim", "home", "love", "act", "ghost", "old", "real", "tw", "year"][i], got: 0 })) }]]) d.social[k] = v;
  await tab(p, "個人頁"); await p.locator("[aria-label=設定],.bar button").last().click(); await settle(p, 900); await p.locator("#root .item", { hasText: "管理員專區" }).click(); await p.locator("#root .item", { hasText: "排程狀況" }).waitFor(); await settle(p, 600);
  for (const t of steps) { const has = new RegExp(`^${t.replace("#", "")}(（.*|公開|不公開)?$`); await p.locator(t[0] === "#" ? "#root .chip" : "#root .item.tap,#root .us-day,#root .up-grid button").filter({ has: p.locator(t[0] === "#" ? ":scope" : ".title,b", { hasText: has }) }).or(p.locator("#root .chip", { hasText: has })).first().click(); await settle(p, 600); }
  for (let i = 0; i < skip; i++) { const at = "#root .lg-film .title,#root .gr-same b", t = await p.locator(at).first().evaluate((e) => e.parentElement.textContent); await p.locator("#root .bar-save").click(); await p.waitForFunction(([a, x]) => { const e = document.querySelector(a); return e && e.parentElement.textContent !== x; }, [at, t]); await settle(p, 1500); } // 回報審核：跳過前幾部
} });
// 電影頁 → 資料有誤 → 換一張海報（海報是 TMDB 上《我們的救贖》真的那幾張）
const WALL = ["5fxJyq6CPh9wHwIU2E0lnZkzRPF zh TW", "77TCLM8VjjsHo9nl8HX99C9g2um zh CN", "rVutpgxvAR8QwfcDy1ICAhV45Js", "9qGFaC2XxzkusTqnQjjkdr3d4G1", "4JvPjkH0OXm6K1IFcjl2kk8gerC en US", "4w44Dj2rfv57S27RxXpRGTW3q7V en US", "6nhUrNotsIM2c9ByoAeveh2N5WK fr FR", "h3fC1hTtZW47OiJspWLFsa3Zyak fr FR", "tFzSSetNzvdaxms6RLfr2pyu9sM fr FR"].map((x) => { const [p, l = "", r = ""] = x.split(" "); return { p: `/${p}.jpg`, l, r }; });
const swap = (then = async () => {}, { wall = WALL } = {}) => ({ inn: true, url: () => "/?m=" + encodeURIComponent("我們的救贖"), go: async (p, d) => {
  await adminRoute(p, adminDemo(d.films.slice(0, 26), { over: {}, posters: {}, idents: {} })); d.social.me.admin = true; d.social["gift-wall"] = { ok: true, list: wall, tmdb: 1318864 };
  await p.getByText("資料有誤？").first().click(); await p.locator("#root .item", { hasText: "換一張海報" }).waitFor(); await settle(p, 600); await then(p);
} });
const wallOf = async (p) => { await p.locator("#root .item", { hasText: "換一張海報" }).click(); await p.locator(".ag-top").waitFor(); await settle(p, 1500); };
export const ADMIN = {
  posterFix: swap(), posterSwap: swap(wallOf), posterAll: swap(async (p) => { await wallOf(p); await p.locator(".gw-l", { hasText: "全部" }).click(); await settle(p, 1200); }),
  posterCmp: swap(async (p) => { await wallOf(p); await p.locator(".gw-i:not(.on)").first().click(); await p.locator(".ag-cmp").waitFor(); await settle(p, 1200); }),
  posterSet: swap(async (p) => { await wallOf(p); await p.locator(".gw-i:not(.on)").first().click(); await p.locator("#root .bar-save").click(); await p.locator("#root .hero-go").first().waitFor(); await settle(p, 2500); await p.getByText("資料有誤？").first().click(); await wallOf(p); }), posterNone: swap(wallOf, { wall: [] }),
  admin: adm(), adminQueue: adm(["全部回報與審核"]), adminRep: adm(["全部回報與審核", "回報審核"]), adminRep2: adm(["全部回報與審核", "回報審核"], false, 1), adminRep3: adm(["全部回報與審核", "回報審核"], false, 2), adminShow: adm(["全部回報與審核", "特別場回報"]), adminShow2: adm(["全部回報與審核", "特別場回報"], false, 1), adminShow3: adm(["全部回報與審核", "特別場回報"], false, 2), adminShowOn: adm(["全部回報與審核", "特別場回報", "已經標好的"]), adminStub: adm(["全部回報與審核", "票根樣式回報"]), adminStub2: adm(["全部回報與審核", "票根樣式回報"], false, 1), adminStub3: adm(["全部回報與審核", "票根樣式回報"], false, 2), adminStubWait: adm(["全部回報與審核", "票根樣式回報", "等著畫的"]), adminUp: adm(["全部回報與審核", "使用者上傳的照片"]), adminUp2: adm(["全部回報與審核", "使用者上傳的照片"], false, 1), adminUp3: adm(["全部回報與審核", "使用者上傳的照片"], false, 2), adminUpAll: adm(["全部回報與審核", "使用者上傳的照片", "全部照片"]), adminUpOne: adm(["全部回報與審核", "使用者上傳的照片", "全部照片", "小美"]), adminLists: adm(["全部回報與審核", "被檢舉的片單"]), adminAudit: adm(["確認電影"]), adminAsk: adm(["確認電影", "romyandmicheleshighschoolreunion"]), adminAuditStat: adm(["確認電影", "統計和明細"]), adminAcc: adm(["帳號"]), adminAcc1: adm(["帳號", "小企鵝"]), adminAccRep: adm(["被檢舉的帳號", "大頭"]), adminUse: adm(["用量"]), adminUseOver: adm(["用量"], true), adminUseFeat: adm(["用量", "#功能"]), adminUseRec: adm(["用量", "#紀錄"]), adminUseSys: adm(["用量", "#系統"]),
  adminTheme: adm(["徽章主題活動"]), adminTheme2: adm(["徽章主題活動", "歷史不忘"]), adminTheme3: adm(["徽章主題活動", "跨性別現身日"]), adminTheme4: adm(["徽章主題活動", "她的名字"]),
  adminRank: adm(["用量", "#紀錄", "全部排行"]), adminSubs: adm(["用量", "#系統", "開了通知的裝置"]), adminApp: adm(["手機 App"]), adminMore: adm(["用量", "#紀錄", "看過"]), adminData: adm(["用量", "#系統", "看過的紀錄"]), adminVotes: adm(["用量", "#系統", "評分總人次"]), adminQuota: adm(["用量", "#系統", "資料庫讀取"]), adminJoin: adm(["用量", "邀請明細", "成功加入"]),
};
