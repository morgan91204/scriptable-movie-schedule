// 管理員專區每一頁怎麼走到：tools/design-check.mjs、tools/textsize-check.mjs 共用。資料是假的（tools/admin-demo.mjs）
import { settle, tab } from "./promo-shots.mjs";
import { MONTHS, WEEKS } from "../web/month-plan.js";
import { adminDemo, adminRoute } from "./admin-demo.mjs";
// 依序點哪幾列、哪個分頁（# 開頭的是分頁）走到那一頁
const adm = (steps = [], over = false, skip = 0) => ({ inn: true, go: async (p, d) => {
  const a = adminDemo(d.films.slice(0, 26), over); d.social.me.admin = true; await adminRoute(p, a);
  for (const [k, v] of [["upload-list", { reported: 1, list: [] }], ["stub-list", { open: 1, list: [] }], ["admin-month", { ok: true, plan: MONTHS, weeks: WEEKS, list: MONTHS.map((x, i) => ({ m: x.m, th: ["ama", "joy", "top", "anim", "home", "love", "act", "ghost", "old", "real", "tw", "year"][i], got: 0 })) }]]) d.social[k] = v;
  await tab(p, "個人頁"); await p.locator("[aria-label=設定],.bar button").last().click(); await settle(p, 900); await p.locator("#root .item", { hasText: "管理員專區" }).click(); await p.locator("#root .item", { hasText: "排程狀況" }).waitFor(); await settle(p, 600);
  for (const t of steps) { const has = new RegExp(`^${t.replace("#", "")}(（.*|公開|不公開)?$`); await p.locator(t[0] === "#" ? "#root .chip" : "#root .item.tap,#root .us-day").filter({ has: p.locator(t[0] === "#" ? ":scope" : ".title,b", { hasText: has }) }).or(p.locator("#root .chip", { hasText: has })).first().click(); await settle(p, 600); }
  for (let i = 0; i < skip; i++) { const t = await p.locator("#root .lg-film .title").innerText(); await p.locator("#root .bar-save").click(); await p.waitForFunction((x) => document.querySelector("#root .lg-film .title")?.textContent !== x, t); await settle(p, 1500); } // 回報審核：跳過前幾部
} });
export const ADMIN = {
  admin: adm(), adminQueue: adm(["全部回報與審核"]), adminRep: adm(["全部回報與審核", "回報審核"]), adminRep2: adm(["全部回報與審核", "回報審核"], false, 1), adminRep3: adm(["全部回報與審核", "回報審核"], false, 2), adminLists: adm(["全部回報與審核", "被檢舉的片單"]), adminAudit: adm(["確認電影"]), adminAsk: adm(["確認電影", "romyandmicheleshighschoolreunion"]), adminAuditStat: adm(["確認電影", "統計和明細"]), adminAcc: adm(["帳號"]), adminAcc1: adm(["帳號", "小企鵝"]), adminAccRep: adm(["被檢舉的帳號", "大頭"]), adminUse: adm(["用量"]), adminUseOver: adm(["用量"], true), adminUseFeat: adm(["用量", "#功能"]), adminUseRec: adm(["用量", "#紀錄"]), adminUseSys: adm(["用量", "#系統"]),
  adminTheme: adm(["徽章主題活動"]), adminTheme2: adm(["徽章主題活動", "歷史不忘"]), adminTheme3: adm(["徽章主題活動", "跨性別現身日"]), adminTheme4: adm(["徽章主題活動", "她的名字"]),
  adminRank: adm(["用量", "#紀錄", "全部排行"]), adminSubs: adm(["用量", "#系統", "開了通知的裝置"]), adminApp: adm(["手機 App"]), adminMore: adm(["用量", "#紀錄", "看過"]), adminData: adm(["用量", "#系統", "看過的紀錄"]), adminVotes: adm(["用量", "#系統", "評分總人次"]), adminQuota: adm(["用量", "#系統", "資料庫讀取"]), adminJoin: adm(["用量", "邀請明細", "成功加入"]),
};
