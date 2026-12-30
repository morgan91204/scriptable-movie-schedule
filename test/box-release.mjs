// 正式上映日（紀錄、跟票房配對、畫面的日期和狀態）、官方改日期時的週票房。node test/box-release.mjs
import { buildSync } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { mergeLog, matchBox, runOf, observed } from "../tools/release-log.mjs";
import { prevFinder, fixWeeks } from "../tools/boxweek.mjs";
import { FIXES, fixArchive, fixedDate, fixList, moveKeys } from "../tools/box-fix.mjs";
const out = path.join(os.tmpdir(), `boxrel-${process.pid}.mjs`);
buildSync({ stdin: { contents: 'export * from "./core";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: out, logLevel: "error", define: { APP_VERSION: '"t"', IS_WEB: "false" } });
const c = await import(out); fs.unlinkSync(out);
let bad = 0;
const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `：${JSON.stringify(a)}，應該是 ${JSON.stringify(b)}`}`); };
const real = Date.now, at = (d) => { Date.now = () => Date.parse(d + "T12:00:00+08:00"); };
const O = (t, d, o = {}) => ({ t, k: c.communityKey(t), i: "", d, a: 0, ...o });
const B = (name, release, o = {}) => ({ rank: 1, name, country: "中華民國", release, theaters: 3, week: null, total: 131380, tickets: 580, ...o });

// 紀錄
const chess = O("我的棋王爺爺", "2027-02-06", { i: "tt41618968" });
let log = mergeLog(null, [chess], c, "2026-12-25");
const match = (films, box, day, ids = {}) => matchBox(films, box, (t) => ids[t] || "", c, day);
const X = B("我的棋王爺爺", "2026-12-13");
eq("上映前配到正式日", match(log, [X], "2026-12-25"), { "我的棋王爺爺|2026-12-13": ["2027-02-06"] });
eq("片單上沒有了、已經上映：日期還在", match(mergeLog({ films: log }, [], c, "2027-05-01"), [X], "2027-05-01"), { "我的棋王爺爺|2026-12-13": ["2027-02-06"] });
eq("延期跟著改", mergeLog({ films: log }, [{ ...chess, d: "2027-03-05" }], c, "2027-01-20")[0].r, [["2027-03-05"]]);
eq("兩週沒有來源再列出來：日期未定", match(log, [X], "2027-01-20"), { "我的棋王爺爺|2026-12-13": ["2027-02-06", 2] });
eq("上映很久之後的重映另外記、不蓋掉", mergeLog({ films: log }, [{ ...chess, d: "2028-02-04" }], c, "2028-01-01")[0].r, [["2027-02-06"], ["2028-02-04"]]);
eq("官方自己改成正式日：不用另外標", match(log, [B("我的棋王爺爺", "2027-02-06")], "2027-02-20"), {});
eq("哪一週的日期", match(mergeLog(null, [O("完美家庭風暴", "2027-01-15", { a: 1 })], c, "2026-12-25"), [B("完美家庭風暴", "2026-11-29")], "2026-12-25"), { "完美家庭風暴|2026-11-29": ["2027-01-15", 1] });
eq("已經有確切日期，不被哪一週蓋掉", mergeLog({ films: log }, [{ ...chess, d: "2027-02-05", a: 1 }], c, "2026-12-26")[0].r, [["2027-02-06"]]);
eq("同名但編號不同：不配", match(log, [X], "2026-12-25", { 我的棋王爺爺: "tt0000001" }), {});
eq("片名寫法不同、編號相同：配得到", Object.keys(match(log, [B("我的棋王爺爺 The Gift", "2026-12-13")], "2026-12-25", { "我的棋王爺爺 The Gift": "tt41618968" })).length, 1);
eq("黑白版不拿原版的日期", match(mergeLog(null, [O("哥吉拉-0.0", "2026-12-20", { i: "tt34384661" })], c, "2026-12-01"), [B("哥吉拉-0.0 黑白版", "2026-12-11")], "2026-12-12", { "哥吉拉-0.0 黑白版": "tt34384661" }), {});
eq("去年正常上映過、即將重映：舊的那一筆不動", runOf(B("某片", "2026-02-13", { theaters: 60, tickets: 50000 }), [["2027-01-20"]]), null);
eq("去年影展放映過、即將上映：配得到", runOf(B("一路狂奔", "2026-02-13", { theaters: 1, tickets: 43 }), [["2027-01-20"]]), ["2027-01-20"]);
eq("好幾年前的舊片重映：不動", runOf(B("舊片", "2019-05-01", { theaters: 1, tickets: 3 }), [["2027-01-20"]]), null);
eq("片名寫明重映的不配", match(mergeLog(null, [O("沙丘 重映", "2027-01-20")], c, "2026-12-25"), [B("沙丘 重映", "2026-12-20")], "2026-12-25"), {});
at("2026-12-25");
eq("同一部片照上映中資料、不照片單", observed({ films: [{ title: "甲片", release: "2026-12-30" }], recent: [] }, { movies: { 甲片: { rd: "2026-12-31", seen: Date.now(), im: { id: "tt1234567" } } } }, c, "2026-12-25").map((o) => o.d), ["2026-12-31"]);

// 畫面
const rows = (x) => Object.fromEntries(c.boxInfoRows(x, null));
const set = (v) => c.setBoxRelease({ updated: 1, box: { "我的棋王爺爺|2026-12-13": v } });
set(["2027-02-06"]);
eq("上映前：即將上映", [c.boxStatus(X), c.boxDayLabel(X), rows(X)["上映日期"], rows(X)["票房起算日"], rows(X)["上映類型"], rows(X)["放映戲院（累計）"]], ["soon", "2027/02/06 上映", "2027/02/06", "2026/12/13", undefined, "3 間"]);
at("2027-02-05"); eq("上映前一天", c.boxStatus(X), "soon");
at("2027-02-06"); eq("上映當天還沒有場次資料", c.boxStatus(X), "none");
eq("上映當天有場次", c.boxStatus(X, { title: X.name, release: "2027-02-06" }), "now");
at("2027-02-14"); eq("上映 8 天後沒場次", [c.boxStatus(X), c.boxDayLabel(X)], ["off", "2027/02/06 上映"]);
at("2026-12-25");
eq("搶先場", c.boxStatus(X, { title: X.name, release: "2027-02-06", pre: true }), "pre");
set(["2027-02-06", 1]); eq("當週", [c.boxDayLabel(X), rows(X)["上映日期"]], ["2027/02/06 當週上映", "2027/02/06 當週"]);
set(["2027-02-06", 2]); eq("日期未定", [c.boxStatus(X), c.boxDayLabel(X), rows(X)["上映日期"]], ["none", "上映日期未定", "未定"]);
c.setBoxRelease({ updated: 1, box: {} }); eq("一般下檔的片照舊", [c.boxStatus(B("乙片", "2026-08-01")), c.boxDayLabel(B("乙片", "2026-08-01"))], ["off", "2026/08/01 上映"]);
c.setBoxRelease(null); eq("讀不到正式上映日：新片不說已下檔、舊片照舊", [c.boxStatus(X), c.boxStatus(B("乙片", "2026-08-01"))], ["none", "off"]);
eq("還沒配到：場次來源晚兩個月內的用它、差很多的（重映）不用", [c.boxDay(B("丙", "2026-11-05"), { release: "2026-11-20" }).d, c.boxDay(B("丙", "2016-11-05"), { release: "2026-11-20" }).d], ["2026-11-20", "2016-11-05"]);
// 特映和正式上映各一筆：不是重映
const run1 = B("一路狂奔", "2026-02-13"), run2 = B("一路狂奔", "2027-01-20"), old = { years: { 2027: [run2], 2026: [run1] } };
eq("沒有紀錄時會被當成兩次上映", c.boxRuns(run2, old).length, 2);
c.setBoxRelease({ updated: 1, box: { "一路狂奔|2026-02-13": ["2027-01-20"] } });
eq("特映和正式上映是同一次", c.boxRuns(run2, { years: { ...old.years } }).length, 1);
// 歷年清單
set(["2027-02-06"]);
const lst = [X, B("乙片", "2026-08-01", { rank: 2 })], box = { mode: "week", start: "2026-12-14", end: "2026-12-20", source: "", sourceUrl: "", list: lst, year: lst, years: { 2026: lst } };
const bd = (o) => c.movieBoard(box, [], { scope: "year", years: ["2026"], ...o });
eq("狀態篩選加得起來", bd({}).statusPicks.map((p) => [p.label, p.count]), [["全部", 2], ["上映中", 0], ["即將上映", 1], ["已下檔", 1]]);
eq("只看即將上映", bd({ status: "soon" }).entries.map((e) => [e.name, e.status]), [["我的棋王爺爺", "soon"]]);
eq("依上映日期排", bd({ sort: "date" }).entries.map((e) => e.name), ["我的棋王爺爺", "乙片"]);
eq("票房排行也標即將上映", c.movieBoard(box, [], { sort: "total" }).entries[0].status, "soon");
Date.now = real;

// 週票房
const W = (name, release, total, o = {}) => ({ name, release, country: "台灣", total, tickets: Math.round(total / 250), ...o });
const f1 = prevFinder([W("善男信女", "2026-11-05", 1122904)], [W("善男信女", "2026-11-20", 1466101)]);
eq("官方改日期：接得回上週", f1(W("善男信女", "2026-11-20", 1466101))?.total, 1122904);
const now2 = [W("甲", "2026-12-04", 500), W("甲", "2026-12-05", 900)], f2 = prevFinder([W("甲", "2026-12-01", 100)], now2);
eq("同名兩筆分不出來：不接", now2.map(f2), [null, null]);
eq("累計變少、國別不同、差太久：不接", [W("甲", "2026-12-04", 50), W("甲", "2026-12-04", 500, { country: "日本" }), W("甲", "2027-12-04", 500)].map((x) => prevFinder([W("甲", "2026-12-01", 100)], [x])(x)), [null, null, null]);
const wk = [{ end: "2026-12-13", list: [{ rank: 1, name: "日光", release: "2026-12-04", week: 1577439, since: true, total: 1577439 }, { rank: 2, name: "乙", release: "2026-12-04", week: 900000, total: 1900000 }] }, { end: "2026-12-06", list: [{ rank: 1, name: "日光", release: "2026-11-24", week: 1116669, since: true, total: 1116669 }] }];
const fx = fixWeeks(wk);
eq("過去的週次：改回相減、重排名次、拿掉「上映至今」", fx.weeks[0].list.map((x) => [x.rank, x.name, x.week, !!x.since]), [[1, "乙", 900000, false], [2, "日光", 460770, false]]);
eq("第一次出現的照舊是上映至今", fx.weeks[1].list[0].since, true);
eq("重跑不會再改", fixWeeks(fx.weeks).fixed.length, 0);
// 官方寫錯的上映日（tools/box-fix.json）
const FX = [{ name: "航海王", from: "2018-08-21", to: "2019-08-21" }], OP = { name: "航海王", release: "2018-08-21", total: 5 };
eq("更正名單：日期格式對、有查證的說明、不收只差幾週的", FIXES.filter((f) => !f.name || !f.why || ![f.from, f.to].every((d) => /^\d{4}-\d\d-\d\d$/.test(d)) || Math.abs(Date.parse(f.from) - Date.parse(f.to)) < 120 * 864e5), []);
eq("只換名單上那個片名、那一天的", [fixedDate("航海王", "2018-08-21", FX), fixedDate("航海王", "2026-08-14", FX), fixedDate("航海王2", "2018-08-21", FX), fixList([OP], FX)[0].release], ["2019-08-21", "2026-08-14", "2018-08-21", "2019-08-21"]);
const src0 = new Set(["航海王", "航海王|2018-08-21"]), arc = { "航海王|2018-08-21": OP, "別部|2018-01-01": { name: "別部", release: "2018-01-01" } };
const once = fixArchive(arc, (k) => src0.has(k), FX);
eq("存檔換成正確的日期、不留重複的，再跑一次也一樣", [Object.keys(once).sort(), once["航海王|2019-08-21"].release, fixArchive(once, (k) => src0.has(k), FX)], [["別部|2018-01-01", "航海王|2019-08-21"], "2019-08-21", once]);
eq("官方自己更正成別天：我們改的那一筆不留", Object.keys(fixArchive(once, (k) => ["航海王", "航海王|2019-08-20"].includes(k), FX)), ["別部|2018-01-01"]);
eq("官方整部下架：存檔照樣留著", Object.keys(fixArchive(once, () => false, FX)).length, 2);
const kf = (n, d) => n + "|" + d.slice(0, 4), m1 = { "航海王|2018": 1 };
moveKeys([m1], new Set(["航海王|2018"]), kf, FX);
eq("評分、海報：票房還沒換日期時兩個鍵都在", m1, { "航海王|2018": 1, "航海王|2019": 1 });
moveKeys([m1], new Set(["航海王|2019"]), kf, FX);
eq("票房換好之後只留新的", m1, { "航海王|2019": 1 });
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
