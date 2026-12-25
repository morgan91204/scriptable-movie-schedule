// 凌晨場一律列在前一晚：各來源放的日期不同，讀進來要統一、同一場只剩一筆；半夜 5 點才換日。node test/late.mjs
import { buildSync } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const RD = Date; let off = 0;
globalThis.Date = class extends RD { constructor(...a) { a.length ? super(...a) : super(RD.now() + off); } static now() { return RD.now() + off; } };
const src = new URL("../src", import.meta.url).pathname, out = path.join(os.tmpdir(), `late-${process.pid}.mjs`);
buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: src, loader: "ts" }, bundle: true, format: "esm", outfile: out, logLevel: "error", define: { APP_VERSION: '"t"', IS_WEB: "true" } });
let bad = 0;
const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `：${JSON.stringify(a)}，應該是 ${JSON.stringify(b)}`}`); };
const F = (title, label, ...times) => ({ title, runtime: 100, rating: "", versions: [{ label, times }] });
const VS = "vscinemas-jingzhan", ST = "showtimes-xinxin", SK = "skcinemas-taichung", MI = "miramar-dazhi", AT = "at-t02a03";
const T = "辛亥隧道", H = "高寮大劫";
const list = [[VS, "台北京站威秀影城"], [ST, "台北欣欣秀泰影城"], [SK, "新光影城台中中港"], [MI, "美麗華大直影城"]].map(([id, name]) => ({ id, name, city: "台北市", address: "", url: "", source: "tw" })).concat([{ id: AT, name: "測試戲院", city: "台北市", address: "", url: "", source: "at" }]);
/** 場次通：威秀的凌晨場放前一晚，其他放實際日期；官網那一份都放實際日期（at- 的放前一晚） */
function files(o = {}) {
  const now = Date.now(), D = ["2026-12-31", "2027-01-01", "2027-01-02"];
  const tw = { [VS]: { [D[0]]: [F(T, "跨年搶先場", "00:30"), F(H, "數位", "20:00", "23:50")], [D[1]]: [F(H, "數位", "10:00")] },
    [ST]: { [D[0]]: [F(H, "數位", "21:00")], [D[1]]: [F(H, "數位", "00:20", "11:00")] },
    [SK]: { [D[0]]: [F(H, "數位", "19:00")], [D[1]]: [F(H, "數位", "00:40", "12:00")] },
    [MI]: { [D[0]]: [F(H, "數位", "18:00")], [D[1]]: [F(H, "數位", "00:10", "13:00")] } };
  const days = {}; for (const id of Object.keys(tw)) { days[id] = {}; for (const d of D) if (tw[id][d]) days[id][d] = { date: d, dates: D, movies: tw[id][d], address: "", booking: "" }; }
  const official = { [VS]: { [D[0]]: [F(H, "數位 英語", "20:00", "23:50")], [D[1]]: [F(T, "跨年搶先場 華語", "00:30"), F(H, "數位 英語", "10:00")] },
    [ST]: { [D[0]]: [F(H, "數位", "21:00")], [D[1]]: [F(H, "數位", "00:20", "11:00")] }, [AT]: { [D[0]]: [F(H, "數位", "20:30", "00:50")], [D[1]]: [F(H, "數位", "14:00")] } };
  const cinemas = {}; for (const id of Object.keys(official)) if (!(o.noOfficial || []).includes(id)) cinemas[id] = { schedules: official[id] };
  const a = official[AT], ad = {}; for (const d of Object.keys(a)) ad[d] = { name: "測試戲院", address: "", site: "", date: d, movies: a[d] };
  return { days, at: { updated: now, theaters: {}, days: { t02a03: ad } }, showtimes: { updated: now, cinemas }, now };
}
async function app(at, o) {
  off = RD.parse(at) - RD.now();
  const f = files(o), mem = {}, c = await import(`${out}?${Math.random()}`);
  c.setPlatform({ cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, loadSettingsJSON: async () => null, saveSettingsJSON() {}, cachedImage: () => null, cacheImage: async () => null, runInWebView: async () => { throw new Error("測試不讀網頁"); },
    fetchText: async (u) => { const n = u.split("?")[0].split("/").pop(); const body = n === "showtimes.json" ? f.showtimes : n === "at.json" ? f.at : null; return body ? { status: 200, body: JSON.stringify(body) } : { status: 502, body: "" }; } });
  return { c, f };
}
const flat = (days) => Object.fromEntries(Object.keys(days).sort().map((d) => [d, days[d].flatMap((m) => m.versions.map((v) => `${m.title} ${v.label} ${v.times}`))]));

const { c } = await app("2026-12-31T20:00:00+08:00");
const chain = await c.chainAll();
eq("威秀：官網的凌晨場移到前一晚", flat(chain[VS].schedules), { "2026-12-31": [`${H} 數位 英語 20:00,23:50`, `${T} 跨年搶先場 華語 00:30`], "2027-01-01": [`${H} 數位 英語 10:00`] });
eq("秀泰：同一部片、同一個版本接在一起", flat(chain[ST].schedules), { "2026-12-31": [`${H} 數位 00:20,21:00`], "2027-01-01": [`${H} 數位 11:00`] });
eq("開眼的戲院本來就放前一晚，不動", flat(chain[AT].schedules)["2026-12-31"], [`${H} 數位 20:30,00:50`]);
const sch = { "2027-01-01": [F("甲", "數位", "00:30")], "2027-01-02": [F("乙", "數位", "10:00")] }, keep = JSON.stringify(sch), home = c.lateHome(sch);
eq("那天只有凌晨場：整天移走，不留空的日期", Object.keys(home).sort(), ["2026-12-31", "2027-01-02"]);
eq("不改到原本的資料", JSON.stringify(sch), keep);
eq("沒有凌晨場的原樣傳回", c.lateHome({ "2027-01-02": sch["2027-01-02"] })["2027-01-02"] === sch["2027-01-02"], true);
eq("04:59 算凌晨場、05:00 不算", flat(c.lateHome({ "2027-01-01": [F("甲", "數位", "04:59", "05:00")] })), { "2026-12-31": ["甲 數位 04:59"], "2027-01-01": ["甲 數位 05:00"] });
eq("月底、年底跨日", [c.showDay("tw", "2026-12-31", "00:30"), c.showDay("at", "2027-02-28", "01:00"), c.showDay("tw", "2026-12-31", "23:50")], ["2027-01-01", "2027-03-01", "2026-12-31"]);
eq("寫法", [c.showWhen("2026-12-31", "00:30"), c.nightShort("2026-12-31"), c.fmtShow(new Date("2027-01-01T00:30:00+08:00")).includes("凌晨 00:30"), c.fmtShow(new Date("2026-12-31T20:30:00+08:00")).includes("凌晨")], ["1/1（五）凌晨 00:30", "1/1 凌晨", true, false]);
eq("行事曆上的那一場寫凌晨", c.planWhen({ t: T, s: Date.parse("2027-01-01T00:30:00+08:00"), e: 0, c: "" }).label, "1/1（五）凌晨 00:30");

const over = async (at) => { const { c } = await app(at); return [c.lastNight(), c.showOver("2026-12-31", "00:30"), c.showOver("2026-12-31", "23:50")]; };
eq("12/31 23:40：都還沒演", await over("2026-12-31T23:40:00+08:00"), ["", false, false]);
eq("1/1 00:10：昨晚還留著、00:30 還沒演", await over("2027-01-01T00:10:00+08:00"), ["2026-12-31", false, true]);
eq("1/1 00:40：00:30 演了", await over("2027-01-01T00:40:00+08:00"), ["2026-12-31", true, true]);
eq("1/1 04:59", (await over("2027-01-01T04:59:00+08:00"))[0], "2026-12-31");
eq("1/1 05:00 換日", (await over("2027-01-01T05:00:00+08:00"))[0], "");

const at = list.find((x) => x.id === AT), days = async (t) => { const { c } = await app(t); const r = await c.datesOf(at); return [r.dates, r.late, r.nights]; };
eq("開眼的戲院 12/31 晚上：照一般日期", await days("2026-12-31T20:00:00+08:00"), [["2026-12-31", "2027-01-01"], [], ["2026-12-31"]]);
eq("開眼的戲院 1/1 00:10：昨晚的 00:50 還看得到、寫深夜", await days("2027-01-01T00:10:00+08:00"), [["2026-12-31", "2027-01-01"], ["2026-12-31"], ["2026-12-31"]]);
eq("開眼的戲院 1/1 01:00：演完就收掉", await days("2027-01-01T01:00:00+08:00"), [["2027-01-01"], [], []]);
eq("開眼的戲院 1/1 05:00", await days("2027-01-01T05:00:00+08:00"), [["2027-01-01"], [], []]);
fs.unlinkSync(out);
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
