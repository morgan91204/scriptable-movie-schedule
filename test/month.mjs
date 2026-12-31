// 每月主題：人工片單「阿嬤講的話」怎麼算、換主題、名單讀不到、代號三處一致（不上網；名單從本機的伺服器讀，跟正式的讀法一樣）。執行：node test/month.mjs
import { DatabaseSync } from "node:sqlite";
import http from "node:http";
import fs from "node:fs";
import { buildSync } from "esbuild";
import { monthInit, monthCount, monthNow, monthTheme, monthAdmin, monthPushLine, needOf } from "../web/month.js";
import { MONTHS, WEEKS } from "../web/month-plan.js";
import { picksOf, keepOld, extraOf, mergeExtra } from "../tools/month-picks.mjs";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const src = (code) => { const b = buildSync({ stdin: { contents: code, resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, logLevel: "silent" }); return import("data:text/javascript;base64," + Buffer.from(b.outputFiles[0].text).toString("base64")); };
const core = await src('export { communityKey, themeHas } from "./core"; export { setPlatform } from "./platform"; export { THEMES, PICS, badgePic, badgeSvg, badgeSq, ownBadge, badgeOf } from "./badge";');
core.setPlatform({ cacheGet: () => null, cacheSet() {}, loadSettingsJSON: async () => null, saveSettingsJSON() {} });

// 片單檔
const LIST = JSON.parse(fs.readFileSync(new URL("../tools/ama.json", import.meta.url), "utf8")).films, all = LIST.map((x) => ({ ...x, ok: "1" })), file = picksOf(all, core.communityKey);
eq("20 部、編號不重複", [LIST.length, new Set(LIST.map((x) => x.t)).size, file.k.length], [20, 20, 20]);
eq("沒核對過語言來源的不發佈", picksOf(all.map((x, i) => (i ? x : { ...x, ok: "" })), core.communityKey).f.length, 19);
eq("同名的兩部帶年份，不放單獨的片名", ["聽說", "聽說〔2009〕", "丈夫的秘密", "丈夫的秘密〔1960〕"].map((k) => file.k.includes(k)), [false, true, false, true]);
eq("開始之後少了片就沿用上一份；開始之前、只加不減照新的", [keepOld(file, { t: file.t.slice(1) }, true), keepOld(file, { t: file.t.slice(1) }, false), keepOld({ t: file.t.slice(1) }, file, true), keepOld(null, file, true)], [true, false, false, false]);

// 2 月「歷史不忘」
const HIST = JSON.parse(fs.readFileSync(new URL("../tools/hist.json", import.meta.url), "utf8")).films, hist = picksOf(HIST.map((x) => ({ ...x, ok: "1" })), core.communityKey);
eq("2 月片單：32 部、編號不重複、每部都有一句介紹", [HIST.length, new Set(HIST.map((x) => x.t)).size, HIST.filter((x) => !x.s).length], [32, 32, 0]);

// 海報、片長、哪裡看得到
const tw = { hami: { 7: ["", "s"] }, fri: { 7: ["", "r"] }, litv: {} }, P = (...n) => n.map((provider_name) => ({ provider_name }));
eq("平台：訂閱、只能租、只能買分開，同一家不重複", extraOf({ id: 7, poster_path: "/a.jpg", runtime: 90, "watch/providers": { results: { TW: { flatrate: P("Netflix"), rent: P("Netflix", "Apple TV"), buy: P("Apple TV", "Google Play") } } } }, tw, 5), { p: "/a.jpg", m: 90, s: ["Netflix", "Hami Video"], r: ["Apple TV", "friDay 影音"], b: ["Google Play"], d: 5 });
eq("沒有海報、片長、平台", extraOf({ id: 8, runtime: 0 }, null, 5), { s: [], r: [], b: [], d: 5 });
eq("海報路徑怪的不收", extraOf({ id: 8, poster_path: "https://x/a.jpg" }, null, 5).p, undefined);
eq("沒查到留舊的，滿 150 天、不在片單的拿掉", mergeExtra({ 1: { d: 60 }, 2: { d: 49 }, 3: { d: 190 } }, { 4: { d: 200 } }, [1, 2, 4], 199), { 1: { d: 60 }, 4: { d: 200 } });

// 伺服器
let up = true;
const srv = http.createServer((q, r) => { if (!up || !/^\/theme-(ama|hist)\.json/.test(q.url)) { r.writeHead(404); return r.end(); } const id = q.url.slice(7).split(".")[0]; r.end(JSON.stringify({ id, ...(id === "ama" ? file : hist) })); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const env = { THEME_URL_TEST: `http://127.0.0.1:${srv.address().port}/` }, now = Date.parse("2027-01-10T04:00:00Z"), views = (e) => [{ seen: e.seen }];
const fresh = () => {
  const db = new DatabaseSync(":memory:"), sql = { exec(q, ...a) { const p = db.prepare(q), r = p.columns().length ? p.all(...a) : (p.run(...a), []); return { toArray: () => r }; } };
  for (const q of ["CREATE TABLE users (id TEXT)", "CREATE TABLE key_fw (k TEXT, t TEXT)", "CREATE TABLE films (tmdb INT, title TEXT, g TEXT, y INT)", "CREATE TABLE entries (uid TEXT, k TEXT, title TEXT, seen TEXT)"]) sql.exec(q);
  monthInit(sql);
  for (const [t, n] of [[41531, "聽說〔2009〕"], [494218, "丈夫的秘密〔1960〕"], [717395, "無聲"], [999, "無聲〔2010〕"]]) sql.exec("INSERT INTO films VALUES (?, ?, '[]', 0)", t, n);
  for (const [k, t] of [["聽說"], ["聽說〔2009〕"], ["孤味", "孤味 (長片版)"], ["地獄新娘", "地獄新娘(數位修復版)"], ["天字第一號", "天字第一號 (數位修復版)"], ["丈夫的秘密"], ["丈夫的秘密〔1960〕"], ["無聲"], ["無聲〔2010〕"], ["哈勇家"]]) sql.exec("INSERT INTO entries VALUES ('u', ?, ?, '?')", k, t || k);
  return sql;
};
const run = async (sql, ks, on = true) => { up = on; await monthCount({ env }, sql, "u", ks.map((k, i) => ({ k, at: now - 1e6 + i })), views, now); return sql.exec("SELECT th FROM month_got").toArray().map((x) => x.th).join() || "沒有"; };
for (const [name, ks, want] of [
  ["韓國片《聽說》不算", ["聽說", "孤味"], "沒有"], ["《聽說》2009 算", ["聽說〔2009〕", "孤味"], "ama"], ["兩部《聽說》都寫，只算一部", ["聽說", "聽說〔2009〕"], "沒有"],
  ["單寫《丈夫的秘密》不算", ["丈夫的秘密", "哈勇家"], "沒有"], ["1960 年那部算", ["丈夫的秘密〔1960〕", "哈勇家"], "ama"], ["修復版算", ["地獄新娘", "天字第一號"], "ama"],
  ["同名的別部《無聲》不算", ["無聲〔2010〕", "哈勇家"], "沒有"], ["《無聲》算", ["無聲", "哈勇家"], "ama"], ["只寫一部", ["哈勇家"], "沒有"],
]) eq(name, await run(fresh(), ks), want);
{ const sql = fresh(); await run(sql, ["哈勇家", "孤味"]); eq("刪掉一則就收回", await run(sql, ["哈勇家"]), "沒有"); }
eq("名單讀不到：不發", await run(fresh(), ["哈勇家", "孤味"], false), "沒有");
{ const sql = fresh(); await run(sql, ["哈勇家", "孤味"]); eq("名單讀不到：不收", await run(sql, ["哈勇家"], false), "ama"); }
{ const sql = fresh(); sql.exec("INSERT INTO month_got VALUES ('u', '2027-01', 'start', '[]', 1)"); eq("已經有舊的那一枚、又寫滿兩部：換成新的", await run(sql, ["哈勇家", "孤味"]), "ama"); }
// 2 月：寫滿 3 部才有
{ const feb = Date.parse("2027-02-10T04:00:00Z"), go = async (sql, ks, t = feb, on = true, at = t - 1e6) => { up = on; const h = await monthCount({ env }, sql, "u", ks.map((k, i) => ({ k, at: at + i })), views, t); return [sql.exec("SELECT m, th, f FROM month_got ORDER BY m").toArray().map((x) => `${x.m}:${x.th}:${JSON.parse(x.f).length}`).join() || "沒有", h && h.length]; };
  const K = ["悲情城市", "超級大國民", "天馬茶房", "返校"].map((n) => { const x = HIST.find((y) => y.n === n), k = hist.k.find((y) => y === n || y === `${n}〔${x.y}〕`); return k; });
  const mk = () => { const sql = fresh(); K.forEach((k) => sql.exec("INSERT OR IGNORE INTO entries VALUES ('u', ?, ?, '?')", k, k)); return sql; };
  let sql = mk();
  eq("2 月：兩部還沒有", await go(sql, K.slice(0, 2)), ["沒有", 2]);
  eq("2 月：第三部拿到，記三部", await go(sql, K.slice(0, 3)), ["2027-02:hist:3", 3]);
  eq("2 月：寫四部還是記前三部", await go(sql, K), ["2027-02:hist:3", 4]);
  eq("2 月：名單讀不到不收", (await go(sql, K.slice(0, 1), feb + 2 * 3600e3, false))[0], "2027-02:hist:3");
  eq("2 月：刪到剩兩部就收回", await go(sql, K.slice(0, 2)), ["沒有", 2]);
  eq("2 月補發 1 月的：照 1 月的部數（兩部）", (await go(mk(), ["哈勇家", "孤味"], feb, true, now))[0], "2027-01:ama:2");
  eq("2 月主題頁寫 3 部", [monthNow(mk(), [], feb).th, monthNow(mk(), [], feb).need, needOf("ama"), needOf("top")], ["hist", 3, 2, 2]); }
srv.close();

// 主題
const sql = fresh();
eq("1 月是阿嬤講的話", [monthTheme(sql, "2027-01"), monthNow(sql, [], Date.parse("2026-12-31T04:00:00Z")).th], ["ama", "ama"]);
eq("代號、名稱、順序兩邊一樣", core.THEMES.slice(0, 12).map((t, i) => [t.id, monthTheme(sql, `2028-${String(i + 1).padStart(2, "0")}`)]).filter(([a, b]) => a !== b), []);
eq("管理員那一頁讀得到 12 個月", monthAdmin(sql, {}, now).list.map((x) => x.th), core.THEMES.slice(0, 12).map((t) => t.id));
eq("企劃：12 個月都有、沒有重複", MONTHS.map((x) => x.m), Array.from({ length: 12 }, (_, i) => `2027-${String(i + 1).padStart(2, "0")}`));
eq("企劃：每一筆都有名稱、狀態、片單方向、徽章", [...MONTHS, ...WEEKS].filter((x) => !(x.name && ["定案", "草稿"].includes(x.st) && x.need > 0 && x.pick && x.badge)), []);
eq("企劃：一週限定剛好 7 天", WEEKS.filter((x) => x.from && Date.parse(x.to) - Date.parse(x.from) !== 6 * 864e5).map((x) => x.name), []);
eq("企劃：片單沒有重複", [...MONTHS, ...WEEKS].filter((x) => new Set(x.f || []).size !== (x.f || []).length).map((x) => x.name), []);
eq("企劃：1 月的介紹、片名跟正在跑的一樣", [MONTHS[0].say, MONTHS[0].name], [core.THEMES[0].say, core.THEMES[0].name]);
eq("企劃：2 月的介紹、片名、部數、片單標題跟 App 一樣", [MONTHS[1].say, MONTHS[1].name, MONTHS[1].need, core.THEMES[1].list], [core.THEMES[1].say, core.THEMES[1].name, core.THEMES[1].need, "推薦片單"]);
eq("企劃：2 月片單跟檔案同樣 32 部", (MONTHS[1].f || []).length, 32);
eq("要寫幾部：App 和伺服器每個主題都一樣", core.THEMES.filter((t) => (t.need || 2) !== needOf(t.id)).map((t) => t.id), []);
eq("2 月通知在 2/11，不在 2/4", ["04", "11", "18", "25"].map((d) => monthPushLine(sql, Date.parse(`2027-02-${d}T04:00:00Z`))), ["", "2 月主題「歷史不忘」：為片單上的 3 部片寫貼文，拿徽章", "", ""]);
eq("1/7 的通知", monthPushLine(sql, Date.parse("2027-01-07T04:00:00Z")), "1 月主題「阿嬤講的話」：為片單上的 2 部片寫貼文，拿徽章");
eq("其他週不多那一句", monthPushLine(sql, Date.parse("2027-01-14T04:00:00Z")), "");

// App 的判斷跟伺服器一樣；徽章的圖
const set = { k: new Set(file.k), t: new Set(file.t), f: file.f };
eq("App：算、不算", ["孤味 (長片版)", "聽說〔2009〕", "聽說", "無聲〔2010〕", "丈夫的秘密"].map((t) => core.themeHas(set, t)), [true, true, false, false, false]);
eq("App：其他主題照舊去掉〔年份〕再比", core.themeHas({ k: new Set(["某片"]), f: [] }, "某片〔2010〕"), true);
eq("照片：有自己的一張、認不得的不畫、原本的位置沒變", [core.badgePic("m2027-01:ama").includes("bdg-ama"), core.badgePic("m2027-01:xyz"), /75% 0%/.test(core.badgePic("m2027-01:start")), /100% 0%/.test(core.badgePic("m2027-02:joy")), /100% 100%/.test(core.badgePic("m2027-12:year"))], [true, "", true, true, true]);
eq("2 月：照片一張、小圖是百合、寫 3 部、放圓格子", [core.badgePic("m2027-02:hist").includes("bdg-hist"), /<svg/.test(core.badgeSvg("m2027-02:hist")) && core.badgeSvg("m2027-02:hist") !== core.badgeSvg("m2027-01:ama"), core.badgeOf("m2027-02:hist").need, core.badgeSq("m2027-02:hist")], [true, true, 3, false]);
eq("15 個位置都對得到", core.PICS.length, 15);
eq("格子：收音機放圓的、舊樣式放方的", [core.badgeSq("m2027-01:ama"), core.badgeSq("m2027-02:joy"), core.badgeSq("first")], [false, true, false]);
console.log(bad ? `${bad} 項不對` : "全部正確"); process.exit(bad ? 1 : 0);
